"""Stdlib-only tests: `python -m unittest` from the repo root."""

import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import gamenight
from gamenight import data, research


class DataFile(unittest.TestCase):
    """data/games.json missing (fresh clone) vs present (after init)."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.shelf = self.tmp / "data" / "games.json"
        for name, value in (("DATA_FILE", self.shelf), ("BACKUP_DIR", self.tmp / "backups")):
            patcher = mock.patch.object(data, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        env = mock.patch.dict("os.environ", {data.HOOK_ENV: ""})
        env.start()
        self.addCleanup(env.stop)


    def test_init_copies_example_then_refuses_to_overwrite(self):
        data.init()
        self.assertEqual(self.shelf.read_bytes(), gamenight.SEED_FILE.read_bytes())
        self.shelf.write_text("[]\n", encoding="utf-8")
        with self.assertRaises(SystemExit):
            data.init()
        self.assertEqual(self.shelf.read_text(encoding="utf-8"), "[]\n")


    def test_save_runs_after_write_hook(self):
        data.init(empty=True)
        marker = self.tmp / "hook-ran"
        script = self.tmp / "hook.py"
        script.write_text(f"open({str(marker)!r}, 'w').write('ok')\n", encoding="utf-8")
        with mock.patch.dict("os.environ", {data.HOOK_ENV: f'"{sys.executable}" "{script}"'}):
            data.save_games([{"name": "x"}])
        self.assertTrue(marker.exists())


class ForceReplace(unittest.TestCase):
    def test_keeps_imported_gpt_ranks(self):
        gpt = {"counts": {"2": {"tier": "S", "rank": 1, "why": "x"}}}
        with mock.patch("builtins.print"):
            merged = research.merge([{"name": "X", "gpt": gpt}], {"name": "x"}, force=True)
        self.assertEqual(merged, [{"name": "x", "gpt": gpt}])


if __name__ == "__main__":
    unittest.main()
