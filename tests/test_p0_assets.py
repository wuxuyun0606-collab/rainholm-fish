import hashlib
import importlib.util
import json
import re
import struct
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "web" / "assets"
REPORT = ASSETS / "P0-ASSET-REPORT.json"
CHECKSUMS = ASSETS / "P0-SHA256SUMS.txt"


def load_engine():
    spec = importlib.util.spec_from_file_location(
        "rainholm_engine", ROOT / "server" / "engine.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def png_header(path):
    payload = path.read_bytes()
    if not payload.startswith(b"\x89PNG\r\n\x1a\n"):
        raise AssertionError(f"Not a PNG: {path}")
    width, height = struct.unpack(">II", payload[16:24])
    return width, height, payload[25]


class P0AssetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = json.loads(REPORT.read_text(encoding="utf-8"))
        cls.p0_assets = cls.report["assets"]

    def test_every_engine_fish_has_art_and_is_enabled_in_bundle(self):
        engine_fish = set(load_engine().FISH)
        fish_files = {path.stem for path in (ASSETS / "fish").glob("*.png")}
        self.assertEqual(fish_files, engine_fish)

        bundle = (ASSETS / "index-AxS0zlpM.js").read_text(encoding="utf-8")
        match = re.search(r"Yp=new Set\((\[[^]]+\])\)", bundle)
        self.assertIsNotNone(match, "Could not find illustrated-fish set in bundle")
        self.assertEqual(set(json.loads(match.group(1))), engine_fish)

    def test_report_declares_complete_p0_pack(self):
        self.assertTrue(self.report["ok"])
        self.assertEqual(self.report["counts"], {"fish": 60, "events": 11, "ui": 4})
        self.assertEqual(len(self.p0_assets), 75)

    def test_p0_png_dimensions_and_alpha(self):
        for asset in self.p0_assets:
            path = ASSETS / asset["folder"] / f'{asset["id"]}.png'
            self.assertTrue(path.is_file(), path)
            width, height, color_type = png_header(path)
            self.assertEqual((width, height), (asset["width"], asset["height"]))
            self.assertEqual(color_type, 6, f"PNG must use RGBA color type: {path}")

        ui_assets = [asset for asset in self.p0_assets if asset["folder"] == "ui"]
        self.assertTrue(all((asset["width"], asset["height"]) == (195, 199) for asset in ui_assets))

    def test_checksums_match_delivery(self):
        lines = [line for line in CHECKSUMS.read_text(encoding="utf-8").splitlines() if line]
        self.assertEqual(len(lines), 75)
        for line in lines:
            expected, relative_path = line.split("  ", 1)
            payload = (ASSETS / relative_path).read_bytes()
            self.assertEqual(hashlib.sha256(payload).hexdigest(), expected, relative_path)


if __name__ == "__main__":
    unittest.main()
