"""Inspect an encoded MP4 and its PCM master. Requires only Python and FFmpeg."""
from array import array
from fractions import Fraction
import json
import math
import re
import struct
import subprocess as sp
import sys
import tempfile
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def atoms(path):
    with Path(path).open("rb") as stream:
        while header:=stream.read(8):
            size,key=struct.unpack(">I4s",header)
            used=8
            if size==1:
                size=struct.unpack(">Q",stream.read(8))[0]
                used=16
            yield key
            if size==0:
                break
            require(size>=used,"Broken MP4 atom")
            stream.seek(size-used,1)


def windows(n):
    require(n>0,"Empty soundtrack")
    last=max(0,n-24000)
    yield from range(0,last+1,12000)
    if last%12000:
        yield last


def offset(ref, actual):
    """Exact linear correlation of two signed PCM16 windows, at most 24,000 samples.

    Pack biased samples in 48-bit lanes. The largest sum of products fits a
    lane. Multiplication gives the convolution. Remove the bias per overlap.
    """
    n=len(ref)
    def packed(values):
        return int.from_bytes(b"".join((x+32768).to_bytes(6,"little") for x in values),"little")
    result=(packed(reversed(ref))*packed(actual)).to_bytes(6*(2*n-1),"little")
    from itertools import accumulate
    a=list(accumulate(ref,initial=0))
    b=list(accumulate(actual,initial=0))
    def corr(d):
        i=max(0,-d)
        j=max(0,d)
        count=n-abs(d)
        k=6*(n-1+d)
        bias=32768*(a[i+count]-a[i]+b[j+count]-b[j]+32768*count)
        return int.from_bytes(result[k:k+6],"little")-bias
    return max(range(1-n,n), key=lambda d:(corr(d),-abs(d)))


def compare_window(ref,actual,start):
    n=len(ref)
    require(n==len(actual) and 0<n<=24000,"Bad audio window")
    aa=sum(x*x for x in ref)
    bb=sum(y*y for y in actual)
    where=f" at {start/48000:.3f} s"
    if aa<n*11:
        require(bb<n*1024,"Unexpected sound"+where)
        return None
    require(bb>0,"Audio missing"+where)
    norm=math.sqrt(aa*bb)
    similarity=sum(x*y for x,y in zip(ref,actual))/norm
    # Nearly identical samples need no lag search.
    lag=0 if similarity>=.998 else offset(ref,actual)
    require(abs(lag)<=96,f"Audio offset exceeds 2 ms{where} ({lag:+d} samples)")
    i,j=max(0,-lag),max(0,lag)
    if lag:
        similarity=sum(x*y for x,y in zip(ref[i:],actual[j:]))/norm
    require(similarity>.80,"Wrong mix"+where)
    return lag


def decode_audio(path,out):
    sp.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",path,"-map","0:a:0",
            "-ac","1","-ar","48000","-f","s16le","pipe:1"],stdout=out,check=True)


def audio(master,movie,n):
    def read(stream,start):
        stream.seek(2*start)
        data=array("h")
        data.frombytes(stream.read(2*min(n,24000)))
        if sys.byteorder!="little":
            data.byteswap()
        return data
    lags=[]
    silent=0
    with tempfile.TemporaryFile() as a,tempfile.TemporaryFile() as b:
        decode_audio(master,a)
        decode_audio(movie,b)
        require(abs(a.tell()//2-n)<=48 and n-48<=b.tell()//2<=n+2048,"Decoded audio duration mismatch")
        for start in windows(n):
            ref,actual=read(a,start),read(b,start)
            length=min(len(ref),len(actual))
            lag=compare_window(ref[:length],actual[:length],start)
            if lag is None:
                silent+=1
            else:
                lags.append(lag)
    if not lags:
        print("No active audio windows. Check the intended silence.")
    return dict(step_samples=12000,window_samples=min(n,24000),silent=silent,offsets_samples=lags)


def changes(diffs,first,fps):
    ranges=[]
    since=0
    for j,change in enumerate(diffs+[float("inf")]):
        if change>.06:
            if j-since>=fps*.4:
                ranges.append([first+since,first+j])
            since=j+1
    order=sorted(range(len(diffs)),key=diffs.__getitem__,reverse=True)
    return dict(repeat_count=diffs.count(0),still_ranges=ranges,
                largest_changes=[[first+i+1,diffs[i]] for i in order[:6]])


def inspect(path,master,grid):
    fps,first,count,w,h=grid
    meta=json.loads(sp.check_output(["ffprobe","-v","error","-show_streams","-of","json",path]))
    streams=meta["streams"]
    video=streams[0]
    require(len(streams)==(2 if master else 1),"Unexpected stream count")
    require((video["width"],video["height"],video["codec_name"],video["pix_fmt"],video.get("color_space"))==
            (w,h,"h264","yuv420p","bt709"),"Size, codec or color space mismatch")
    require(Fraction(video["avg_frame_rate"])==fps and int(video["nb_frames"])==count,"Frame count mismatch")
    for stream in streams:
        require(abs(float(stream["start_time"]))<.001 and
                abs(float(stream["duration"])-count/fps)<(.03 if stream["codec_type"]=="audio" else .002),
                "Timing mismatch")
    tags=list(atoms(path))
    require(tags.index(b"moov")<tags.index(b"mdat"),"Missing faststart")
    vf="scale=160:90:flags=area,format=yuv444p,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-"
    args=["ffmpeg","-nostdin","-hide_banner","-nostats","-xerror","-i",path,"-map","0:v","-vf",vf]
    if master:
        a=streams[1]
        require((a["codec_name"],a["channels"],a["sample_rate"])==("aac",2,"48000"),"Expected stereo AAC at 48 kHz")
        args+=["-map","0:a","-af","ebur128=peak=true:framelog=verbose"]
    proc=sp.run(args+["-f","null","-"],capture_output=True)
    log=proc.stderr.decode("utf8","replace")
    require(proc.returncode==0,log[-1200:])
    diffs=[float(v) for v in re.findall(rb"lavfi\.signalstats\.YDIF=([^\s]+)",proc.stdout)]
    require(len(diffs)==count,"Incomplete video decode")
    report=changes(diffs[1:],first,fps)
    report.update(decode="ok",frames=count,faststart=True)
    if report["still_ranges"]:
        print("Review decoded stills",report["still_ranges"][:10])
    if master:
        report["lufs_dbtp"]=re.findall(r"(?:I: +|Peak: +)([-.0-9a-z]+)",log[-1400:])
        report["sync"]=audio(master,path,round(count*48000/fps))
    return report
