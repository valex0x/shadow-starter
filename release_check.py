"""Preflight the public kit. Read the Git index by default, never print matches."""
import argparse
import hashlib
from pathlib import Path
import re
import subprocess as sp
import sys

ROOT=Path(__file__).resolve().parent
# Approved public media, by Git blob. Review provenance before extending this list.
MEDIA={
    "Opening-and-ending.png": "c044096cd331d59b4802b10c2d1be03000428c07",
    "mix.wav": "5c0e1e030d3188a7cce33db4c7ce66651d0630e6",
    "posters/breakfast-v3.gif": "7bcd05a07b22af89a706104ce629fc9a2b963e00",
    "posters/breakfast-v3.mp4": "6765db6df21c642dbfa583597fa1088ce1f692c8",
    "posters/relay.jpg": "8f84b30d81a24b4b05d02ddbfd4c1e76dc24f1d9",
    "posters/shadow.jpg": "2af34552c375397480c338e39fe7b8b767feb83c",
    "posters/the-shadow-v5.gif": "9385b81476948ee31c2876de0fd07f3ad7f3c4e1",
    "posters/the-shadow-v5.mp4": "38f122ddd1574eb1785e962844b77893c2761b30",
    "refs/00-Opening.png": "182bf5fc9ba241116c3a6ec838f4dcb6c4d07e55",
    "refs/01-Cover.png": "978c4b429acfc3f93a9307d42693b707e609c6bc",
    "refs/03-Shadow.png": "e740eae098a0be2d4b995031a1b6955d41787de5",
}
THREE={'studio/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc', 'studio/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578', 'studio/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341'}
LOCAL=re.compile(r"(?i)(^|/)(?:\.env(?:\..*)?|\.venv|__pycache__|projects?|my-film|assets|"
                 r"lines\.json|beats\.json|timeline\.json|board\.html|\.frame-cache\.zip|\.agents|\.codex|work|CURRENT\.md|ideas\.json|selection\.json|"
                 r"[^/]+\.report\.json|[^/]*\.(?:key|pem|pfx|log|zip|sqlite|bak))($|/)")
CHECKS={
    "local path":r"(?i)(?:[a-z]:[\\/]+(?:Users|Documents and Settings)[\\/]|/(?:Users|home|mnt/data|private/tmp)/|file[:]//|DESKTOP-[A-Z0-9]{5,})",
    "email":r"(?i)\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b",
    "credential":r"(?:github_pat_[a-zA-Z0-9_]{20,}|gh[pousr]_[a-zA-Z0-9]{25,}|sk-[\w-]{24,}|-----BEGIN (?:\w+ )?PRIVATE KEY-----)",
    "private attachment":r"(?:sandbox[:]/|libfile[_-][\w-]{16,})",
}


def git(*args):
    return sp.check_output(["git",*args],cwd=ROOT)


def check(name,data):
    if LOCAL.search(name):
        return ["private working file"]
    if name in THREE:
        # Only the exact upstream files are exempt from scanning generic protocol examples.
        return [] if hashlib.sha256(data.replace(b"\r\n",b"\n")).hexdigest()==THREE[name] else ["changed Three.js distribution"]
    if name in MEDIA:
        header=f"blob {len(data)}\0".encode()
        return [] if hashlib.sha1(header+data).hexdigest()==MEDIA[name] else ["changed public media"]
    if Path(name).suffix not in (".py",".js",".cjs",".md",".csv",".html",".css") and name not in (
            ".gitignore",".githooks/pre-commit","LICENSE"):
        return ["unreviewed file type"]
    try:
        text=data.decode("utf8")
    except UnicodeDecodeError:
        return ["unknown binary"]
    if "\0" in text:
        return ["unexpected binary"]
    return [label for label,pattern in CHECKS.items() if re.search(pattern,name+"\n"+text)]


def audit(folder=False):
    problems=[]
    if folder:
        files=[p for p in ROOT.rglob("*") if ".git" not in p.relative_to(ROOT).parts
               and (p.is_file() or p.is_symlink())]
        names={p.relative_to(ROOT).as_posix() for p in files}
    else:
        names={n.decode("utf8") for n in git("ls-files","-z").split(b"\0") if n}
        for role in ("GIT_AUTHOR_IDENT","GIT_COMMITTER_IDENT"):
            if not re.search(rb"<[^>]+@users\.noreply\.github\.com>",git("var",role),re.I):
                problems.append("Use a GitHub noreply address for "+role)
    for number,name in enumerate(sorted(names),1):
        if folder:
            if (ROOT/name).is_symlink():
                problems.append("Review symbolic link")
                continue
            data=(ROOT/name).read_bytes()
        else:
            if git("ls-files","--stage","--",name).startswith((b"120000",b"160000")):
                problems.append("Review link or submodule")
                continue
            data=git("show",":"+name)
        issues=check(name,data)
        if issues:
            problems.append(f"Item {number} — "+", ".join(issues))
    if set(THREE)-names:
        problems.append("The kit is missing Three.js modules or the license")
    if set(MEDIA)-names:
        problems.append("The kit is missing approved media")
    if problems:
        raise SystemExit("\n".join(problems))
    print(f"Checked {len(names)} files including {len(MEDIA)} approved media blobs.")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder",action="store_true",help="Check a clean extracted distribution instead of the index.")
    try:
        audit(parser.parse_args().folder)
    except (OSError,sp.CalledProcessError) as exc:
        sys.exit("Could not inspect the release. Check Git or use --folder on a clean extraction.")
