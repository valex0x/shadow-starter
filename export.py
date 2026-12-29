"""Save numbered frames or a verified movie from a trusted local scene.html."""
import argparse
import base64
from fractions import Fraction
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit
import wave
from contextlib import contextmanager
import offline
import frame_cache
import review
import quality
import versions

ROOT = Path(__file__).resolve().parent
ORIGIN = "https://scene.invalid"


def serve(route):
    """Intercept requests in memory. Never start a server or proxy external URLs."""
    url = urlsplit(route.request.url)
    parts = unquote(url.path).split("/")[1:]
    if (url.scheme != "https" or url.netloc != "scene.invalid" or
            any(not p or p.startswith(".") or any(c in p for c in "\\:\0") for p in parts)):
        return route.abort()
    path = ROOT.joinpath(*parts).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        return route.fulfill(status=404, body="Missing scene file")
    route.fulfill(path=path)


def open_browser(pw, requested):
    from playwright.sync_api import Error
    for name in ([requested] if requested else ["chromium", "msedge", "chrome"]):
        try:
            browser = pw.chromium.launch(channel=None if name == "chromium" else name)
            print(f"Browser: {name}")
            return browser
        except Error as exc:
            reason = str(exc).splitlines()[0]
    raise SystemExit(f"{reason}\nInstall Chromium with python -m playwright install chromium.")


@contextmanager
def local_page(requested):
    if offline.needs_bridge():
        with offline.connect(ROOT,requested) as page:
            yield page
        return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=open_browser(pw, requested)
        page=browser.new_page(offline=True,service_workers="block")
        page.context.route("**/*",serve)
        yield page


def scene(page, test):
    page.goto(ORIGIN + "/scene.html?export=1")
    spec = page.evaluate("""async () => {
        await Promise.all([window.ready, document.fonts.ready]);
        const c = document.querySelector('#screen');
        if (!c || typeof window.drawFrame !== 'function')
            throw Error('scene.html needs canvas#screen and window.drawFrame(n)');
        const {fps, frames, testFirst, testFrames} = window.filmSpec ??
            {fps:30, frames:300, testFirst:135, testFrames:90};
        return [fps, frames, testFirst, testFrames, c.width, c.height];
    }""")
    if any(type(v) is not int for v in spec):
        raise SystemExit("Use integers for fps, frames, testFirst and testFrames in window.filmSpec.")
    fps, total, start, count, width, height = spec
    if min(fps, total, count, width, height) <= 0 or start < 0 or start + count > total:
        raise SystemExit("Check the frame range and dimensions in scene.html.")
    if width % 2 or height % 2:
        raise SystemExit("Canvas width and height must both be even.")
    if not test:
        start, count = 0, total
    return fps, start, count, width, height


def soundtrack(page, folder, fps, count):
    if not page.evaluate("typeof window.mixPCM === 'function'"):
        audio = ROOT / "mix.wav"
        with wave.open(str(audio), "rb") as mix:
            if abs(mix.getnframes() / mix.getframerate() - count / fps) > .001:
                raise SystemExit(f"Expected a {count/fps:.3f} second PCM mix.wav.")
        return audio
    audio = folder / "score.wav"
    samples = (count * 48000 * 2 + fps) // (2 * fps)
    with wave.open(str(audio), "wb") as mix:
        mix.setparams((2, 2, 48000, 0, "NONE", "not compressed"))
        for i in range(0, samples, 96000):
            block = min(96000, samples - i)
            data = page.evaluate("p=>window.mixPCM(...p)", [i, block])
            pcm = base64.b64decode(data, validate=True)
            if len(pcm) != 4 * block:
                raise SystemExit("Expected stereo 16-bit PCM from the scene.")
            mix.writeframesraw(pcm)
    return audio


