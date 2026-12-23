# VALEX Animation Studio · 2D and 2.5D

[Download the kit](https://github.com/valex0x/shadow-starter/archive/refs/heads/main.zip), unzip it and open **index.html**. The examples and prompt library work offline. No account or API key is needed for playback or local export. A coding assistant may cost extra.

## Start here

1. Open the unzipped folder containing **studio.py** in Codex or Claude Code. Copy **Prompt 1** from index.html and paste it into the assistant. Use Python 3.10 or newer. On your computer the command may be called `py` or `python3`.
2. Open **projects/my-short/scene.html**. A character catches a ball. The **scene.html** in the top folder plays **The Shadow**, a different film. If you open the wrong one, close it and check the path.
3. Copy **House rules** into **projects/my-short/brief.md** below your notes. Use **Prompt 2** in an ordinary ChatGPT or Claude chat. Choose one story and keep the ending in your sentence.
4. From **Prompt 3**, go back to Codex or Claude Code in the kit folder. Paste that sentence into the prompt. Approve the three poses, then the timeline in Prompt 4. Prompts 5–8 cover optional changes. Use 9 for a specific repair and 10 for sound and export.
5. Send only your finished film’s contact sheet and **Prompt 11** to a fresh chat. Watch the movie yourself too. **Prompt 12** walks through a new film with approval after each step. **Extra** holds optional exercises.

Prompt 1 creates the project once. To do it yourself, run the following from the kit folder.

```sh
python studio.py new projects/my-short --format wide --seconds 6 --fps 24
```

If the folder already exists, open it to continue or choose a fresh name and use that path in every prompt. Save a separate backup before a major change. Keep editing the original project folder. Refresh its preview after you edit **film.js**. The arrow keys move one frame at a time.

## The kite and the two other films

- **kite.html** is the tiny example in step 1. Change `TUG = 72` to `100` in a text editor and reload. The cloud moves later.
- **Open the kite film** in index.html to see the finished six seconds. Watch frames 0, 36, 72 and 120. Press Play to hear the pluck at three seconds. To study it separately, use `python studio.py new projects/kite-study --from kite`.
- **Relay** opens just before the baton changes hands. Pin frame 116, move forward and press Compare. To make an editable copy, use `python studio.py new projects/night --from relay`.
- **The Shadow** has its own player and a separate film in the top folder. See [the drawing notes](#the-shadow).

| [The Shadow](#the-shadow) | [Relay](films/relay/film.js) |
| --- | --- |
| ![A runner and his shadow](posters/shadow.jpg) | ![Two runners passing a baton](posters/relay.jpg) |

## Check the drawings before export

From **projects/my-short**, run one line at a time. Python with Playwright and a browser is enough. You can wait until the MP4 step to set up FFmpeg.

```sh
python export.py --sheet 0,48,96 --out poses.png
python export.py --sheet 12
python export.py --sheet 68,69,71,74 --out contact.png
```

The first shows three drawings for Prompt 3. The second saves **frames.png** with frames 0, 12, …, 132 for a six-second film at 24 fps. The third shows four exact frames in order. Replace the numbers with your own contact frames. Use a new PNG name for each revision. If Playwright is missing, open your preview and use the arrow keys. Ask your assistant to say which frames it actually saw.

## Export the MP4

You can preview the film by double-clicking **scene.html** without installing export tools. For MP4, install FFmpeg with ffprobe, libx264 and AAC. Use Python with Playwright and Chromium, Edge or Chrome. See **Export → Install the tools once** in index.html. If the virtual environment is inactive, replace `python` with `.\.venv\Scripts\python.exe` on Windows or `.venv/bin/python` on macOS or Linux. Run these from the kit folder, one at a time.

```sh
python projects/my-short/export.py --check
python projects/my-short/export.py --test
python projects/my-short/export.py
```

The optional test saves a silent **test.mp4** covering the range in film.js. Listen to the approved sound in the browser before running the last line. For the article project **final.mp4** is 1280 × 720, six seconds, 144 frames and stereo audio. From the kit folder, append `--out projects/my-short/cut-02.mp4` to make a revision. Existing files are protected.

For step 12, run this **inside projects/my-short**. It samples the finished MP4 twice a second. Use a different input and output name for another cut, for example **cut-02.mp4** and **sheet-02.png**.

```sh
ffmpeg -n -i final.mp4 -vf "fps=2,scale=480:-1,tile=4x3" -frames:v 1 sheet.png
```

The twelve pictures show the story. Check short contacts and sound in the movie. The numbered PNGs made with `--sheet` come from your editable scene and can show any individual frame.

## More ways to work

The **Custom brief** form in index.html prepares text for a separate project. It never sends your input. See [the shot brief](docs/brief.md), [drawing and sound](docs/making-films.md), [using a reference](docs/reference.md) and [assistant instructions](SKILL.md). You can use `--format vertical` or `--format square` for a different frame. The [drawing engine](studio/engine.js) supports layers, images, camera tracks and joints. The [sound tools](studio/sound.js) can make a score locally or use your WAV.

## The Shadow

The root **scene.html** still plays the original film. Select **Crouch** and press the right arrow. On frame 165 only the runner lifts off. Select **Jump**, then **What if both jump?** to compare frame 180. This alternate still only affects the preview.

In [settings.js](settings.js), change the scarf from `"red"` to `"blue"`, save and reload. The pencil and door stay red. Change `scarfLength` to 0.8 for shorter tails. Use [beats.csv](beats.csv) to plan timing and [motion.js](motion.js) to change the poses. The sheet alone does not change the animation.

Running `python export.py` from the top folder renders The Shadow, a ten-second film at 30 fps. Run `python studio.py render relay` or `python studio.py render kite` for an included example.

| Included film | Size | Rate | Total frames | Silent test |
| --- | --- | --- | --- | --- |
| The Shadow | 1920 × 1080 | 30 fps | 300 | 135–224 |
| Relay | 1280 × 720 | 30 fps | 300 | 60–149 |
| The cloud blanket | 1280 × 720 | 24 fps | 144 | 48–119 |

If the player is blank, open the extracted folder instead of the ZIP viewer and check the error under the canvas. If a character slides, check the planted foot at the start, midpoint and end of the step. If the preview stutters, review the exported file before changing timing.

The example materials are included. The Shadow uses generated illustration assets. Relay draws its scenes in code. Preview and rendering run locally. A separate AI service may have its own charges and data handling.
