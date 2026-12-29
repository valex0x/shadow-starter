"""Create a self-contained film folder or render an included example."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave
import zipfile


ROOT = Path(__file__).resolve().parent
CORE = ROOT / "studio"
FORMATS = {"full-hd": (1920, 1080), "wide": (1280, 720), "vertical": (720, 1280), "square": (1080, 1080)}
EXAMPLES = ("relay","kite","kite-rough","parry")


def create(target, source, aspect="full-hd", fps=24, seconds=6, title=None, profile=None, auto=False):
    if target.exists() or target.is_symlink():
        raise SystemExit("Choose a new folder. Existing projects are never replaced.")
    if not 6 <= fps <= 120 or not 2 <= seconds <= 3600:
        raise SystemExit("For the starter use 6–120 fps and 2–3600 seconds.")
    is3d=source=="three"
    if profile is None:
        profile="off" if is3d else "chef-v3"
    width,height=FORMATS[aspect]
    if is3d:
        film=(CORE/"flight.js").read_text(encoding="utf8")
    elif source == "blank":
        film = (CORE / "template.js").read_text(encoding="utf-8")
        film = film.replace('const motionProfile = "chef-v3";', 'const motionProfile = '+json.dumps(profile)+';')
        film = film.replace("const fps = 24, seconds = 6, width = 1920, height = 1080;",
                            f"const fps = {fps}, seconds = {seconds}, width = {width}, height = {height};")
        film = film.replace('const title = "Catch";', "const title = " + json.dumps(title or target.name) + ";")
    else:
        film = (ROOT / "films" / source / "film.js").read_text(encoding="utf-8")
    target.mkdir(parents=True)
    (target / "film.js").write_text(film, encoding="utf-8")
    shell = (CORE / "scene.html").read_text(encoding="utf-8")
    before, rest = shell.split("<script>", 1)
    after = rest.split("</script>", 1)[1]
    (target / "edits.js").write_text("window.FRAME_EDITS = [];\n", encoding="utf-8")
    (target/"audio-edit.js").write_text("window.CUT_AUDIO = null;\n",encoding="utf8")
    scripts = '<script src="edits.js"></script><script src="audio-edit.js"></script>'
    if source in ("blank","three"):
        cfg=dict(width=width,height=height,fps=fps,frames=int(seconds*fps+.5),
                 title=title or target.name,motionProfile=profile,engine="three" if is3d else "canvas")
        (target/"project.js").write_text("window.PROJECT = "+json.dumps(cfg)+";\n",encoding="utf8")
        (target/"direction.js").write_text("window.DIRECTION = null;\n",encoding="utf8")
        scripts+='<script src="project.js"></script><script src="direction.js"></script>'
    if is3d:
        shutil.copytree(CORE/"three",target/"three")
        shutil.copyfile(ROOT/"preview.py",target/"preview.py")
        scripts += """<script>
window.filmReady=location.protocol==="file:"?
  Promise.reject(Error("Run python preview.py in this project, then open the printed local URL.")):
  import("./film.js");
