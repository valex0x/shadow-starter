"""Review labelled positions in world coordinates. All ranges are inclusive."""
from itertools import groupby
import math
import array
import subprocess
import sys
from statistics import mean, pstdev


def spans(samples):
    for _,group in groupby(enumerate(sorted(samples)),lambda pair:pair[1]-pair[0]):
        yield [i for _,i in group]


def review(cfg,rows,first,end):
    profile=cfg['motionProfile']
    fps=cfg['fps']
    unit=cfg.get('motionUnit',cfg['height'])
    warnings=[]
    def warn(code,i,j,name=''):
        if warnings and warnings[-1]['code']==code and warnings[-1]['point']==name and warnings[-1]['end']>=i:
            warnings[-1]['end']=max(j,warnings[-1]['end'])
            return
        warnings.append(dict(code=code,start=i,end=j,point=name))
    series={k:{} for k in ('points','planted','airborne')}
    used=set()
    frames=set()
    for i,ids,pose in rows:
        if not first<=i<end:
            continue
        frames.add(i)
        used.update(ids)
        for group,items in series.items():
            # Browser transports may encode an omitted JS pose field as null.
            points=(pose or {}).get(group)
            if points is None:
                continue
            if not isinstance(points,dict):
                raise ValueError(f"Expected labelled {group} coordinates at frame {i}")
            for name,p in points.items():
                trace=items.setdefault(name,{})
                if (not isinstance(p,list) or len(p) not in (2,3) or
                    any(type(x) not in (int,float) or not math.isfinite(x) for x in p) or
                    (trace and len(next(iter(trace.values())))!=len(p))):
                    raise ValueError(f'Invalid {group}.{name} at frame {i}')
                trace[i]=p
    if len(frames)<end-first:
        warn('partial-sampling',first,end-1)
    if not cfg.get('motionEvents'):
        warn('no-events',first,end-1)
    if not series['points']:
        warn('no-actor-points',first,end-1)
    for event in cfg.get('motionEvents',[]):
        i=event['frame']
        if i not in frames or not event.get('strength',1):
            continue
        if event['id'] not in used:
            warn('unused-event',i,i,event['id'])
        key=event.get('response')
        if not key:
            warn('response-unmeasured',i,i,event['id'])
            continue
        trace=series['points'].get(key,{})
        j=i+max(2,round(fps*.35/event.get('tempo',1)*(1.5 if profile=='calm' else 1)))
        if not all(k in trace for k in range(i,j+1)):
            warn('response-unmeasured',i,min(j,end-1),key)
        elif max(math.dist(trace[i],trace[k]) for k in range(i+1,j+1))<unit*.002:
            warn('missing-reaction',i,j,key)
    for category,items in series.items():
        for name,trace in items.items():
            for indices in spans(trace):
                a,b=indices[0],indices[-1]
                pos=[trace[i] for i in indices]
                if category=='planted':
                    if max(math.dist(p,pos[0]) for p in pos)>.002*unit:
                        warn('foot-slip',a,b,name)
                elif category=='airborne' and len(pos)>=5:
                    # Y points down. Compare against a parabola with the same endpoints and midpoint.
                    n=b-a
                    mid=(n//2)/n
                    h=(pos[0][1]+(pos[-1][1]-pos[0][1])*mid-pos[n//2][1])/(4*mid*(1-mid))
                    err=max(math.dist(p,[x+(y-x)*k/n-(4*h*k/n*(1-k/n) if j==1 else 0)
                             for j,(x,y) in enumerate(zip(pos[0],pos[-1]))]) for k,p in enumerate(pos))
                    if h<=0 or err>unit*.004:
                        warn('flight-path',a,b,name)
                elif category=='points' and profile=='chef-v3':
                    speeds=[math.dist(p,q)/unit*fps for p,q in zip(pos,pos[1:])]
                    for frozen in spans(i for i,v in enumerate(speeds) if v<.003):
                        if len(frozen)>=fps*.4:
                            warn('freeze',a+frozen[0],a+frozen[-1]+1,name)
                    n=max(5,round(fps*.55))
                    for i in range(0,len(speeds)-n+1,max(1,n//2)):
                        v=speeds[i:i+n]
                        avg=mean(v)
                        if .003<=avg<.04:
                            warn('slow',a+i,a+i+n,name)
                        elif avg>=.04 and pstdev(v)<.055*avg:
                            warn('uniform-speed',a+i,a+i+n,name)
                    # Three near-identical cycles, independent of translation of the camera.
                    for period in range(max(3,round(.22*fps)),min(round(fps*1.5),len(pos)//3)+1):
                        match=[k for k in range(len(pos)-period) if math.dist(pos[k],pos[k+period])<unit*.0015]
                        repeat=next((s for s in spans(match) if len(s)>=2*period and
                              max(math.dist(pos[s[0]],pos[j]) for j in s[:period])>.015*unit),None)
                        if repeat:
                            warn('repeat',a+repeat[0],a+repeat[-1]+period,name)
                            break
    return dict(profile=profile,sampled=len(frames),used=sorted(used),
                measured={k:sorted(v) for k,v in series.items()},warnings=warnings)

 
def check_motion(info,rows,grid):
    fps,start,count,_,height=grid
    reports=[]
    for cut in (info or {}).get("cuts",[]):
        lo,hi=max(cut["start"],start),min(cut["end"],start+count)
        if hi<=lo:
            continue
        misses=[(row[0],row[2]["metrics"]["maxMiss"]) for row in rows if row and lo<=row[0]<hi
                and row[2].get("metrics",{}).get("maxMiss",0)>.001]
        if misses:
            i,miss=max(misses,key=lambda pair:pair[1])
            print("Review unreachable limb at frame",i,"gap",round(miss,3))
            reports.append(dict(start=lo,end=hi-1,warnings=[dict(code="unreachable",start=i,end=i,miss=miss)]))
        if cut["profile"]=="off":
            continue
        events=[dict(e,frame=e["frame"]+cut["start"]) for e in cut["events"]]
        config=dict(fps=fps,height=height,motionUnit=cut["unit"],
                    motionProfile=cut["profile"],motionEvents=events)
        report=review(config,(row for row in rows if row),lo,hi)
        report.update(start=lo,end=hi-1)
        reports.append(report)
        for warning in report["warnings"][:6]:
            print("Review",warning["code"],warning["point"],warning["start"],"to",warning["end"])
    return reports


def decoded_audio(path):
    data=subprocess.check_output(["ffmpeg","-v","error","-xerror","-nostdin","-i",str(path),
        "-map","0:a:0","-ac","1","-ar","8000","-f","s16le","pipe:1"])
    samples=array.array("h")
    samples.frombytes(data)
    if sys.byteorder!="little":
        samples.byteswap()
    return samples


def compare_audio(master,movie):
    """Compare decoded mono waveforms every 250 ms. Flag uncertain windows for listening."""
    ref,actual=decoded_audio(master),decoded_audio(movie)
    if abs(len(ref)-len(actual))>216:
        raise ValueError("Decoded sound length differs by more than 27 ms")
    report={"step_ms":250,"matched":0,"quiet":0,"review_ms":[]}
    for start in range(0,min(len(ref),len(actual)),2000):
        end=min(start+2000,len(ref),len(actual))
        a=ref[start:end]
        b=actual[start:end]
        aa=sum(x*x for x in a)
        bb=sum(x*x for x in b)
        if max(aa,bb)<len(a)*32**2:
            report["quiet"]+=1
            continue
        similarity=sum(x*y for x,y in zip(a,b))/math.sqrt(max(1,aa*bb))
        if similarity<.80:
            report["review_ms"].append(start//8)
        else:
            report["matched"]+=1
    if report["review_ms"]:
        print("Listen for possible sync or mix changes at ms",report["review_ms"][:10])
    elif not report["matched"]:
        print("No active audio windows. Check the mix.")
    else:
        print("Matched decoded audio windows:",report["matched"])
    return report
