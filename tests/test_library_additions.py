import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock


spec = importlib.util.spec_from_file_location("library_routes", Path(__file__).resolve().parents[1] / "routes.py")
routes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(routes)


class LibraryAdditionTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.data = Path(temp.name) / "data"
        self.storage = Path(temp.name) / "user"
        self.data.mkdir()
        self.storage.mkdir()

    def append(self, kind, file, tags, name=""):
        return routes.append_library_item(kind, file, tags, name, self.data, self.storage)

    def write_library(self, path, field, entries):
        small = {"id": "small", "label_ja": "未設定", field: entries}
        medium = {"id": "medium", "label_ja": "未設定", "small_categories": [small]}
        major = {"id": "major", "label_ja": "未設定", "medium_categories": [medium]}
        source = {"schema_version": 1, "major_categories": [major], "notes": "維持"}
        path.write_bytes(json.dumps(source, ensure_ascii=False, indent=2).replace("\n", "\r\n").encode("utf-8-sig"))

    def read_group(self, path):
        raw = path.read_bytes()
        self.assertTrue(raw.startswith(b"\xef\xbb\xbf"))
        self.assertNotIn(b"\n", raw.replace(b"\r\n", b""))
        saved = json.loads(raw)
        self.assertEqual(saved["notes"], "維持")
        major, = saved["major_categories"]
        medium, = major["medium_categories"]
        small, = medium["small_categories"]
        return small

    def test_default_catalogue_persists_tag(self):
        path = self.data / "tag_catalog.json"
        existing = {"id": "old", "name": "sky", "translation_ja": "空", "postCount": 50}
        self.write_library(path, "tags", [existing])
        self.assertTrue(self.append("tag", "tag_catalog", ["blue_hair"]))
        old, new = self.read_group(path)["tags"]
        self.assertEqual(old, existing)
        self.assertEqual(new["name"], "blue_hair")
        once = path.read_bytes()
        self.assertFalse(self.append("tag", "tag_catalog", [" BLUE hair "]))
        self.assertEqual(path.read_bytes(), once)

    def test_named_flat_catalogue_retains_schema_and_adds_unassigned_path(self):
        path = self.storage / "custom.json"
        source = {"schema": "prompt-workbench/tag-catalog", "version": 1,
                  "categories": [{"id": "other", "level": "large", "ja": "その他"}], "tags": []}
        path.write_text(json.dumps(source), encoding="utf-8")
        self.assertTrue(self.append("tag", "custom", ["new_tag"]))
        saved = json.loads(path.read_bytes())
        self.assertEqual(saved["schema"], source["schema"])
        self.assertEqual(saved["categories"][0], source["categories"][0])
        self.assertEqual([item["ja"] for item in saved["categories"][1:]], ["未設定"] * 3)
        self.assertEqual(saved["tags"][0]["prompt"], "new_tag")
        self.assertEqual(saved["tags"][0]["categoryId"], saved["categories"][-1]["id"])

    def test_default_and_named_sets_keep_images_order_and_weights(self):
        original = {"name": "海", "id": "sea", "tags": ["shore"], "image_path": "sea.jpg", "favorite": True}
        for file, path in [("", self.data / "tag_sets.json"), ("mine", self.storage / "mine.json")]:
            with self.subTest(file=file):
                self.write_library(path, "sets", [original])
                tags = ["(blue hair:1.2)", "red eyes"]
                self.assertTrue(self.append("set", file, tags, "髪と目"))
                self.assertFalse(self.append("set", file, ["(BLUE_hair:1.20)", "red_eyes"], "duplicate"))
                self.assertTrue(self.append("set", file, tags[::-1], "reverse"))
                old, new, reverse = self.read_group(path)["sets"]
                self.assertEqual(old, original)
                self.assertEqual(new["tags"], tags)
                self.assertEqual(reverse["tags"], tags[::-1])
                self.assertNotEqual(new["id"], reverse["id"])

    def test_invalid_input_never_falls_back_to_default(self):
        catalog = self.data / "tag_catalog.json"
        sets = self.data / "tag_sets.json"
        self.write_library(catalog, "tags", [])
        self.write_library(sets, "sets", [])
        before = catalog.read_bytes(), sets.read_bytes()
        for args in [
            ("tag", "../data/tag_catalog", ["x"]), ("tag", "missing", ["x"]),
            ("set", "missing", ["x", "y"], "set"), ("tag", "tag_catalog", [" "]),
            ("set", "", ["x", "y"], ""), ("set", "", ["x"] * 101, "large"),
        ]:
            with self.subTest(args=args):
                with self.assertRaises((ValueError, FileNotFoundError)):
                    self.append(*args)
                self.assertEqual((catalog.read_bytes(), sets.read_bytes()), before)

    def test_failed_replace_keeps_original_and_cleans_up(self):
        path = self.data / "tag_catalog.json"
        self.write_library(path, "tags", [])
        before = path.read_bytes()
        with mock.patch.object(routes.os, "replace", side_effect=PermissionError):
            with self.assertRaises(PermissionError):
                self.append("tag", "tag_catalog", ["example"])
        self.assertEqual(path.read_bytes(), before)
        self.assertEqual(list(self.data.iterdir()), [path])
