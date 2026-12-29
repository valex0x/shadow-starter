"""Offline review and frame-based assembly of local video. No third-party services."""
import base64
import html
import json
import math
import subprocess as sp
from fractions import Fraction
from pathlib import Path
from tempfile import TemporaryDirectory
import quality
import versions

def need(ok,message):
    if not ok:
        raise ValueError(message)


def number(value):
    return type(value) in (float,int) and math.isfinite(value)

def ff(*args):
    p=sp.run(['ffmpeg','-nostdin','-v','error','-xerror','-n',*args],capture_output=True)
    need(p.returncode==0,p.stderr.decode('utf-8','replace')[-1300:] or 'FFmpeg failed')
    return p.stdout

def source(path):
    return ['-protocol_whitelist','file,pipe','-threads','2','-i',str(path)]

def probe(path):
    path=Path(path).resolve(strict=True)
    need(path.is_file(),f'Expected an input file {path}')
    out=sp.check_output(['ffprobe','-v','error','-protocol_whitelist','file,pipe','-of','json',
        '-show_format','-show_streams',path])
    data=json.loads(out)
    video=next((v for v in data['streams'] if v['codec_type']=='video' and not v.get('disposition',{}).get('attached_pic')),None)
    audio=next((v for v in data['streams'] if v['codec_type']=='audio'),None)
    need(video or audio,f'No readable streams in {path.name}')
    def duration(stream):
        if not stream:return 0.
        seconds=float(stream.get('duration') or data['format'].get('duration') or 0)
        need(math.isfinite(seconds) and seconds>0,f'Missing duration in {path.name}')
        return seconds
    result=dict(file=str(path),seconds=duration(video or audio),audio=bool(audio),audio_seconds=duration(audio))
    if video:
        w,h=video['width'],video['height']
        if any(int(k.get('rotation',0))%180 for k in video.get('side_data_list',[])):w,h=h,w
        rate=video.get('avg_frame_rate','0/0')
        if rate=='0/0':rate=video.get('r_frame_rate','0/1')
        result.update(width=w,height=h,fps=float(Fraction(rate)),stream=video['index'])
    return result

def measure(row):
    # Low-res luminance samples are a screen for risk, not a creative grade.
    m=row['media']
    dur=row['span']
    raw=ff('-ss',str(row['in']),*source(m['file']),'-t',str(dur),'-map','0:'+str(m['stream']),
           '-vf','scale=80:44:flags=area,format=gray,fps='+str(min(m['fps'],max(.01,min(240/dur,max(8,5/dur))))),
           '-frames:v','240','-f','rawvideo','pipe:1')
    samples=[raw[p:p+3520] for p in range(0,len(raw),3520)]
    # Recheck every decoded frame for short, apparently frozen shots.
    if len(set(samples))<=1 and dur<=15:
        raw=ff('-ss',str(row['in']),*source(m['file']),'-t',str(dur),'-map','0:'+str(m['stream']),
               '-vf','scale=80:44:flags=area,format=gray','-fps_mode','passthrough','-frames:v','1800','-f','rawvideo','pipe:1')
        samples=[raw[p:p+3520] for p in range(0,len(raw),3520)]
    need(samples,f'Cannot decode {row["id"]}')
    peak=max((sum(abs(a-b) for a,b in zip(x,y))/3520 for x,y in zip(samples,samples[1:])),default=0)
    row.update(samples=len(samples),peak=round(peak,4),still=len(set(samples))<2)

