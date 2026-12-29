"""Local film snapshots. Keep archives private. Open only your own trusted projects."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import stat
import subprocess as sp
from tempfile import TemporaryDirectory
import wave
import zipfile
import quality

# Archive generated projects, never an entire workspace.
TOP=set(("scene.html film.js project.js direction.js edits.js audio-edit.js body.js engine.js "
         "expression.js dynamics.js sound.js player.js mix.wav export.py review.py quality.py "
         "frame_cache.py versions.py offline.cjs offline.py preview.py captions.srt lines.json brief.md auto.md README.md "
         "SKILL.md reference.py reference.md production.md ideas.json selection.json beats.json "
         ".gitignore").split())


def digest(path):
    h=hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda:stream.read(1048576),b""):
            h.update(block)
    return h.hexdigest()


def allowed(name):
    parts=PurePosixPath(name).parts
    return bool(parts and str(PurePosixPath(name))==name and "\\" not in name and ":" not in name and
                not any(p in (".","..") or p.endswith((" ",".")) for p in parts) and
                (name in TOP or (len(parts)>1 and parts[0] in ("three","assets","lib") and
                 all(not p.startswith(".") for p in parts))))


def snapshot(root):
    if not (root/"film.js").is_file() or not (root/"engine.js").is_file():
        raise ValueError("Use --archive inside a generated project")
    files={}
    def visit(base):
        for p in sorted(base.iterdir()):
            if p.is_symlink() or getattr(p,"is_junction",lambda:False)():
                raise ValueError("Move links outside the project before archiving")
            name=p.relative_to(root).as_posix()
            if p.is_dir():
                if base!=root or name in ("assets","three","lib"):
                    visit(p)
            elif allowed(name):
                files[name]=digest(p)
            elif base!=root or p.suffix.lower() in (".js",".mjs",".png",".jpg",".wav",".glb",".svg",".webp"):
                raise ValueError("Put project modules under lib/ and media under assets/. Check "+name)
    visit(root)
    return files


def sidecar(movie):
    return movie.with_suffix(".sources.zip")


def unused(path):
    if path.exists() or path.is_symlink():
        raise FileExistsError("Choose a new path for "+str(path))


def pack(root,movie,report,expected,out):
    if snapshot(root)!=expected:
        raise ValueError("Source files changed during export")
    manifest=dict(version=1,mp4=digest(movie),files=expected,report=report)
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_DEFLATED) as z:
        for name in expected:
            z.write(root/name,name)
        z.writestr("manifest.json",json.dumps(manifest,allow_nan=False))
    verify(movie,out)


def verify(movie,archive=None):
    with zipfile.ZipFile(archive or sidecar(movie)) as z:
        m=json.loads(z.read("manifest.json"))
        if m.get("version")!=1 or m["mp4"]!=digest(movie):
            raise ValueError("This movie and snapshot do not match")
        names=z.namelist()
        if (len(names)!=len(set(names)) or set(names)!=set(m["files"])|{"manifest.json"} or
                not {"film.js","engine.js","scene.html"}<=m["files"].keys()):
            raise ValueError("Incorrect snapshot contents")
        for name,expected in m["files"].items():
            if not allowed(name) or stat.S_ISLNK(z.getinfo(name).external_attr>>16):
                raise ValueError("Invalid snapshot path")
            with z.open(name) as stream:
                h=hashlib.sha256()
                for block in iter(lambda:stream.read(1048576),b""):
                    h.update(block)
                if h.hexdigest()!=expected:
                    raise ValueError("Source mismatch in "+name)
    return m


def branch(movie,target):
    unused(target)
    m=verify(movie)
    target.parent.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory(dir=target.parent) as tmp:
        root=Path(tmp)/"project"
        (root/"assets").mkdir(parents=True)
        with zipfile.ZipFile(sidecar(movie)) as z:
            for name in m["files"]:
                dest=root/name
                dest.parent.mkdir(exist_ok=True,parents=True)
                with z.open(name) as src,dest.open("xb") as dst:
                    shutil.copyfileobj(src,dst)
        if snapshot(root)!=m["files"]:
            raise ValueError("Restored files did not match")
        unused(target)
        root.rename(target)
    return m["report"]


def bitstream(movie):
    return sp.check_output(["ffmpeg","-nostdin","-v","error","-i",movie,"-map","0:v:0",
                            "-c:v","copy","-f","hash","-hash","sha256","pipe:1"])


def publish(src,dest):
    with src.open("rb") as a,dest.open("xb") as b:
        shutil.copyfileobj(a,b)


def remix(movie,target,mix):
    unused(target)
    unused(sidecar(target))
    if target.suffix.lower()!=".mp4":
        raise ValueError("Choose an MP4 output")
    with TemporaryDirectory(dir=target.parent) as tmp:
        root=Path(tmp)/"restored"
        report=branch(movie,root)
        fps,count=report["fps"],report["frames"]
        audio=root/"mix.wav"
        shutil.copyfile(mix,audio)
        with wave.open(str(audio)) as f:
            if (f.getframerate()!=48000 or f.getnchannels()!=2 or
                    abs(f.getnframes()-round(count*48000/fps))>1):
                raise ValueError("Use a matching full-length stereo 48 kHz PCM WAV")
        (root/"audio-edit.js").write_text('window.CUT_AUDIO="mix.wav";\n',encoding="utf8")
        result=Path(tmp)/"cut.mp4"
        sp.run(["ffmpeg","-v","error","-nostdin","-n","-i",movie,"-i",audio,
                "-map","0:v:0","-map","1:a:0","-map_metadata","-1","-c:v","copy","-c:a","aac",
                "-b:a","224k","-movflags","+faststart",result],check=True)
        grid=(fps,0,count,report["width"],report["height"])
        report["media"]=quality.inspect(result,audio,grid)
        report.pop("audio",None)
        if bitstream(movie)!=bitstream(result):
            raise ValueError("Video stream changed")
        report["remixed_from"]=digest(movie)
        if verify(movie)["mp4"]!=report["remixed_from"]:
            raise ValueError("Master changed during remix")
        pack(root,result,report,snapshot(root),sidecar(result))
        publish(result,target)
        publish(sidecar(result),sidecar(target))
        print("Verified identical video stream and saved a new snapshot.")