def render(page, movie, test, cache=False, clip=None, draft=False):
    grid = scene(page, test)
    fps, start, count, width, height = grid
    total=count
    if clip:
        start,end=clip
        if not 0<=start<end<=total:
            raise ValueError("Use 0 <= first < end <= total frames")
        count=end-start
        grid=(fps,start,count,width,height)
    if draft:
        width,height=2*(width//4),2*(height//4)
    acting = page.evaluate("window.reviewSpec || null")
    result = dict(fps=fps, first=start, frames=count, width=width, height=height)
    samples = []
    print(f"Frames {start} to {start+count-1} | {width} x {height} | {fps} fps", flush=True)
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-f", "image2pipe", "-framerate", str(fps),
           "-c:v", "mjpeg", "-i", "pipe:0"]
    if not test:
        master = soundtrack(page,movie.parent,fps,total)
        if clip:
            trim=movie.parent/"clip.wav"
            at=round(start*48000/fps)
            length=round(count*48000/fps)
            subprocess.run(["ffmpeg","-nostdin","-v","error","-n","-i",master,"-af",
                            f"aresample=48000,atrim=start_sample={at}:end_sample={at+length},asetpts=N/SR/TB",
                            "-ac","2","-c:a","pcm_s16le",trim],check=True)
            master=trim
        cmd += ["-f", "wav", "-i", str(master), "-map", "0:v:0", "-map", "1:a:0",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"]
    cmd += ["-vf",f"scale={width}:{height}:out_color_matrix=bt709:out_range=tv,format=yuv420p",
            "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-color_range","tv",
            "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", str(movie)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        with proc.stdin as pipe:
            frames=frame_cache.sequence(page,ROOT,grid,acting,cache,result)
            for frame,(jpg,sample) in enumerate(frames,start):
                samples.append(sample)
                pipe.write(jpg)
                if (frame - start + 1) % 30 == 0:
                    print(f"{frame-start+1} / {count}", flush=True)
        if proc.wait():
            raise SystemExit("FFmpeg failed to encode the movie.")
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-count_frames",
                      "-show_streams", "-of", "json", str(movie)]))
    video = next(s for s in info["streams"] if s["codec_type"] == "video")
    audio = [s for s in info["streams"] if s["codec_type"] == "audio"]
    if (video["codec_name"] != "h264" or int(video["nb_read_frames"]) != count or
            (video["width"], video["height"]) != (width, height) or
            Fraction(video["avg_frame_rate"]) != fps or abs(float(video["duration"]) - count/fps) > .001):
        raise SystemExit("Video verification failed. Check the Canvas and frame range.")
    if test and audio:
        raise SystemExit("Expected a silent test.")
    if not test and not any(a["codec_name"] == "aac" and a["channels"] == 2 and
                            a["sample_rate"] == "48000" and abs(float(a["duration"]) - count/fps) < .03
                            for a in audio):
        raise SystemExit("Expected stereo AAC at 48 kHz matching the film duration.")
    result["motion"]=review.check_motion(acting,samples,grid)
    if not test:
        result["audio"]=review.compare_audio(master,movie)
    result["media"]=quality.inspect(movie,None if test else master,(fps,start,count,width,height))
    print(f"Verified {count} frames | {count/fps:.3f} seconds")
    return result