def plan(job,cfg,root):
    grid=job['grid']
    fps=grid['fps']
    infos={}
    shots=job['shots']
    entries=cfg["shots"]
    need(set(cfg)<={'shots','cues','fps','frames','width','height'},'Unknown timeline fields')
    cursor=0
    for i,item in enumerate(entries):
        need(isinstance(item,dict) and set(item)<={'id','source','in','speed','start','end','motion','action'},f'Check fields of shot {i+1}')
        sid=item.get('id')
        need(isinstance(sid,str) and sid.strip() and all(r['id']!=sid for r in shots),f'Missing or duplicate id {sid}')
        need(isinstance(item.get('source'),str),f'{sid}: missing source')
        path=(root/item['source']).resolve(strict=True)
        if path not in infos:infos[path]=probe(path)
        m=infos[path]
        need(m.get('fps',0)>0,f'{sid}: expected a video')
        offset=item.get('in',0)
        speed=item.get('speed',1)
        need(number(offset) and 0<=offset<m['seconds'] and number(speed) and .25<=speed<=4,
            f'{sid}: invalid source in-point or speed')
        start=item.get('start')
        end=item.get('end')
        need(type(start)==int and type(end)==int and start==cursor and end>start,
            f'{sid}: gap, overlap or empty interval. Expected start {cursor}, got {start}–{end}')
        span=(end-start)/fps*speed
        need(offset+span<=m['seconds']+.5*speed/fps+1e-6,
            f'{sid}: needs {offset+span:.4f} s, source has {m["seconds"]:.4f} s')
        motion=item.get('motion','auto')
        need(motion in ('auto','required','hold'),f'{sid}: use auto, required or hold for motion')
        action=item.get('action','')
        need(isinstance(action,str),f'{sid}: expected an action string')
        row=dict(id=sid,action=action,media=m,start=start,end=end,speed=speed,span=span,motion=motion)
        row['in']=offset
        shots.append(row)
        cursor=end
    need(grid['frames'] is None or grid['frames']==cursor,
         f'Timeline ends at {cursor}, expected {grid["frames"]} frames.')
    grid['frames']=cursor
    cues=cfg.get('cues',[])
    need(isinstance(cues,list),'Use an array of cues')
    index={r['id']:r for r in shots}
    for cue in cues:
        need(isinstance(cue,dict) and set(cue)<={'shot','frame','offset','tolerance'} and isinstance(cue.get('shot'),str) and cue['shot'] in index,
             f'No matching shot for cue {cue}')
        row=index[cue['shot']]
        frame,off,tol=cue.get('frame'),cue.get('offset',0),cue.get('tolerance',0)
        need(all(type(v)==int and v>=0 for v in (frame,off,tol)) and frame<cursor and off<row['end']-row['start'],f'Cue out of range {cue}')
        delta=row['start']+off-frame
        need(abs(delta)<=tol,f'{row["id"]}: event offset {delta:+d} frames exceeds tolerance {tol}.')
        job['cues'].append(dict(cue,delta=delta))
    letterbox=[]
    for n,r in enumerate(shots):
        measure(r)
        sid=r['id']
        need(not r["still"] or r["motion"]!="required",f"{sid} requires visible movement")
        if r['still'] and r['motion']!='hold':
            job['notes'].append(f'{sid} · sampled frames repeat. Check motion or mark a deliberate hold.')
        if n and all(r[k]==shots[n-1][k] for k in ('media','in','span')) and r['motion']!='hold':
            job['notes'].append(f'{sid} · previous shot repeated in full.')
        if r['media']['width']*grid['height']!=r['media']['height']*grid['width'] and job['route']=='montage':
            letterbox.append(sid)
    if letterbox:
        which='all shots' if len(letterbox)==len(shots) else ', '.join(letterbox)
        job['notes'].append('Fit with padding · '+which)

def strip(r):
    m=r['media']
    # Three extracts in one bounded decode, backstop for one- or two-frame shots.
    duration=r['span']
    raw=ff('-ss',str(r['in']),*source(m['file']),'-map','0:'+str(m['stream']),
           '-vf',f'trim=duration={duration},setpts=PTS-STARTPTS,fps={3/duration}:round=near,scale=360:-2:flags=area,tile=3x1',
           '-frames:v','1','-q:v','3','-f','image2pipe','-c:v','mjpeg','pipe:1')
    if not raw:
        raw=ff('-ss',str(r['in']),*source(m['file']),'-map','0:'+str(m['stream']),
               '-vf','scale=360:-2:flags=area','-frames:v','1','-q:v','3','-f','image2pipe','-c:v','mjpeg','pipe:1')
    need(raw,'No frames for '+r['id'])
    return base64.b64encode(raw).decode('ascii')

