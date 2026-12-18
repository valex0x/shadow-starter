# The Shadow

A ten-second stick figure film you can step through, change and export. A runner jumps through a door drawn on paper. His shadow misses the jump.

[Download the complete ZIP](https://github.com/valex0x/shadow-starter/archive/refs/heads/main.zip) · [Use the animation skill](SKILL.md) · [Read the six beats](beats.csv)

## See the trick first

Extract the whole ZIP. Double-click **scene.html** in the extracted folder and press **Play**. The player works locally in a desktop browser. Keep the drawings, scripts and WAV together. Opening the HTML source on github.com will show code.

1. Select **Crouch**. Both characters are down on frame 164.
2. Tap **→** once. On 165 only the runner starts to lift.
3. Select **Jump**. At 180 press **What if both jump?** to compare the two poses. Press **Show the real frame** to go back. This alternate still only affects the preview.
4. Select **Repair** and then **End**. The shadow completes the doorway. The two characters make it out together.

![Two concept panels showing the eraser above the house and the two friends reunited on the hill.](Opening-and-ending.png)

*Concept drawings for the opening and ending. The player renders the actual scene from joint positions, ink paths, textures and a mixed soundtrack.*

## Make the first edit

Open [settings.js](settings.js) in a text editor. In `scarf: "red"` replace `"red"` with `"blue"`. Save, refresh **scene.html** and select **Jump**. The scarf should be blue. The pencil and door should still be red. Try `scarfLength: 0.8` for shorter tails. Restore `"red"` and `1.0` to match the original.

If you use [Codex](https://github.com/openai/codex) or [Claude Code](https://code.claude.com/docs/en/quickstart), open the extracted folder as your project. Paste the following message. The instructions are included in the folder, so you can try this without installing a global skill.

> Read SKILL.md and README.md. Change only the scarf to blue in settings.js. Open scene.html and check frames 164, 165 and 180. Keep the pencil and door red. Check the export tools. If they are available, make the silent test and give me the path. Otherwise list the missing tools and exact setup steps for my OS.

## Export the MP4

Previewing the scene does not require these tools. For export, install [Python](https://www.python.org/downloads/) (3.10 or newer) and an [FFmpeg build](https://ffmpeg.org/download.html) with ffprobe, libx264 and AAC on your PATH. Open a terminal in the extracted folder. These commands install [Playwright for Python](https://github.com/microsoft/playwright-python) in a local environment and download its Chromium browser. If you already have Edge or Chrome, you can skip the browser download. The exporter tries Chromium, Edge and Chrome in that order.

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

The test starts at 4.5 seconds in the film. Test frame 30 is the first frame of the jump. The exporter reads the canvas frame by frame, passes high-quality JPEG frames to [FFmpeg](https://github.com/FFmpeg/FFmpeg), then verifies the MP4 with ffprobe. The page controls do not appear in the video. No API key or paid rendering service is needed for this example.

## Make a different short

Open the kit in your coding agent. Choose one of the inputs below, then send the production request. Use a fresh copy for each film.

- **Idea** — “A paper boat is sinking. Its passenger folds the sail into a second boat. In the last shot, the two boats carry a pair of friends side by side.”
- **Sketch** — Attach your drawing. “Keep the crooked bow and the tiny striped sail. Separate the passenger, hull and sail so each can move.”
- **Reference** — Add a video URL and a time range. “Study the camera height between 0:02 and 0:05. Apply that movement to the boat. If you cannot watch it, tell me which excerpt to attach.”

> Read SKILL.md. Make an original ten-second film from my material in a new sibling folder. Keep the existing player and export interface. Give me the opening, the hardest movement and the final pose. Update beats.csv, implement the animation, choose a three-second test window around the hardest movement, and render a silent test. Stop there for review.

After reviewing the motion, describe one change or paste the following.

> Keep the approved timing. Finish the animation and make a matching ten-second PCM mix.wav. Export final.mp4. Check the decoded frame count, play it with sound and on mute, and give me the video and editable scene. Say which checks you could actually perform.

The example can be rendered as supplied. A new story requires new animation code and sound. Editing the CSV alone does not animate anything.
