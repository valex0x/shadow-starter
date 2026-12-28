"""Assemble local film clips with frame-locked picture and sound boundaries."""
from fractions import Fraction
import json
from pathlib import Path
import shutil
import subprocess as sp
from tempfile import TemporaryDirectory

def probe(path):
    return json.loads(sp.check_output(["ffprobe","-v","error","-show_streams","-show_format",
                                       "-of","json",str(path)]))

def assemble(clips,out,size,fps):
    if out.exists() or out.is_symlink() or out.suffix.lower()!=".mp4":
        raise ValueError("Choose an unused MP4 path.")
    if not 6<=fps<=120 or not clips:
        raise ValueError("Use 6–120 fps and at least one clip.")
    w,h=size
    cmd=["ffmpeg","-nostdin","-v","error","-n"]
    graph=[]
    total=0
    for i,path in enumerate(clips):
        if not path.is_file() or path.suffix.lower()!=".mp4":
            raise ValueError("Supply local MP4 clips.")
        src=probe(path.resolve())
        v=next((s for s in src["streams"] if s["codec_type"]=="video" and
                not s.get("disposition",{}).get("attached_pic")),None)
        if not v:
            raise ValueError(f"Clip {i+1} has no video.")
        duration=Fraction(v.get("duration") or src["format"].get("duration","0"))
        length=round(duration*fps)
        if length<1:
            raise ValueError(f"Clip {i+1} is shorter than one output frame.")
        samples=round((total+length)*48000/fps)-round(total*48000/fps)
        total+=length
        cmd+=["-i",str(path.resolve())]
        graph.append(f"[{i}:{v['index']}]setpts=PTS-STARTPTS,fps={fps},"
                     f"scale={w}:{h}:force_original_aspect_ratio=decrease:force_divisible_by=2,"
                     f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,"
                     f"tpad=stop_mode=clone:stop_duration=1,trim=end_frame={length},setpts=N/({fps}*TB)[v{i}]")
        audio=next((s for s in src["streams"] if s["codec_type"]=="audio"),None)
        if audio:
            offset=round(48000*(float(audio.get("start_time",0))-float(v.get("start_time",0))))
            chain=f"[{i}:a:0]aresample=48000,aformat=channel_layouts=stereo,"
            chain+=f"adelay={offset}S:all=1," if offset>=0 else f"atrim=start_sample={-offset},"
            chain+="apad,"
        else:
            chain="anullsrc=r=48000:cl=stereo,"
        graph.append(chain+f"atrim=end_sample={samples},asetpts=N/SR/TB[a{i}]")
    # Concatenate tracks independently. A rounded audio sample must never extend a shot.
    for tag,options in (("v","v=1:a=0"),("a","v=0:a=1")):
        graph.append("".join(f"[{tag}{i}]" for i in range(len(clips)))+
                     f"concat=n={len(clips)}:{options}[{tag}]")
    with TemporaryDirectory(dir=out.parent) as d:
        movie=Path(d)/"cut.mp4"
        sp.run(cmd+["-filter_complex",";".join(graph),"-map","[v]","-map","[a]","-r",str(fps),
                    "-c:v","libx264","-crf","16","-preset","veryfast","-c:a","aac","-b:a","192k",
                    "-movflags","+faststart",str(movie)],check=True)
        v,a=probe(movie)["streams"]
        if ((v["width"],v["height"],int(v["nb_frames"]))!=(w,h,total) or
                Fraction(v["avg_frame_rate"])!=fps or a["codec_name"]!="aac" or
                any(abs(float(s["duration"])-total/fps)>.025 for s in (v,a))):
            raise ValueError("Unexpected duration or frame grid after assembly.")
        sp.run(["ffmpeg","-v","error","-xerror","-i",str(movie),"-f","null","-"],check=True)
        with movie.open("rb") as src,out.open("xb") as dst:
            shutil.copyfileobj(src,dst)
    print(f"Verified {len(clips)} clips, {total} frames at {fps} fps")