def board(job,out):
    esc=html.escape
    g=job['grid']
    fps=g['fps']
    shots=job['shots']
    cells=[]
    for i,r in enumerate(shots):
        m=r['media']
        tags=[]
        if r['motion']=='hold':tags.append('Intentional hold')
        elif r['still']:tags.append('Review motion')
        else:tags.append('Movement detected')
        for cue in job['cues']:
            if cue['shot']==r['id']:tags.append(f"Cue {cue['frame']} · Δ {cue['delta']:+d} frames.")
        interval=f"{r['start']/fps:.3f} — {r['end']/fps:.3f} s"
        cells.append(f"""<article data-flag="{int(any(s.startswith(r['id']+' ·') for s in job['notes']))}">
        <div class="row"><strong><b>{i+1:02}</b> {esc(r['id'])}</strong><small>{interval}</small></div>
        <p>{esc(r['action'] or Path(m['file']).name)}</p>
        <img src="data:image/jpeg;base64,{strip(r)}" alt="Source frames for shot {i+1}">
        <footer>{esc(Path(m['file']).name)} · {m['width']} × {m['height']} · {r['speed']:.2f}× · {'audio' if m['audio'] else 'silent'}</footer>
        <div class="tags">{' · '.join(tags)}</div></article>""")
    notes=''.join('<li>'+esc(s)+'</li>' for s in job['notes'])
    overview=f"{len(shots)} shots &nbsp; / &nbsp; {g['frames']/fps:g} s &nbsp; / &nbsp; {g['width']} × {g['height']} &nbsp; / &nbsp; {fps} fps"
    doc="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Starter · Edit board</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f2ee;color:#161e25;font:16px/1.4 system-ui,sans-serif}
