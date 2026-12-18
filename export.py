"""Render a trusted local scene.html to a verified MP4. See README.md for setup."""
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


def scene(page, test):
    page.context.route("**/*", serve)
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


def render(page, movie, test):
    fps, start, count, width, height = scene(page, test)
    print(f"Frames {start} to {start+count-1} | {width} x {height} | {fps} fps", flush=True)
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-f", "image2pipe", "-framerate", str(fps),
           "-c:v", "mjpeg", "-i", "pipe:0"]
    if not test:
        audio = soundtrack(page, movie.parent, fps, count)
        cmd += ["-f", "wav", "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"]
    cmd += ["-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", str(movie)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        with proc.stdin as pipe:
            for frame in range(start, start + count):
                jpg = page.evaluate("""async n => {
                    await window.drawFrame(n);
                    return document.querySelector('#screen').toDataURL('image/jpeg', .98).split(',')[1];
                }""", frame)
                pipe.write(base64.b64decode(jpg, validate=True))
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
    print(f"Verified {count} frames | {count/fps:.3f} seconds")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check installed tools only.")
    parser.add_argument("--test", action="store_true", help="Render the silent test range.")
    parser.add_argument("--out", type=Path, help="New MP4 path. Defaults to test.mp4 or final.mp4.")
    parser.add_argument("--browser", choices=["chromium", "msedge", "chrome"])
    opt = parser.parse_args()
    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError:
        raise SystemExit("Install Playwright with python -m pip install playwright.")
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            raise SystemExit(f"Missing {tool} on PATH. See README.md.")
    codecs = subprocess.check_output(["ffmpeg", "-hide_banner", "-encoders"])
    if b" libx264 " not in codecs or b" aac " not in codecs:
        raise SystemExit("FFmpeg needs both libx264 and AAC encoders.")
    out = opt.out or ROOT / ("test.mp4" if opt.test else "final.mp4")
    if not opt.check and (out.exists() or out.is_symlink() or out.suffix.lower() != ".mp4"):
        raise SystemExit("Choose an unused MP4 name, e.g. --out cut-02.mp4.")
    try:
        with sync_playwright() as pw:
            browser = open_browser(pw, opt.browser)
            if opt.check:
                print("Ready. Playwright, browser, FFmpeg with libx264 and AAC, ffprobe.")
                return
            page = browser.new_page(offline=True, service_workers="block")
            with TemporaryDirectory(dir=out.parent) as folder:
                movie = Path(folder) / "render.mp4"
                render(page, movie, opt.test)
                with movie.open("rb") as src, out.open("xb") as dst:
                    shutil.copyfileobj(src, dst)
            print(f"Saved {out}")
    except (Error, OSError, subprocess.CalledProcessError, wave.Error) as exc:
        raise SystemExit(f"Export failed. {exc}") from exc


if __name__ == "__main__":
    main()
