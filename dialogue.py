"""Make a local dialogue stem and matching SRT from a frame sheet. Never encodes video."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile
import wave
import versions


def stamp(samples):
    t=round(samples/48)
    t,ms=divmod(t,1000)
    t,s=divmod(t,60)
    h,m=divmod(t,60)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def cues(data):
    frames,fps,lines=data["frames"],data["fps"],data["lines"]
    if (type(fps)!=int or not 1<=fps<=120 or type(frames)!=int or not 0<frames<=fps*3600
            or not isinstance(lines,list) or not lines):
        raise ValueError("Provide fps, frames and a non-empty lines array")
    end=0
    for line in lines:
        a,b=line["start"],line["end"]
        if not (type(a)==type(b)==int and end<=a<b<=frames):
            raise ValueError("Keep lines in order, with no overlaps")
        text=line["text"].strip()
        if not text or len(text.splitlines())>2 or any(not row.strip() or len(row)>54 for row in text.splitlines()):
            raise ValueError("Use one or two caption lines of up to 54 characters each")
        yield round(a*48000/fps),round(b*48000/fps),text,line.get("file")
        end=b


def synthesize(text,dest,model,sapi):
    if model:
        with wave.open(str(dest),"wb") as out:
            model.synthesize_wav(text,out)
    elif sapi:
        script=("Add-Type -AssemblyName System.Speech; "
                "$s=New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                "try {$s.SetOutputToWaveFile($env:STUDIO_OUTPUT); $s.Speak($env:STUDIO_LINE)} "
                "finally {$s.Dispose()}")
        subprocess.run(["powershell.exe","-NoProfile","-NonInteractive","-Command",script],
                       env=dict(os.environ,STUDIO_OUTPUT=str(dest),STUDIO_LINE=text),check=True,
                       creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
    else:
        raise ValueError("Provide a recorded file for each line or select a local voice")


def build(sheet,out,model=None,sapi=False):
    versions.unused(out)
    data=json.loads(sheet.read_text("utf8"))
    lines=list(cues(data))
    total=round(data["frames"]*48000/data["fps"])
    subtitles=[]
    def silence(wav,n):
        while n:
            block=min(48000,n)
            wav.writeframesraw(bytes(block*4))
            n-=block
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        folder=Path(tmp)
        cursor=0
        with wave.open(str(folder/"mix.wav"),"wb") as wav:
            wav.setparams((2,2,48000,0,"NONE",""))
            for i,(a,b,text,file) in enumerate(lines,1):
                source=(sheet.parent/file).resolve(strict=True) if file else folder/f"line-{i}.wav"
                if not file:
                    synthesize(text,source,model,sapi)
                pcm=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-protocol_whitelist","file,pipe",
                     "-i",source,"-map","0:a:0","-ar","48000","-ac","2","-f","s16le","pipe:1"])
                if not pcm or len(pcm)>4*(b-a):
                    raise ValueError(f"Line {i} is empty or too long for its slot")
                silence(wav,a-cursor)
                wav.writeframesraw(pcm)
                cursor=a+len(pcm)//4
                subtitles.append(f"{i}\n{stamp(a)} --> {stamp(b)}\n{text}\n")
            silence(wav,total-cursor)
        (folder/"captions.srt").write_text("\n".join(subtitles),encoding="utf8")
        out.mkdir()
        for name in ("mix.wav","captions.srt"):
            versions.publish(folder/name,out/name)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("sheet",type=Path)
    p.add_argument("out",type=Path)
    voice=p.add_mutually_exclusive_group()
    voice.add_argument("--sapi",action="store_true",help="Use the Windows default voice")
    voice.add_argument("--piper",type=Path,help="Local Piper ONNX model with its companion configuration")
    opts=p.parse_args()
    model=None
    if opts.piper:
        from piper import PiperVoice
        model=PiperVoice.load(str(opts.piper))
    build(opts.sheet,opts.out,model,opts.sapi)
