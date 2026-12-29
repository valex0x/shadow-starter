"""Unit probes for production features. These never encode video."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import dialogue
import director
import quality
import release_check
import review
import stories
import studio
import timeline
import versions


class Production(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory(dir=studio.ROOT)
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.job=self.root/"job"

    def test_stages(self):
        studio.create(self.job,"three",fps=30,seconds=7)
        for name in ["three/three.core.js","three/three.module.js","three/LICENSE","preview.py","project.js"]:
            self.assertTrue((self.job/name).is_file())
        self.assertIn('"frames": 210',(self.job/"project.js").read_text("utf8"))
        self.assertIn('import("./film.js")',(self.job/"scene.html").read_text("utf8"))
        self.assertIn('WebGLRenderer',(self.job/"film.js").read_text("utf8"))
        self.assertFalse((self.job/"three"/"node_modules").exists())

    def test_license_and_runtime(self):
        for name in release_check.THREE:
            data=(studio.ROOT/name).read_bytes()
            self.assertFalse(release_check.check(name,data))
            self.assertTrue(release_check.check(name,data+b"x"))

    def test_routing(self):
        for brief,expected in [
            ("полет через город","three"),("fly through a portal","three"),
            ("script only for a 3D chase","text"),("replace the music","sound"),
            ("поменяй звук","sound"),("continue my film","continue"),
            ("смонтируй клипы","montage"),("camera in Blender","blender"),
            ("chef flips a pancake","acting"),("no 3D, 2D cartoon","acting")]:
            self.assertEqual(director.select(brief),expected,brief)
        self.assertEqual(director.choose("acting","slow camera and calm music"),"chef-v3")
        self.assertEqual(director.choose("acting","gentle chef"),"calm")
        self.assertEqual(director.choose("acting","still character"),"off")

    def test_beats(self):
        studio.create(self.job,"blank")
        path=self.job/"beats.json"
        hit=dict(frame=38,motion=dict(id="touch",response="wrist"))
        path.write_text(json.dumps(dict(beats=[dict(frame=12),hit])),"utf8")
        director.direction(self.job,path)
        compiled=self.job/"direction.js"
        data=compiled.read_text("utf8")
        self.assertIn('"frame": 38',data)
        self.assertNotIn('"frame": 12',data)
        for bad in [[hit,hit],[dict(frame=144)],[dict(frame=-1)],[hit,dict(frame=17)]]:
            path.write_text(json.dumps(dict(beats=bad)),"utf8")
            with self.assertRaises(ValueError):
                director.direction(self.job,path)
            self.assertEqual(data,compiled.read_text("utf8"))

    def test_weak_pitches(self):
        ideas=[dict(title=i,opening="start",turn=i,ending="stop",hardest_action="turn",reason="too busy",
                    scores=dict.fromkeys(stories.WEIGHTS,2)) for i in "ABC"]
        (self.root/"ideas.json").write_text(json.dumps(ideas),"utf8")
        with self.assertRaises(ValueError):
            stories.choose_story(self.root)
        self.assertFalse((self.root/"selection.json").exists())

    def test_story_to_action(self):
        studio.create(self.job,"blank",auto=True)
        ideas=[dict(title=k,opening="start",turn=k,ending="end",hardest_action="catch",reason="visible",
                    scores=dict.fromkeys(stories.WEIGHTS,n),
                    direction=dict(beats=[dict(frame=n*10,motion=dict(id=k,response="palm"))]))
               for k,n in zip("ABC",[3,5,4])]
        (self.job/"ideas.json").write_text(json.dumps(ideas),"utf8")
        stories.choose_story(self.job)
        compiled=(self.job/"direction.js").read_text("utf8")
        self.assertIn('"id": "B"',compiled)
        self.assertIn('"frame": 50',compiled)

    def test_snapshot(self):
        studio.create(self.job,"three",auto=True)
        movie=self.root/"sample.mp4"
        movie.write_bytes(b"fixture")
        original=versions.snapshot(self.job)
        versions.pack(self.job,movie,{"frames":144},original,versions.sidecar(movie))
        (self.job/"film.js").write_text("later revision","utf8")
        restored=self.root/"cut"
        versions.branch(movie,restored)
        self.assertEqual(versions.snapshot(restored),original)
        with self.assertRaises(FileExistsError):
            versions.branch(movie,restored)
        with self.assertRaises(ValueError):
            versions.pack(self.job,movie,{},original,self.root/"second.zip")
        movie.write_bytes(b"unrelated")
        with self.assertRaises(ValueError):
            versions.verify(movie)

    def test_local_files(self):
        for path in ("../a","assets/../a","assets/.env","/absolute","film.py","lib/C:/file.js"):
            self.assertFalse(versions.allowed(path))
        for path in ("board.html","beats.json","timeline.json","film.sources.zip"):
            self.assertTrue(release_check.check(path,b"private"))

    def test_captions(self):
        line=dict(start=6,end=48,text="Hello")
        data=dict(fps=24,frames=72,lines=[line])
        a,b,*_=next(dialogue.cues(data))
        self.assertEqual((dialogue.stamp(a),dialogue.stamp(b)),("00:00:00,250","00:00:02,000"))
        data["lines"].append(line)
        with self.assertRaises(ValueError):
            list(dialogue.cues(data))

    def test_sync(self):
        reference=[0]*2000
        reference[751]=-18000
        for shift in (96,97,576,-576):
            actual=[0]*len(reference)
            actual[751+shift]=-17600
            if abs(shift)<=96:
                self.assertEqual(quality.compare_window(reference,actual,0),shift)
            else:
                with self.assertRaisesRegex(ValueError,"offset") as err:
                    quality.compare_window(reference,actual,0)
                self.assertIn(f"{shift:+d}",str(err.exception))
        self.assertIsNone(quality.compare_window([0]*120,[0]*120,0))
        self.assertEqual(list(quality.windows(36001)),[0,12000,12001])

    def test_partial_pose_from_browser(self):
        spec=dict(cuts=[dict(start=0,end=1,profile="chef-v3",unit=500,events=[])])
        samples=[[0,[],dict(points=None,planted=None,airborne=None)]]
        report=review.check_motion(spec,samples,(24,0,1,1920,1080))[0]
        self.assertEqual({r["code"] for r in report["warnings"]},{"no-events","no-actor-points"})
        samples[0][2]["points"]={"hand":[1,2,3]}
        self.assertEqual(review.check_motion(spec,samples,(24,0,1,1920,1080))[0]["measured"]["points"],["hand"])

    def test_frame_review(self):
        result=quality.changes([0]*10+[50,1],74,24)
        self.assertEqual(result["still_ranges"],[[74,84]])
        self.assertEqual(result["largest_changes"][0],[85,50])

    def test_timeline(self):
        (self.root/"a.mp4").write_bytes(b"fixture")
        cfg={"shots":[dict(id="a",source="a.mp4",start=0,end=30,speed=2,motion="required")],
             "cues":[dict(shot="a",frame=15,offset=14,tolerance=1)]}
        def plan(still=False):
            job=dict(grid=dict(fps=30,width=1920,height=1080,frames=30),route="montage",cues=[],notes=[],shots=[])
            with patch("timeline.probe",return_value=dict(width=1920,height=1080,fps=30,seconds=2)), \
                 patch("timeline.measure",side_effect=lambda row:row.update(still=still)):
                timeline.plan(job,cfg,self.root)
            return job
        self.assertEqual(plan()["cues"][0]["delta"],-1)
        with self.assertRaises(ValueError):
            plan(True)
        cfg["cues"][0]["tolerance"]=0
        with self.assertRaises(ValueError):
            plan()
        cfg["shots"][0]["start"]=1
        with self.assertRaises(ValueError):
            plan()

    @unittest.skipUnless(shutil.which("node"),"Optional Node.js pose checks")
    def test_poses(self):
        subprocess.run(["node",studio.ROOT/"tests"/"acting.cjs"],check=True)


if __name__=="__main__":
    unittest.main()
