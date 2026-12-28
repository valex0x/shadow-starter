"""Small, offline checks for the public kit. Run from the repository root."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import release_check
import review
import stories
import studio


class Projects(unittest.TestCase):
    def test_new_and_guided(self):
        with tempfile.TemporaryDirectory(dir=studio.ROOT) as folder:
            root=Path(folder)
            studio.create(root/"new","blank",auto=True)
            studio.create(root/"article","blank","wide")
            for name,size in (("new",1920),("article",1280)):
                job=root/name
                self.assertIn(f"width = {size}",(job/"film.js").read_text("utf8"))
                self.assertIn('const motionProfile = "chef-v3"',(job/"film.js").read_text("utf8"))
                self.assertEqual((job/"ideas.json").exists(),name=="new")
                for file in ["dynamics.js","engine.js","edits.js","scene.html","frame_cache.py","auto.md"]:
                    self.assertTrue((job/file).is_file())
            with self.assertRaises(SystemExit):
                studio.create(root/"new","blank")

    def test_selection(self):
        with tempfile.TemporaryDirectory(dir=studio.ROOT) as folder:
            root=Path(folder)
            stories.initialize(root)
            with self.assertRaises(ValueError):
                stories.choose_story(root)
            ideas=[dict(title=name,opening="start",turn=name,ending="end",hardest_action="leap",
                        reason="readable",scores=dict.fromkeys(stories.WEIGHTS,n))
                   for name,n in [("A",2),("B",5),("C",4)]]
            (root/"ideas.json").write_text(json.dumps(ideas),"utf8")
            stories.choose_story(root)
            saved=json.loads((root/"selection.json").read_text("utf8"))
            self.assertEqual(saved["selected"],"B")
            self.assertEqual(saved["ranked"][0]["total"],50)
            with self.assertRaises(FileExistsError):
                stories.choose_story(root)

    def test_example_sources(self):
        with tempfile.TemporaryDirectory(dir=studio.ROOT) as folder:
            for name in studio.EXAMPLES:
                job=Path(folder)/name
                studio.create(job,name)
                source=studio.ROOT/"films"/name/"film.js"
                self.assertEqual((job/"film.js").read_text("utf8"),source.read_text("utf8"))

    def test_shot_time(self):
        spec=dict(cuts=[dict(start=30,end=90,profile="chef-v3",unit=500,
                 events=[dict(frame=10,id="hit",response="wrist")])])
        rows=[[i,["hit"],dict(points={"wrist":[0,0]},planted={"foot":[i,0]},
                                airborne={"ball":[i,i]})] for i in range(30,90)]
        result=review.check_motion(spec,rows,(30,0,90,1920,1080))[0]
        warnings={w["code"]:w["start"] for w in result["warnings"]}
        self.assertEqual(warnings["missing-reaction"],40)
        self.assertEqual(warnings["foot-slip"],30)
        self.assertIn("flight-path",warnings)
        self.assertIn("freeze",warnings)
        self.assertNotIn("partial-sampling",warnings)

    def test_audio_shift(self):
        samples=[0]*4000
        samples[123]=12000
        with patch("review.decoded_audio",side_effect=[samples,[0]*120+samples[:-120]]):
            self.assertEqual(review.compare_audio(None,None)["review_ms"],[0])

    def test_release(self):
        for filename in ["projects/example/film.js","notes.pem",".env","posters/new.mp4","mix.wav"]:
            self.assertTrue(release_check.check(filename,b"test"))
        self.assertTrue(release_check.check("text.md",b"person"+b"@"+b"example.org"))
        self.assertFalse(release_check.check("text.md",b"An original story."))


if __name__=="__main__":
    unittest.main()
