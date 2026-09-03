import hashlib
import importlib.util
import json
import struct
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "web" / "assets"
REPORT = ASSETS / "P1-ASSET-REPORT.json"
CHECKSUMS = ASSETS / "P1-SHA256SUMS.txt"


def load_engine():
    spec = importlib.util.spec_from_file_location(
        "rainholm_engine_p1", ROOT / "server" / "engine.py"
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


class P1AssetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = json.loads(REPORT.read_text(encoding="utf-8"))
        cls.p1_assets = cls.report["assets"]

    def test_every_engine_item_has_art(self):
        item_ids = set(load_engine().ITEMS)
        item_files = {path.stem for path in (ASSETS / "items").glob("*.png")}
        self.assertEqual(item_files, item_ids)

    def test_every_shop_product_has_art(self):
        engine = load_engine()
        product_ids = set(engine.BAITS) | {engine.OXYGEN["id"]}
        product_files = {path.stem for path in (ASSETS / "shop").glob("*.png")}
        self.assertEqual(product_files, product_ids)

    def test_bundle_renders_item_and_shop_art(self):
        bundle = (ASSETS / "index-AxS0zlpM.js").read_text(encoding="utf-8")
        self.assertIn('Nn(`assets/items/${T.id}.png`)', bundle)
        self.assertIn('Nn(`assets/shop/${p}.png`)', bundle)
        self.assertIn('Nn(`assets/shop/${_.id}.png`)', bundle)

    def test_report_declares_complete_p1_pack(self):
        self.assertTrue(self.report["ok"])
        self.assertEqual(self.report["counts"], {"items": 25, "shop": 4})
        self.assertEqual(len(self.p1_assets), 29)

    def test_p1_png_dimensions_and_alpha(self):
        for asset in self.p1_assets:
            path = ASSETS / asset["folder"] / f'{asset["id"]}.png'
            self.assertTrue(path.is_file(), path)
            width, height, color_type = png_header(path)
            self.assertEqual([width, height], asset["size"])
            self.assertEqual(width, 220)
            self.assertGreaterEqual(height, 85)
            self.assertLessEqual(height, 204)
            self.assertEqual(color_type, 6, f"PNG must use RGBA color type: {path}")

    def test_checksums_match_delivery(self):
        lines = [line for line in CHECKSUMS.read_text(encoding="utf-8").splitlines() if line]
        self.assertEqual(len(lines), 29)
        for line in lines:
            expected, relative_path = line.split("  ", 1)
            payload = (ASSETS / relative_path).read_bytes()
            self.assertEqual(hashlib.sha256(payload).hexdigest(), expected, relative_path)


if __name__ == "__main__":
    unittest.main()
