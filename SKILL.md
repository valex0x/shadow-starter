---
name: shadow-starter
description: Edit the bundled Shadow Canvas short or turn an idea, sketch or timed reference into an original 2D film. Stage the key poses, test a difficult motion and export an MP4 with the project files.
---

# Direct a short in this folder

Work with the files next to this skill. The [README](README.md) has setup and export commands. The user may request only a script, a single edit, a test or a finished film. Match that scope. Keep the supplied scene available as a reference.

## Choose the starting point

- For an edit, start from the scene and preserve everything the user wants to keep. For a scarf change, edit `window.look` in [settings.js](settings.js). Open [scene.html](scene.html) at frame 180 to verify the scarf and the unchanged red pencil.
- For a new film, work in a sibling copy of the folder with a fresh name. Keep the exporter and player contract below. Replace the example's story, keyframes, graphics and sound as needed. Remove the demo comparison control and update the frame buttons when they no longer describe the new action.
- For a sentence, identify a visible goal, what gets in the way and a final gesture that resolves it. For a sketch, preserve two recognizable details and separate the parts that must move. For a video link, inspect the requested time range when accessible. Identify one useful timing or camera decision. If playback fails, request the excerpt or key poses and state the limitation. Use original characters and staging.

## Make the action legible

Write a short `brief.md` and adjust [beats.csv](beats.csv) for a new story. Describe the first image, cause and effect of the change, and the last image. Keep frame numbers zero-based and inclusive. The CSV is a plan. Implement the poses in code.

In the example, [motion.js](motion.js) computes poses, [paint.js](paint.js) draws figures and props, [paper.js](paper.js) draws the page and eraser, and [door.js](door.js) draws the portal, light and landscape. Study the handoff between frames 164 and 165 in `frameState`. The shadow holds the last shared pose until 195. At 221–240 the pencil follows the missing edge of the original door. Coordinate the first returning light with the top corner. Show both characters standing on grass through frame 299.

Test the most important change in isolation. Pin planted feet, keep limb lengths consistent, draw a line only where the tip travels, and use one contact point for two hands holding each other. Check at normal speed, muted and small. An eraser needs a recognizable shape, contact, and a visible blank patch left behind. A story needs enough time on the result for the viewer to recognize it.

## Preserve the export contract

- Keep the local page `scene.html` with an even-sized canvas `#screen`. Resolve `window.ready` when its assets are decoded. Implement `window.drawFrame(n)` so frame 180 looks the same after a seek as after playback. Do not depend on network calls or a running timer when drawing for export.
- In [settings.js](settings.js) keep `window.filmSpec` in sync with the animation and sound. It holds integer `fps`, `frames`, `testFirst` and `testFrames`. The sample uses 30, 300, 135 and 90. Move the test window to the hardest action of a new story.
- Use a PCM `mix.wav` of exactly `frames / fps` seconds for the full export. For a new film, synthesize or use supplied sounds matching its events. At 48 kHz and 30 fps each frame is 1,600 samples. Keep sound on the full timeline.
- Run `python export.py --check` and then `python export.py --test`. If asked for the full film, fix visible issues, run `python export.py` and inspect the result with and without sound. Give each revision a fresh name using `--out`. Report the paths and decoded counts. Distinguish automated checks from what you actually watched.