</script>"""
    else:
        scripts+='<script src="film.js"></script>'
    (target / "scene.html").write_text(before + scripts + after, encoding="utf-8")
    for name in ("engine.js", "sound.js", "player.js", "dynamics.js", "body.js", "expression.js"):
        shutil.copyfile(CORE / name, target / name)
    for name in ("export.py","reference.py","review.py","frame_cache.py","offline.py","offline.cjs","quality.py","versions.py",".gitignore"):
        shutil.copyfile(ROOT / name, target / name)
    for src, dest in (("direct.md","SKILL.md"),("making-films.md","README.md"),
                      ("reference.md","reference.md"),("brief.md","brief.md"),("auto.md","auto.md"),("production.md","production.md")):
        shutil.copyfile(ROOT / "docs" / src, target / dest)
    (target / "assets").mkdir()
    if auto:
        from stories import initialize
        initialize(target)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="action", required=True)
    new = sub.add_parser("new", help="Create a separate editable film folder.")
    new.add_argument("folder", type=Path)
    new.add_argument("--from", dest="source", choices=("blank","three", *EXAMPLES))
    new.add_argument("--brief",help="Route an English or Russian brief locally.")
    new.add_argument("--acting",action="store_true",help="Enable character timing in a 3D shot.")
    new.add_argument("--format", choices=FORMATS)
    new.add_argument("--fps", type=int)
    new.add_argument("--seconds", type=float)
    new.add_argument("--title")
    new.add_argument("--motion-profile",choices=("chef-v3","calm","off"))
    new.add_argument("--auto",action="store_true",help="Set up a one-brief project with three story candidates.")
    direct = sub.add_parser("direct",help="Compile a JSON file of story beats into the project.")
    direct.add_argument("folder",type=Path)
    direct.add_argument("sheet",type=Path)
    route = sub.add_parser("route",help="Inspect a brief without creating files.")
    route.add_argument("brief")
    for name,help_text in (("branch","Restore an archived movie into a new project."),("remix","Replace a verified movie soundtrack without encoding its pictures.")):
        p=sub.add_parser(name,help=help_text)
        p.add_argument("movie",type=Path)
        p.add_argument("target",type=Path)
        if name=="remix":
            p.add_argument("--mix",required=True,type=Path)
    tl=sub.add_parser("timeline",help="Check an edit list. Export only with --out.")
    tl.add_argument("sheet",type=Path)
    tl.add_argument("--out",type=Path)
    tl.add_argument("--board",type=Path)
    tl.add_argument("--draft",action="store_true")
    group=tl.add_mutually_exclusive_group()
    group.add_argument("--mix",type=Path)
    group.add_argument("--silent",action="store_true")
    choose = sub.add_parser("choose",help="Rank three story ideas scored by your coding assistant.")
    choose.add_argument("folder",type=Path)
    join = sub.add_parser("join",help="Assemble local MP4 clips in the supplied order.")
    join.add_argument("clips",nargs="+",type=Path)
    join.add_argument("--out",required=True,type=Path)
    join.add_argument("--format",choices=FORMATS,default="full-hd")
    join.add_argument("--fps",type=int,default=30)
    render = sub.add_parser("render", help="Render an example using a temporary project.")
    render.add_argument("example", choices=EXAMPLES)
    render.add_argument("--test", action="store_true")
    render.add_argument("--out", type=Path)
    render.add_argument("--browser", choices=["chromium", "chrome", "msedge"])
    opts = ap.parse_args()
    if opts.action in ("branch","remix"):
        import versions
        if opts.action=="branch":
            versions.branch(opts.movie,opts.target)
        else:
            versions.remix(opts.movie,opts.target,opts.mix)
    elif opts.action=="timeline":
        import timeline
        timeline.run(opts)
    elif opts.action=="direct":
        from director import direction
        direction(opts.folder,opts.sheet)
    elif opts.action=="route":
        import director
        route=director.select(opts.brief)
        print(route,director.choose(route,opts.brief))
    elif opts.action == "choose":
        from stories import choose_story
        choose_story(opts.folder)
    elif opts.action == "join":
        from assemble import assemble
        assemble(opts.clips,opts.out,FORMATS[opts.format],opts.fps)
    elif opts.action == "new":
        import director
        if opts.source in EXAMPLES and (opts.auto or opts.acting or opts.brief or any(x is not None for x in (opts.format,opts.fps,opts.seconds,opts.title,opts.motion_profile))):
            ap.error("Examples keep their own timing and framing. Use a blank project for format options.")
        route=director.select(opts.brief) if opts.brief else None
        if route:
            print("Brief route",route)
            if not opts.source and route not in ("canvas","acting","three","explainer","panel","review"):
                print("No new scene created. See docs/production.md for this workflow.")
                return
        source=opts.source or ("three" if route=="three" else "blank")
        profile=opts.motion_profile or director.choose(
            "acting" if opts.acting or source=="blank" and route not in ("explainer","panel") else source,opts.brief or "")
        create(opts.folder,source,opts.format or "full-hd", opts.fps if opts.fps is not None else 24,
               opts.seconds if opts.seconds is not None else 6, opts.title, profile, opts.auto)
        if source=="three":
            print("Run python preview.py from the new folder. Open the printed address.")
        else:
            print("Open", (opts.folder / "scene.html").resolve())
        print("Edit film.js and refresh. Read SKILL.md for the agent workflow.")
    else:
        path = opts.out or Path(opts.example + ("-test.mp4" if opts.test else ".mp4"))
        with TemporaryDirectory(prefix="shadow-",dir=path.resolve().parent) as work:
            project = Path(work) / opts.example
            create(project, opts.example)
            cmd = [sys.executable, str(project / "export.py"), "--out", str(path.absolute())]
            if opts.test:
                cmd.append("--test")
            if opts.browser:
                cmd.extend(["--browser", opts.browser])
            raise SystemExit(subprocess.call(cmd))


if __name__ == "__main__":
    try:
        main()
    except (OSError,ValueError,wave.Error,zipfile.BadZipFile,subprocess.CalledProcessError) as err:
        raise SystemExit(str(err))
