"""Opt-in local JPEG reuse for declarative edits in a generated project."""
import base64
import hashlib
import json
from pathlib import Path
import tempfile
import zipfile

DRAW = """async n => {
  await window.drawFrame(n);
  return [document.querySelector('#screen').toDataURL('image/jpeg',.98).split(',')[1],
          window.frameSample?.() ?? null];
}"""


def draw(page,frame):
    jpeg,sample=page.evaluate(DRAW,frame)
    return base64.b64decode(jpeg,validate=True),sample


def fingerprint(root,grid,browser):
    # Hash all potential source inputs. Only strict JSON in edits.js may vary.
    edit=(root/'edits.js').read_text('utf8').strip()
    if not edit.startswith('window.FRAME_EDITS = ') or not edit.endswith(';'):
        raise ValueError('Use the original edits.js assignment')
    values=json.loads(edit[len('window.FRAME_EDITS = '):-1])
    signature=hashlib.sha256(json.dumps([grid,browser]).encode())
    def update(path):
        rel=path.relative_to(root)
        if path.is_symlink():
            raise ValueError('Cache does not support symbolic links')
        if path.is_dir():
            if path.name not in ('.git','__pycache__','.venv') and not path.name.startswith('.export-'):
                for child in sorted(path.iterdir()):
                    update(child)
        elif rel.as_posix() not in ('edits.js','.frame-cache.zip') and not (
                len(rel.parts)==1 and (path.suffix.lower() in ('.mp4','.md','.pyc') or path.name.endswith('.report.json'))):
            signature.update(rel.as_posix().encode('utf8')+b'\0')
            h=hashlib.sha256()
            with path.open('rb') as f:
                for chunk in iter(lambda:f.read(1024*1024),b''):
                    h.update(chunk)
            signature.update(h.digest())
    for item in sorted(root.iterdir()):
        update(item)
    return signature.hexdigest(),values


def values_at(edits,n):
    return next((e['values'] for e in edits if e['start']<=n<e['end']),{})


def read_cached(z,meta,i):
    data=z.read(f'{i}.jpg')
    if hashlib.sha256(data).hexdigest()!=meta['hashes'][i]:
        raise ValueError('Damaged frame')
    return data,meta['samples'][i]


def plan(path,page,key,values,count):
    if not path.is_file():
        return None
    try:
        with zipfile.ZipFile(path) as z:
            meta=json.loads(z.read('manifest.json'))
            if meta['key']!=key:
                return None
            # Compare serialized data so 1, true and distinct insertion orders stay distinct.
            same=[json.dumps(values_at(values,i))==json.dumps(values_at(meta['edits'],i)) for i in range(count)]
            probes=set()
            for i,keep in enumerate(same):
                if not keep:
                    continue
                read_cached(z,meta,i)
                if i==0 or not same[i-1]:
                    first=i
                if i==count-1 or not same[i+1]:
                    probes.update((first,(first+i)//2,i))
            for i in sorted(probes,reverse=True):
                if draw(page,i)!=read_cached(z,meta,i):
                    return None
            return meta,same
    except (KeyError,IndexError,TypeError,ValueError,OSError,zipfile.BadZipFile):
        return None


def sequence(page,root,grid,info,cache,stats):
    _,start,count,_,_=grid
    if not cache:
        for i in range(start,start+count):
            yield draw(page,i)
        return
    if not info or not (root/'edits.js').is_file():
        raise ValueError('--cache requires a generated V2 project')
    path=root/'.frame-cache.zip'
    if path.is_symlink():
        raise ValueError('Use a local cache file')
    browser=page.evaluate("navigator.userAgent")
    key,values=fingerprint(root,grid,browser)
    if values!=info['edits']:
        raise ValueError('Edit ranges changed while loading')
    previous=plan(path,page,key,values,count)
    prior=zipfile.ZipFile(path) if previous else None
    stats['reused']=0
    saved=dict(key=key,edits=values,hashes=[],samples=[])
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        new=Path(tmp)/'frames.zip'
        try:
            with zipfile.ZipFile(new,'w') as z:
                for i in range(count):
                    if previous and previous[1][i]:
                        jpg,row=read_cached(prior,previous[0],i)
                        stats['reused']+=1
                    else:
                        jpg,row=draw(page,i)
                    z.writestr(f'{i}.jpg',jpg)
                    saved['hashes'].append(hashlib.sha256(jpg).hexdigest())
                    saved['samples'].append(row)
                    yield jpg,row
                z.writestr('manifest.json',json.dumps(saved,allow_nan=False))
        finally:
            if prior:
                prior.close()
        with zipfile.ZipFile(new) as z:
            for i in (count-1,count//2,0):
                if draw(page,i)!=read_cached(z,saved,i):
                    raise ValueError('Frames depend on playback order. Fix the scene before caching.')
        new.replace(path)
    print(f"Cache reused {stats['reused']} of {count} frames")
