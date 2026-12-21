"""Offline contract tests for the public pond. Never load a real save or key file."""
import importlib.util
import os
from pathlib import Path
import secrets
import sys
from concurrent.futures import ThreadPoolExecutor
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "web/assets/lotus"


class LotusPondTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = TemporaryDirectory()
        cls.addClassCleanup(cls.tmp.cleanup)
        folder = Path(cls.tmp.name)
        spec = importlib.util.spec_from_file_location("lotus_server", ROOT / "server/server.py")
        cls.srv = importlib.util.module_from_spec(spec)
        with patch.dict(os.environ, RAINHOLM_SAVE_PATH=str(folder / "test.json"),
                        RAINHOLM_TOKENS_PATH=str(folder / "unused")), \
                patch.object(sys, "path", [str(ROOT / "server")] + sys.path):
            spec.loader.exec_module(cls.srv)
        cls.srv.app.testing = True

    def setUp(self):
        self.srv.POND = self.srv._empty_pond()
        self.keys = {actor: secrets.token_hex(12) for actor in ("user", "ai")}
        self.srv._TOKENS = {key: actor for actor, key in self.keys.items()}
        self.now = 3000000100
        timer = patch.object(self.srv.time, "time", side_effect=lambda: self.now)
        timer.start()
        self.addCleanup(timer.stop)
        for actor in self.keys:
            self.assertTrue(self.call("join", {}, actor).json["ok"])
        self.srv.POND["otter_visit"] = {
            "slot": self.now // 300, "spot": "moonlit_pond", "previous": None,
        }
        self.state()["catch_inventory"].append(
            dict(instance_id="c_001", fish_id="mud_carp", size=20.3, value=32))
        self.state()["stats"]["total_caught"] = 1
        self.offer = {"instance_id": "c_001", "client_txn_id": "feed-1"}

    def state(self, actor="user"):
        return self.srv._player(actor)["engine"]

    def call(self, route, data=None, actor="user"):
        client = self.srv.app.test_client()
        headers = {"X-Pond-Key": self.keys.get(actor, "invalid")}
        path = "/api/pond/" + route
        if data is None:
            return client.get(path, headers=headers)
        return client.post(path, headers=headers, json=data)

    def test_public_assets(self):
        files = {"pond_bg" if x == "moonlit_pond" else "spot_" + x for x in self.srv.SPOT_ORDER}
        for layout in ("wide", "phone", "thumb"):
            paths = list((ASSETS / "maps" / layout).glob("*.webp"))
            self.assertEqual(files, {p.stem for p in paths})
        for image in ASSETS.rglob("*.webp"):
            self.assertEqual(image.read_bytes()[8:12], b"WEBP")
        self.assertEqual((ASSETS / "theme/title.woff2").read_bytes()[:4], b"wOF2")
        for file in ("client.js", "pond.js", "lotus.css", "OFL.txt"):
            self.assertTrue((ASSETS / file).is_file())

    def test_only_the_current_spot_is_visible(self):
        here = self.call("otter").json
        self.assertTrue(here["here"])
        self.assertEqual(here, dict(ok=True, **self.call("state", actor="ai").json["otter"]))
        self.state("ai")["location_id"] = "reed_river"
        away = self.call("otter", actor="ai").json
        self.assertFalse(away["here"])
        self.assertFalse(away["present"])
        self.assertIsNone(away["spot"])
        self.assertEqual(away["until"], here["until"])
        self.assertNotIn("previous", away)

    def test_moves_require_unlock_and_ai_cooldown_also_applies_to_cast(self):
        move = {"spot": "reed_river"}
        self.assertEqual(self.call("move", move).json["error"], "spot_locked")
        for actor in self.keys:
            s = self.state(actor)
            before = (s["points"], s["turn"], s["bait_inventory"].copy())
            s["unlocked_locations"].append(move["spot"])
            self.assertTrue(self.call("move", move, actor).json["ok"])
            self.assertEqual(before, (s["points"], s["turn"], s["bait_inventory"]))
        back = {"spot": "moonlit_pond"}
        self.assertTrue(self.call("move", back).json["ok"])
        for action in ("move", "cast"):
            self.assertEqual(self.call(action, back, "ai").status_code, 429)
        self.now += 60
        self.assertTrue(self.call("move", back, "ai").json["ok"])

    def test_invalid_requests_and_other_players_cannot_spend_fish(self):
        for route, data in [("otter", None), ("move", {}), ("otter_feed", self.offer)]:
            self.assertEqual(self.call(route, data, "nobody").status_code, 403)
        for data in [{}, ["x"], dict(self.offer, client_txn_id=""),
                     dict(self.offer, reward=666), dict(self.offer, instance_id=1)]:
            self.assertEqual(self.call("otter_feed", data).status_code, 400)
        self.assertEqual(self.call("otter_feed", self.offer, "ai").status_code, 404)
        self.assertEqual(len(self.state()["catch_inventory"]), 1)

    def test_late_requests_have_a_short_grace_period(self):
        self.now = self.call("otter").json["until"] + 14
        with patch.object(self.srv._SYSRNG, "choices", return_value=[None]):
            self.assertFalse(self.call("otter").json["here"])
            self.now += 1
            self.assertEqual(self.call("otter_feed", self.offer).json["error"], "otter_absent")
            self.assertEqual(len(self.state()["catch_inventory"]), 1)
            self.now -= 1
            self.assertTrue(self.call("otter_feed", self.offer).json["ok"])

    def test_replay_after_reload_and_transaction_conflict(self):
        start = self.state()["points"]
        with patch.object(self.srv, "_otter_reward", return_value=dict(type="jade", amount=666, jackpot=True)):
            self.assertTrue(self.call("otter_feed", self.offer).json["ok"])
        self.srv.POND = self.srv._load_pond()
        self.now += 600
        replay = self.call("otter_feed", self.offer).json
        self.assertTrue(replay["replayed"])
        self.assertEqual(replay["reward"]["amount"], 666)
        self.assertEqual(self.state()["points"], start + 666)
        self.assertEqual(sum(e.get("kind") == "otter_jackpot" for e in self.srv.POND["feed"]), 1)
        bad = self.call("otter_feed", dict(self.offer, instance_id="c_002"))
        self.assertEqual(bad.json["error"], "txn_conflict")

    def test_concurrent_offers_give_one_reward(self):
        start = self.state()["bait_inventory"].get("glow_bait", 0)
        reward = dict(type="item", id="glow_bait", name="夜光饵", qty=2)
        with patch.object(self.srv, "_otter_reward", return_value=reward), ThreadPoolExecutor(4) as pool:
            receipts = list(pool.map(lambda _: self.call("otter_feed", self.offer).json, range(4)))
        self.assertTrue(all(r["ok"] for r in receipts))
        self.assertEqual(sum(bool(r.get("replayed")) for r in receipts), 3)
        self.assertEqual(self.state()["bait_inventory"]["glow_bait"], start + 2)
        self.assertFalse(self.state()["catch_inventory"])

    def test_sell_and_feed_cannot_both_pay(self):
        start = self.state()["points"]
        with patch.object(self.srv, "_otter_reward", return_value=dict(type="jade", amount=51)), \
                ThreadPoolExecutor(2) as pool:
            sale = pool.submit(self.call, "sell", {"target": "c_001", "client_txn_id": "sale-1"})
            gift = pool.submit(self.call, "otter_feed", self.offer)
            sale.result()
            fed = gift.result().json["ok"]
        self.assertEqual(self.state()["points"] - start, 51 if fed else 32)
        self.assertFalse(self.state()["catch_inventory"])

    def test_failed_save_rolls_back_fish_reward_and_announcement(self):
        before = self.state()["points"]
        with patch.object(self.srv, "_persist", side_effect=OSError), \
                patch.object(self.srv, "_otter_reward", return_value=dict(type="jade", amount=666, jackpot=True)):
            with self.assertRaises(OSError):
                self.call("otter_feed", self.offer)
        self.assertEqual(self.state()["points"], before)
        self.assertEqual(len(self.state()["catch_inventory"]), 1)
        self.assertFalse(any(e.get("kind") == "otter_jackpot" for e in self.srv.POND["feed"]))
        self.assertTrue(self.call("otter_feed", self.offer).json["ok"])