main{max-width:1350px;margin:auto;padding:4vw}h1{font-size:clamp(30px,4vw,58px);letter-spacing:-.055em;line-height:1.04;margin:.4em 0}p{margin:9px 0 15px}
nav,.row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}nav{margin:24px 0;border-top:1px solid #c7cbc4;padding-top:20px;font-weight:600}
section{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(460px,100%),1fr))}
article{background:white;border-radius:15px;border:1px solid #dfe3dd;padding:18px;overflow-wrap:anywhere}
small,footer{color:#515d6b;font-size:13px}small{font-variant-numeric:tabular-nums}footer{margin-top:10px}
b{color:#cf4a29;margin-right:5px}img{display:block;width:100%;border-radius:6px}
.tags{font-size:13px;font-weight:600;color:#116354;margin-top:6px}
ul{background:#fff0d7;border-radius:10px;padding:14px 32px}ul:empty{display:none}
[data-flag="1"]{border-color:#d27147}body:has(input:checked) [data-flag="0"]{display:none}
label{cursor:pointer;font-size:14px}header{color:#be4629;font-size:13px;font-weight:700;letter-spacing:.10em}
</style><main><header>STARTER &nbsp; / &nbsp; EDIT BOARD</header>"""
    filter_control='<label><input type="checkbox"> Warnings only</label>' if any('data-flag="1"' in c for c in cells) else ''
    doc+=f"""<h1>{esc(job['title'])}</h1><p>{esc(job['prompt'])}</p><nav>{overview}
    {filter_control}</nav><ul>{notes}</ul>
    <section>{''.join(cells)}</section>
    <p><small>Source frames before editing. Cues checked against the timeline. Watch the actual cut to judge the movement.</small></p></main></html>"""
    with out.open('x',encoding='utf8') as handle:handle.write(doc)

def make_audio(job,work,paths):
    if job['audio']=='silent':return None
    out=work/'mix.wav'
    g=job['grid']
    total=round(g['frames']*48000/g['fps'])
    if job['audio']=='mix':
        ff(*source(job['mix']['file']),'-map','0:a:0','-af',f'aresample=48000,apad=whole_len={total},atrim=end_sample={total}',
           '-ac','2','-c:a','pcm_s16le',out)
        return out
    args=[];ops=[]
    for i,r in enumerate(job['shots']):
        m=r['media']
        n=round(r['end']*48000/g['fps'])-round(r['start']*48000/g['fps'])
        if m['audio']:
            args+=['-ss',str(r['in']),'-t',str(r['span']),*source(paths[i])]
            rate=r['speed']
            stages=[]
            while rate>2:stages.append('atempo=2');rate/=2
            while rate<.5:stages.append('atempo=0.5');rate*=2
            if rate!=1:stages.append(f'atempo={rate}')
            pre=f'[{i}:a:0]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,'+''.join(s+',' for s in stages)
        else:
            args+=['-f','lavfi','-t',str(n/48000),'-i','anullsrc=r=48000:cl=stereo']
            pre=f'[{i}:a:0]aformat=sample_fmts=fltp:channel_layouts=stereo,'
        ops.append(pre+f'apad=whole_len={n},atrim=end_sample={n},asetpts=N/SR/TB[a{i}]')
    ops.append(''.join(f'[a{i}]' for i in range(len(paths)))+f'concat=n={len(paths)}:v=0:a=1[mix]')
    ff(*args,'-filter_complex',';'.join(ops),'-map','[mix]','-c:a','pcm_s16le',out)
    return out

def export(job,work,draft):
    """Hard-cut local edit. The full creative renderer is separate from source preview."""
    g=job['grid'];fps=g['fps']
    w,h=[g[k]//(2 if draft else 1) for k in ('width','height')]
    paths=[Path(r['media']['file']) for r in job['shots']]
    files=set(paths)
    if job.get('mix'):files.add(Path(job['mix']['file']))
    provenance={str(p):versions.digest(p) for p in sorted(files)}
    args=[];ops=[]
    for i,r in enumerate(job['shots']):
        count=r['end']-r['start']
        args+=['-ss',str(r['in']),'-t',str(r['span']),*source(paths[i])]
        ops.append(f"[{i}:{r['media']['stream']}]settb=AVTB,setpts=(PTS-STARTPTS)/{r['speed']},fps={fps},"
              f"scale={w}:{h}:force_original_aspect_ratio=decrease:force_divisible_by=2:out_color_matrix=bt709,"
              f"setsar=1,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,format=yuv420p,"
              f"tpad=stop_mode=clone:stop_duration=1,trim=end_frame={count},setpts=N/({fps}*TB)[v{i}]")
    ops.append(''.join(f'[v{i}]' for i in range(len(paths)))+f'concat=n={len(paths)}:v=1:a=0,setpts=N/({fps}*TB)[out]')
    wav=make_audio(job,work,paths)
    track=['-i',wav,'-map','[out]','-map',f'{len(paths)}:a:0','-c:a','aac','-b:a','224k'] if wav else ['-map','[out]','-an']
    video=work/('draft.mp4' if draft else 'montage.mp4')
    ff(*args,'-filter_complex_threads','3','-filter_complex',';'.join(ops),*track,'-r',str(fps),
       '-c:v','libx264','-crf','18' if draft else '15','-preset','veryfast' if draft else 'fast',
       '-threads','6','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
       '-color_range','tv','-movflags','+faststart',video)
    report=quality.inspect(video,wav,(fps,0,g['frames'],w,h))
    need(all(versions.digest(p)==provenance[str(p)] for p in files),"An input changed during assembly")
    report.update(inputs=[dict(name=p.name,sha256=provenance[str(p)]) for p in sorted(files)],
                  sha256=versions.digest(video),cues=job["cues"],notes=job["notes"])
    return video,report

def run(opt):
    cfg=json.loads(opt.sheet.read_text("utf8"))
    need(isinstance(cfg,dict) and isinstance(cfg.get("shots"),list) and cfg["shots"],"Expected a nonempty shots array")
    grid=dict(width=cfg.get("width",1920),height=cfg.get("height",1080),fps=cfg.get("fps",30),frames=cfg.get("frames"))
    need(all(type(grid[k])==int and 4<=grid[k]<=16384 and grid[k]%4==0 for k in ("width","height")),
         "Use dimensions divisible by four")
    need(type(grid["fps"])==int and 1<=grid["fps"]<=120,"Invalid frame rate")
    need(grid["frames"] is None or type(grid["frames"])==int and grid["frames"]>0,"Invalid frame count")
    job=dict(title=opt.sheet.stem,prompt="",route="montage",grid=grid,notes=[],shots=[],cues=[],
             audio="silent" if opt.silent else "mix" if opt.mix else "source")
    if opt.mix:
        job["mix"]=probe(opt.mix)
        need(job["mix"]["audio"],"No mix audio")
    plan(job,cfg,opt.sheet.resolve().parent)
    print(len(job["shots"]),"shots •",grid["frames"],"frames •",len(job["cues"]),"verified cues")
    for note in job["notes"]:
        print(note)
    if opt.board:
        need(opt.board.suffix.lower()==".html","Use an HTML board")
        versions.unused(opt.board)
        board(job,opt.board)
    if opt.out:
        need(opt.out.suffix.lower()==".mp4","Use an MP4 filename")
        report=opt.out.with_suffix(".report.json")
        versions.unused(opt.out)
        versions.unused(report)
        with TemporaryDirectory(dir=opt.out.parent) as work:
            movie,info=export(job,Path(work),opt.draft)
            versions.publish(movie,opt.out)
            with report.open("x",encoding="utf8") as handle:
                json.dump(info,handle,allow_nan=False,indent=2)