def save_sheet(page, selection, out):
    """A positive stride starts at zero. A comma list uses exact frame numbers."""
    _, _, count, _, _ = scene(page, False)
    try:
        numbers = [int(item.strip()) for item in selection.split(",")]
    except ValueError:
        raise SystemExit("Use --sheet 12 for every 12th frame or --sheet 0,48,96 for exact frames.")
    if len(numbers) == 1:
        if numbers[0] <= 0:
            raise SystemExit("Use a positive step, e.g. --sheet 12.")
        numbers = range(0, count, numbers[0])
    if len(numbers) > 120:
        raise SystemExit("Choose up to 120 frames per picture. Increase the step or split the list.")
    if any(n < 0 or n >= count for n in numbers):
        raise SystemExit(f"Choose frame numbers from 0 to {count-1}.")
    data = page.evaluate("""async frames => {
        const source = document.querySelector('#screen');
        const sheet = document.createElement('canvas');
        const hScale = Math.min(1, 480 / source.width, 480 / source.height);
        const w = Math.max(1, Math.round(source.width*hScale));
        const h = Math.max(1, Math.round(source.height*hScale));
        const cols = Math.min(4, frames.length), label = 38;
        sheet.width = cols * w;
        sheet.height = Math.ceil(frames.length/cols) * (h + label);
        const ctx = sheet.getContext('2d');
        ctx.fillStyle = '#0d1925';
        ctx.fillRect(0, 0, sheet.width, sheet.height);
        ctx.fillStyle = '#b8fae0';
        ctx.font = 'bold 20px monospace';
        ctx.imageSmoothingQuality = 'high';
        for (const [i, f] of frames.entries()) {
            await window.drawFrame(f);
            const x = (i % cols) * w, y = Math.floor(i / cols) * (h + label);
            ctx.drawImage(source, x, y, w, h);
            ctx.fillText('Frame ' + f, x+12, y+h+26);
        }
        return sheet.toDataURL('image/png').split(',')[1];
    }""", list(numbers))
    png = base64.b64decode(data, validate=True)
    if not png.startswith(b"\x89PNG\r\n\x1a\n"):
        raise SystemExit("The browser could not make the picture. Choose fewer frames.")
    with out.open("xb") as dest:
        dest.write(png)
    print("Frames:", ", ".join(map(str, numbers)))
    print(f"Saved {out}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Check the MP4 tools only.")
    mode.add_argument("--draft",action="store_true",help="Half-size movie with full timing and sound.")
    mode.add_argument("--clip",nargs=2,type=int,metavar=("FIRST","END"),help="Frame interval with sound. END is exclusive.")
    parser.add_argument("--archive",action="store_true",help="Save private verified project sources beside a full cut.")
    mode.add_argument("--test", action="store_true", help="Render the silent test range.")
    mode.add_argument("--sheet", metavar="STEP_OR_LIST",
                      help="Numbered PNG without FFmpeg. Try 12 or 68,69,71,74.")
    parser.add_argument("--out", type=Path, help="New output path. Default frames.png, test.mp4 or final.mp4.")
    parser.add_argument("--browser", choices=["chromium", "msedge", "chrome"])
    parser.add_argument("--cache",action="store_true",help="Reuse unchanged ranges in a generated film.")
    parser.add_argument("--report",type=Path,help="Save timing and motion checks to a fresh JSON file.")
    opt = parser.parse_args()
    if (opt.cache or opt.archive) and (opt.clip or opt.draft or opt.test or opt.sheet or opt.check):
        parser.error("Use --archive and --cache only for a full movie.")
    if ((opt.sheet or opt.check) and (opt.cache or opt.report)) or (opt.cache and opt.test):
        parser.error("Use --cache for a full export and --report for a movie or silent test.")
    if opt.report and (opt.report.suffix.lower()!=".json" or opt.report.exists() or opt.report.is_symlink()):
        parser.error("Choose an unused JSON path for the report.")
    sheet = opt.sheet is not None
    if opt.check and opt.out:
        parser.error("--check does not write a file.")
    out = opt.out or ROOT / ("frames.png" if sheet else "test.mp4" if opt.test else "final.mp4")
    if (opt.draft or opt.clip) and not opt.out:
        out=ROOT/("draft.mp4" if opt.draft else "clip.mp4")
    if opt.archive:
        versions.unused(versions.sidecar(out))
        initial=versions.snapshot(ROOT)
    ext = ".png" if sheet else ".mp4"
    if not opt.check and (out.exists() or out.is_symlink() or out.suffix.lower() != ext):
        raise SystemExit(f"Choose an unused {ext} name, e.g. --out cut-02{ext}.")
    try:
        from playwright.sync_api import Error
    except ImportError:
        raise SystemExit("Playwright is missing. No frames were checked. Open scene.html and use the arrow keys, or install Playwright with python -m pip install playwright.")
    if not sheet:
        for tool in ("ffmpeg", "ffprobe"):
            if not shutil.which(tool):
                raise SystemExit(f"Missing {tool} on PATH. Preview and --sheet still work. See README.md.")
        codecs = subprocess.check_output(["ffmpeg", "-hide_banner", "-encoders"])
        if b" libx264 " not in codecs or b" aac " not in codecs:
            raise SystemExit("FFmpeg needs both libx264 and AAC encoders.")
    try:
        with local_page(opt.browser) as page:
            if opt.check:
                print("Ready. Playwright, browser, FFmpeg with libx264 and AAC, ffprobe.")
                return
            if sheet:
                save_sheet(page, opt.sheet, out)
                return
            with TemporaryDirectory(dir=out.parent,prefix=".export-") as folder:
                movie = Path(folder) / "render.mp4"
                report = render(page,movie,opt.test,opt.cache,opt.clip,opt.draft)
                if opt.archive:
                    versions.pack(ROOT,movie,report,initial,versions.sidecar(movie))
                with movie.open("rb") as src, out.open("xb") as dst:
                    shutil.copyfileobj(src, dst)
                if opt.archive:
                    versions.publish(versions.sidecar(movie),versions.sidecar(out))
            if opt.report:
                with opt.report.open("x",encoding="utf8") as f:
                    json.dump(report,f,indent=2,allow_nan=False)
            print(f"Saved {out}")
    except (Error, OSError, subprocess.CalledProcessError, wave.Error, ValueError) as exc:
        raise SystemExit(f"Export failed. {exc}") from exc


if __name__ == "__main__":
    main()
