"""Alternate local Playwright transport for Windows without an asyncio loop."""
from contextlib import contextmanager
import json
from pathlib import Path
import subprocess as sp
import sys


def needs_bridge():
    if sys.platform!="win32":
        return False
    try:
        return sp.run([sys.executable,"-I","-B","-c","import asyncio; asyncio.new_event_loop().close()"],
                      timeout=2,stdout=sp.DEVNULL,stderr=sp.DEVNULL).returncode!=0
    except sp.TimeoutExpired:
        return True


class Page:
    def __init__(self,proc):
        self.proc=proc

    def call(self,op,**params):
        self.proc.stdin.write(json.dumps(dict(op=op,**params)).encode("ascii")+b"\n")
        self.proc.stdin.flush()
        line=self.proc.stdout.readline()
        if not line:
            raise ValueError("Offline browser closed unexpectedly")
        r=json.loads(line)
        if "error" in r:
            raise ValueError(r["error"])
        return r.get("result")

    def goto(self,url):
        self.call("open",url=url)

    def evaluate(self,expression,*args):
        return self.call("evaluate",expression=expression,args=args)


@contextmanager
def connect(root,requested):
    import playwright
    driver=Path(playwright.__file__).resolve().parent/"driver"
    with sp.Popen([driver/"node.exe",root/"offline.cjs",driver/"package",root],
                  stdin=sp.PIPE,stdout=sp.PIPE) as proc:
        page=Page(proc)
        try:
            print("Offline Playwright:",page.call("start",requested=requested))
            yield page
        finally:
            proc.stdin.close()
            try:
                proc.wait(timeout=8)
            except sp.TimeoutExpired:
                proc.kill()
