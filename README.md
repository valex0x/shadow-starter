# Shadow Starter · 2D and 2.5D animation

Make an original short from a sentence, a sketch or a timed video reference with a coding agent. Four finished examples, a fresh project generator, an offline player, frame-based sound and a local MP4 exporter are included.

**[Download the full ZIP](https://github.com/valex0x/shadow-starter/archive/refs/heads/main.zip)** · [Agent skill](SKILL.md) · [Build a film](docs/making-films.md) · [Study a reference](docs/reference.md) · [Export setup](#export-the-mp4)

Extract the ZIP and open **index.html** on your computer. Select any film to play it. Arrow keys move one frame at a time. The page also builds a custom prompt you can paste into [Codex](https://github.com/openai/codex) or [Claude Code](https://code.claude.com/docs/en/quickstart). The preview works without an account, Python or a rendering service.

| [The Shadow](#the-shadow) | [Relay](films/relay/film.js) |
| --- | --- |
| ![A runner and his shadow](posters/shadow.jpg) | ![The baton changes hands above a rooftop track](posters/relay.jpg) |
| **2D · 10 s** — Break a mirrored pose and finish the gesture. | **2D · 10 s** — Stage a jump, handoff and a finish across four shots. |

| [Beacon](films/beacon/film.js) | [Bloom](films/bloom/film.js) |
| --- | --- |
| ![A glowing cargo approaches the lighthouse](posters/beacon.jpg) | <img src="posters/bloom.jpg" alt="A flower opens in a vertical frame" height="210"> |
| **2.5D · 10 s** — Track the helicopter against the cliff, boat and storm. | **Vertical · 6 s** — Time a raindrop, growth and a landing to a rising score. |

## Make your own film

Open the extracted folder in your coding agent. Paste the prompt from **index.html**, or use this one.

> Read SKILL.md. Create an eight-second vertical 2.5D film at 24 fps in a fresh folder with studio.py. A paper kite gets tangled in the moon. A little bird pulls the string free. At the end, the kite and bird fly side by side. Plan the shots in brief.md, replace the practice animation in film.js and build a matching score. Test the release of the string in silence, then export the full MP4. Return the project path and decoded frame count.

For a drawing, attach it and mark two features that must survive the movement. For a YouTube or X link, specify the seconds and what you want to learn. When playback is unavailable, provide the relevant excerpt. [The reference tool](docs/reference.md) produces labeled frames and a timing worksheet from a local clip.

### Start from the command line

Use Python 3.10 or newer. On Windows you may have `py` and on macOS or Linux `python3`. Use the same interpreter throughout. No packages are needed to create a folder.

```sh
python studio.py new projects/my-film --format vertical --seconds 8 --fps 24
```

Open **projects/my-film/scene.html**. You will see a ball and a catcher. That small animation lets you check the setup before you replace it with your story. Edit **film.js**, save and refresh. Your new folder contains its own engine, player, skill, reference tool and exporter. You can move it to another computer. Keep personal clips and sketches in your working copy.

- **Write a different story** with [the shot brief](docs/brief.md) and [the drawing, motion and sound guide](docs/making-films.md).
- **Change framing** with `--format wide`, `--format square` or `--format vertical`. Set a custom even width and height directly in film.js.
- **Start from a finished film** with `python studio.py new projects/night --from beacon`. Substitute `relay` or `bloom`. Each preserves its original format, timing and score. The original Shadow has its own player and a separate editing path below.
- **Animate your art** with PNG layers, joint targets, timed paths and camera tracks in [engine.js](studio/engine.js). Use [sound.js](studio/sound.js) for nine synthesized sound types or supply a matching WAV.

A new story needs staging and animation code. You or the coding agent write those in film.js. The toolkit draws 2D artwork at different depths for parallax. For a full camera orbit you need additional views or 3D geometry. The reference tool works on accessible local files and never downloads URLs.

## The Shadow

The root **scene.html** still plays the original film. Select **Crouch** and press the right arrow. On frame 165 only the runner lifts off. Select **Jump**, then **What if both jump?** to compare frame 180. This alternate still only affects the preview.

In [settings.js](settings.js), change the scarf from `"red"` to `"blue"`, save and reload. The pencil and door stay red. Change `scarfLength` to 0.8 for shorter tails. Use [beats.csv](beats.csv) to plan timing and [motion.js](motion.js) to change the poses. The sheet alone does not change the animation.

## Export the MP4

Previewing the scene does not require these tools. For export, install [Python](https://www.python.org/downloads/) (3.10 or newer) and an [FFmpeg build](https://ffmpeg.org/download.html) with ffprobe, libx264 and AAC on your PATH. Open a terminal in the extracted folder. These commands install [Playwright for Python](https://github.com/microsoft/playwright-python) in a local environment and download its Chromium browser. If you already have Edge or Chrome, you can skip the browser download. The exporter tries Chromium, Edge and Chrome in that order.

The commands below run the original Shadow from the kit root. For a new project, finish setup before choosing your film in the next section.

### Windows PowerShell

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install playwright
.\.venv\Scripts\python.exe -m playwright install chromium
.\.venv\Scripts\python.exe export.py --check
.\.venv\Scripts\python.exe export.py --test
.\.venv\Scripts\python.exe export.py
```

### macOS and Linux

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright
.venv/bin/python -m playwright install chromium
.venv/bin/python export.py --check
.venv/bin/python export.py --test
.venv/bin/python export.py
```

On Linux a fresh system may also need [browser dependencies](https://playwright.dev/python/docs/browsers#install-system-dependencies). If the check reports a missing tool, install it and reopen the terminal. When using an active environment with Playwright, the shorter commands below do the same work.

| Command | Expected result |
| --- | --- |
| `python export.py --check` | Browser and encoder check. No movie created. |
| `python export.py --test` | **test.mp4** · 3 seconds, 90 frames, silent. Original frames 135–224. |
| `python export.py` | **final.mp4** · 10 seconds, 300 frames, 1920 × 1080 H.264, stereo AAC at 48 kHz. |
| `python export.py --out blue.mp4` | A new full render. Existing files are protected. |

In The Shadow, the test starts at 4.5 seconds in the film. Test frame 30 is the first frame of the jump. The exporter reads the canvas frame by frame, passes high-quality JPEG frames to [FFmpeg](https://github.com/FFmpeg/FFmpeg), then verifies the MP4 with ffprobe. The page controls do not appear in the video. No API key or paid rendering service is needed for this example.

### Render any of the other films

From the extracted kit, with the Python environment active, choose one of these names. The last command shows how to test a single interval.

```sh
python studio.py render relay
python studio.py render beacon
python studio.py render bloom
python studio.py render beacon --test --out beacon-check.mp4
```

For a project you created, run `python projects/my-film/export.py --test` and then `python projects/my-film/export.py`. Output goes into that project by default. The full film includes a stereo soundtrack. A test is silent and covers the interval set in film.js. Each command accepts `--out` with a fresh filename. If you use an environment inside the root folder, use its interpreter path from the examples above instead of `python`.

| Included film | Size | Rate | Total frames | Silent test |
| --- | --- | --- | --- | --- |
| The Shadow | 1920 × 1080 | 30 fps | 300 | 135–224 |
| Relay | 1280 × 720 | 30 fps | 300 | 60–149 |
| Beacon | 1280 × 720 | 24 fps | 240 | 108–179 |
| Bloom | 720 × 1280 | 24 fps | 144 | 23–94 |

If the player is blank, open the extracted folder instead of the ZIP viewer and check the error under the canvas. If a character slides, check the planted foot at the start, midpoint and end of the step. If the preview stutters, review the exported file before changing timing.

The example materials are included. The Shadow uses generated illustration assets. Relay, Beacon and Bloom draw their scenes in code. Preview and rendering run locally. A separate AI service may have its own charges and data handling.
