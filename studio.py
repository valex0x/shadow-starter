"""Create a self-contained film folder or render an included example."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parent
CORE = ROOT / "studio"
FORMATS = {"full-hd": (1920, 1080), "wide": (1280, 720), "vertical": (720, 1280), "square": (1080, 1080)}
EXAMPLES = ("relay","kite","kite-rough")


def create(target, source, aspect="full-hd", fps=24, seconds=6, title=None, profile="chef-v3", auto=False):
    if target.exists() or target.is_symlink():
        raise SystemExit("Choose a new folder. Existing projects are never replaced.")
    if not 6 <= fps <= 120 or not 2 <= seconds <= 3600:
        raise SystemExit("For the starter use 6–120 fps and 2–3600 seconds.")
    if source == "blank":
        film = (CORE / "template.js").read_text(encoding="utf-8")
        width, height = FORMATS[aspect]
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
    scripts = '<script src="edits.js"></script><script src="film.js"></script>'
    (target / "scene.html").write_text(before + scripts + after, encoding="utf-8")
    for name in ("engine.js", "sound.js", "player.js", "dynamics.js"):
        shutil.copyfile(CORE / name, target / name)
    for name in ("export.py","reference.py","review.py","frame_cache.py","offline.py","offline.cjs",".gitignore"):
        shutil.copyfile(ROOT / name, target / name)
    for src, dest in (("direct.md","SKILL.md"),("making-films.md","README.md"),
                      ("reference.md","reference.md"),("brief.md","brief.md"),("auto.md","auto.md")):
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
    new.add_argument("--from", dest="source", choices=("blank", *EXAMPLES), default="blank")
    new.add_argument("--format", choices=FORMATS)
    new.add_argument("--fps", type=int)
    new.add_argument("--seconds", type=float)
    new.add_argument("--title")
    new.add_argument("--motion-profile",choices=("chef-v3","calm","off"))
    new.add_argument("--auto",action="store_true",help="Set up a one-brief project with three story candidates.")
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
    if opts.action == "choose":
        from stories import choose_story
        choose_story(opts.folder)
    elif opts.action == "join":
        from assemble import assemble
        assemble(opts.clips,opts.out,FORMATS[opts.format],opts.fps)
    elif opts.action == "new":
        if opts.source != "blank" and (opts.auto or any(x is not None for x in (opts.format,opts.fps,opts.seconds,opts.title,opts.motion_profile))):
            ap.error("Examples keep their own timing and framing. Use a blank project for format options.")
        create(opts.folder, opts.source, opts.format or "full-hd", opts.fps if opts.fps is not None else 24,
               opts.seconds if opts.seconds is not None else 6, opts.title, opts.motion_profile or "chef-v3", opts.auto)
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
    except (OSError,ValueError,subprocess.CalledProcessError) as err:
        raise SystemExit(str(err))
