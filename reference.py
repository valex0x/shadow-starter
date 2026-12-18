"""Make a local contact sheet and timing worksheet from a video excerpt."""
import argparse
import csv
import json
import math
from pathlib import Path
import re
import shutil
import subprocess


# Restrict both readers to local video containers. No URLs or playlists.
READ = ["-protocol_whitelist", "file", "-format_whitelist",
        "mov,mp4,matroska,webm,mpegts,avi,mpeg,gif,apng,flv"]


def run(cmd, data=None):
    result = subprocess.run(cmd, input=data, capture_output=True)
    if result.returncode:
        errors = result.stderr.decode("utf-8", "replace").strip().splitlines()
        raise SystemExit(f"{cmd[0]} failed. " + " ".join(errors[-3:]))
    return result


def probe(path):
    info = json.loads(run(["ffprobe", "-v", "error", *READ, "-select_streams", "V:0",
                           "-show_entries", "stream=width,height,duration,start_time:"
                           "stream_side_data=rotation:format=duration,start_time",
                           "-of", "json", path]).stdout)
    if not info.get("streams"):
        raise SystemExit("The file has no video track.")
    video, container = info["streams"][0], info.get("format", {})
    end = float(container.get("duration", "inf"))
    if "duration" in video:
        offset = float(video.get("start_time", 0)) - float(container.get("start_time", 0))
        end = float(video["duration"]) + offset
    width, height = video["width"], video["height"]
    if any(abs(side.get("rotation", 0)) == 90 for side in video.get("side_data_list", [])):
        width, height = height, width
    return end, (180, 320) if height > width else (320, 180)


def sample(path, start, duration, count, w, h):
    # Pick the first frame in each nonempty time bin, without inventing frames.
    step = duration / count
    choose = (f"select='isnan(prev_selected_t)+gt(floor((t-{start}+0.000001)/{step}),"
              f"floor((prev_selected_t-{start}+0.000001)/{step}))'")
    scale = (f"scale=w='max(2,trunc(min({w},{h}*dar)/2)*2)':"
             f"h='max(2,trunc(min({h},{w}/dar)/2)*2)',setsar=1,"
             f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:0x111923")
    result = run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-copyts", "-start_at_zero", *READ,
                  "-ss", f"{start:.6f}", "-t", f"{duration:.6f}", "-i", path,
                  "-map", "0:V:0", "-vf", f"{choose},settb=AVTB,showinfo=checksum=0,{scale}",
                  "-frames:v", str(count), "-fps_mode", "passthrough",
                  "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"])
    size = w * h * 3
    pixels = result.stdout
    if not pixels:
        raise SystemExit("No frame in that interval. Start earlier or increase --duration.")
    # AVTB gives us integer microseconds, including for variable frame rates.
    stamps = re.findall(rb"\[Parsed_showinfo_\d+ @ [^\]]+\]\s+n:\s*\d+\s+pts:\s*(-?\d+)", result.stderr)
    total, remainder = divmod(len(pixels), size)
    if remainder or len(stamps) != total:
        raise SystemExit("Could not match the video frames to their presentation timestamps.")
    return [(int(stamp)/1_000_000, pixels[i*size:(i+1)*size]) for i, stamp in enumerate(stamps)]


def caption(w, index, seconds):
    # Each digit has five rows of three pixels. This works without installed fonts.
    digits = dict(zip("0123456789.", ("75557", "26227", "71747", "71717", "55711",
                                      "74717", "74757", "71111", "75757", "75717", "00002")))
    band = bytearray(bytes.fromhex("172335") * w * 28)
    for left, label, color in [(10, f"{index:02d}", "ffbd68"), (50, f"{seconds:.3f}", "edf5ff")]:
        for col, digit in enumerate(label):
            if left + col*12 + 9 > w:
                break
            for row, bits in enumerate(digits[digit]):
                for x in range(3):
                    if int(bits) & (4 >> x):
                        for y in range(3):
                            p = ((6 + row*3 + y)*w + left + col*12 + x*3)*3
                            band[p:p+9] = bytes.fromhex(color)*3
    return band


def sheet(frames, w, h):
    cols = min(len(frames), 5 if w < h else 4)
    rows = math.ceil(len(frames) / cols)
    data = b"".join(pixels + caption(w, i, stamp) for i, (stamp, pixels) in enumerate(frames, 1))
    return run(["ffmpeg", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                "-s", f"{w}x{h+28}", "-i", "pipe:0", "-vf",
                f"tile={cols}x{rows}:margin=8:padding=8:color=0x0a111b", "-frames:v", "1",
                "-c:v", "mjpeg", "-q:v", "2", "-f", "image2pipe", "pipe:1"], data).stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clip", type=Path, help="Local video file")
    parser.add_argument("--start", type=float, default=0, help="Start in seconds (default 0)")
    parser.add_argument("--duration", type=float, default=3, help="Length in seconds (default 3)")
    parser.add_argument("--samples", type=int, default=12, help="Maximum frames, 1 to 24 (default 12)")
    parser.add_argument("--out", type=Path, default=Path("study"), help="New folder (default study)")
    args = parser.parse_args()
    if not math.isfinite(args.start) or args.start < 0:
        parser.error("--start must be a finite, nonnegative number of seconds")
    if not math.isfinite(args.duration) or args.duration < 0.001:
        parser.error("--duration must be at least 0.001 seconds and finite")
    if not 1 <= args.samples <= 24:
        parser.error("--samples must be between 1 and 24")
    if args.out.exists() or args.out.is_symlink():
        parser.error("Choose a fresh --out folder. Existing studies are protected.")
    if args.clip.as_posix().startswith("//") or not args.clip.is_file():
        parser.error("Supply a local video file. For a link, see docs/reference.md.")
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            parser.error(f"Missing {tool} on PATH. See README.md.")

    path = args.clip.resolve()
    end, (w, h) = probe(path)
    if args.start >= end:
        parser.error(f"--start must be earlier than the end of the video ({end:.3f} seconds)")
    length = min(args.duration, end - args.start)
    frames = sample(path, args.start, length, args.samples, w, h)
    image = sheet(frames, w, h)
    if not image:
        raise SystemExit("FFmpeg produced no contact sheet.")
    args.out.mkdir(parents=True)
    with (args.out / "contact.jpg").open("xb") as out:
        out.write(image)
    with (args.out / "timing.csv").open("x", newline="", encoding="utf-8") as out:
        writer = csv.writer(out)
        writer.writerow(["cell", "source_s", "elapsed_s", "step_s", "pose_or_contact",
                         "anchor_x_pct", "anchor_y_pct", "velocity", "camera",
                         "near_layer", "far_layer", "adaptation"])
        for i, (stamp, _) in enumerate(frames):
            step = f"{stamp - frames[i-1][0]:.6f}" if i else ""
            writer.writerow([i+1, f"{stamp:.6f}", f"{stamp - args.start:.6f}", step] + [""]*8)
    print(f"{len(frames)} frames in {args.out / 'contact.jpg'} and {args.out / 'timing.csv'}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Reference study failed. {exc}") from exc
