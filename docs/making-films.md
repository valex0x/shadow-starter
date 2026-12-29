# Direct your film

A generated folder is an independent film. Open **scene.html** from that folder to preview it. Edit **film.js**, save and reload. The player uses the film’s own frame rate and shot list. Use the arrow keys for single frames, click the shot names to check cuts, or append `?f=48` to a preview URL. **brief.md** is your shot list. The code in **film.js** determines what you see.

## Working on the article project

Read **brief.md** in the project before making changes. Keep the approved notes and add the next decision. When a prompt asks for approval, show the requested result and stop. Wait for the user's reply. For Prompt 12, pause after each step, including the story, before moving on.

Start with poses, then animate silently. Add effects only if needed and sound last. Preserve approved poses, camera and colors unless asked to change them. Copy the project to a fresh sibling folder before a major edit. Keep working in **projects/my-short** or the user's chosen main folder. Never edit the backup or overwrite an existing project.

From inside the generated project, check the drawings before making an MP4. Playwright and a browser are enough. FFmpeg is only needed for movie work.

```sh
python export.py --sheet 0,48,96 --out poses.png
python export.py --sheet 12
python export.py --sheet 68,69,71,74 --out contact.png
```

The first shows the three 48-frame holds. The second writes every twelfth frame starting at 0 to **frames.png**. The third shows the exact numbers in order. Choose your own frames around contact. Use a fresh filename for each attempt. Open the picture and check it before describing it. Without Playwright or a working browser, say you did not see the frames and ask the user to step through **scene.html** with the arrow keys. A contact sheet cannot verify sound or movement between samples.

## One brief or guided steps

Use [auto.md](auto.md) for one-brief production, character motion, frame reports, local edits and clip assembly. New blank films default to 1920 × 1080. The article's explicit `--format wide` keeps its 1280 × 720 exercise.

## Start with a story

Open the project in a coding agent and paste a brief above this message.

> Read SKILL.md and the project guide. Put my premise into brief.md. Design an opening, a visible change and a final gesture. Replace the sample action in film.js. Keep the existing engine and player. Make each shot seekable. Show me just the three still poses and wait for approval.

A new blank project comes with a short catch exercise. Change a prop or replace the whole script. A useful first experiment is to make the catcher duck and let the ball hit a bell behind them. Add the bell and make it swing from the instant of impact. Check the result at full speed.

## A complete film.js

This compact example has two shots. The second begins at global frame 72. A sphere crosses a gap, then lands beside a marker. Change the arc height or the last camera key and compare.

```js
window.FILM = {
  title: "Across", width: 1280, height: 720, fps: 24, test: [36, 72],
  sounds: [{at: 71, kind: "impact", length: 12, gain: 0.35}],
  shots: [
    {name: "Cross", frames: 72,
     camera: [[0, 0, 0, 1, 0], [71, 150, 0, 1.12, 0]],
     draw(s) {
       s.layer(0, c => {
         c.fillStyle = "#f6d199";
         c.fillRect(0, 0, s.w, s.h);
       });
       s.layer(0.25, c => {
         c.fillStyle = "#ab6170";
         for (let x = -400; x < 1800; x += 220) c.fillRect(x, 310, 160, 460);
       });
       s.layer(1, c => {
         c.fillStyle = "#302947";
         c.fillRect(-300, 560, 650, 300);
         c.fillRect(780, 560, 1100, 300);
         const [x,y] = s.arc([180,515], [1020,515], 340);
         c.fillStyle = "#133862";
         c.beginPath(); c.arc(x,y,45,0,2*Math.PI); c.fill();
       });
     }},
    {name: "Land", frames: 48, background: "#f6d199",
     draw({ctx:c, ease}) {
       c.fillStyle = "#302947"; c.fillRect(0, 560, 1280, 160);
       c.fillRect(840, 260, 14, 300);
       c.fillStyle = "#cc373d"; c.fillRect(854, 260, 140 * ease(0,14), 76);
       c.fillStyle = "#133862";
       c.beginPath(); c.arc(645,440,120,0,2*Math.PI); c.fill();
     }}
  ]
};
```

## Timing and camera

- Use even canvas dimensions and a positive integer fps. Shot durations are **counts**. For 72 frames the last local frame is 71. The next shot starts at its own zero. Total duration is the sum of the shot lengths divided by fps.
- `test: [first, count]` selects a global interval. The example includes frames 36 through 107. The player and exporter agree even when the test crosses a cut.
- Inside `draw(s)`, use `s.ctx` for the normal Canvas 2D API, `s.w` and `s.h` for canvas size, `s.f` for local frame, `s.n` for global frame, `s.frames` for shot length and `s.t` for progress from zero to one.
- `s.ramp(a,b)` and `s.ease(a,b)` give linear and eased progress between local frames. `s.track([[0,80,150],[20,235,92],[40,400,150]])` returns two channels at the current frame. Supply a second argument of `"linear"` or `"hold"` for constant speed or stepped exposure. Keep keys sorted. `s.random(seed)` returns a stable fraction for an integer seed.
- Camera rows are `[localFrame, xOffset, yOffset, zoom, rollDegrees]`. Positive x moves the camera right. Zoom 1 is neutral. Positive roll rotates the artwork clockwise. The default eases between keys. Use `cameraCurve: "linear"` on the shot for constant speed.
- Draw far to near. `s.layer(0, c=>{...})` stays fixed. A distant ridge at 0.2 moves a fifth as far as the subject at 1 during a pan. A close branch at 1.4 moves faster. Zoom and roll also scale with depth. Paint past the canvas edges. Flat artwork cannot uncover the back of an object. Draw a new angle when the camera crosses it.
- For a flat shot draw directly on `s.ctx` or put the whole set at depth 1. To dissolve to a solid color add `fadeOut: 8, fadeColor: "#142438"` to a shot and `fadeIn: 8` with the same color to the next. Straight cuts are the default.
- Compute every frame independently. Pair each Canvas save with a restore. Avoid timers, unseeded randomness and accumulated velocity in a drawing function. If a simulation needs history, bake its states once and sample by frame.

## Actors, props and drawings

```js
// In draw(s), use the same target for a hand and the prop it holds.
const hand = s.track([[0,530,420],[15,566,320],[32,584,360]]);
s.actor({
  hip:[650,455], neck:[635,377], hands:[[705,408],hand],
  feet:[[602,540],[692,540]], face:-1, ink:"#22354d", accent:"#ee5950", arm:62
});
```

Use `size` for stroke and head scale. Place the joints in scene units. Hand and foot order is back, then front. The optional `arm` and `leg` lengths describe each half of a limb. `s.ik(shoulder, hand, upper, lower, 1)` returns the elbow. A sign of −1 flips the bend. Keep targets within reach. Move the hips or change the step if the end point is too far. `s.arc(start, end, rise, progress)` gives linear horizontal motion and a parabolic vertical offset. Give the landing time for compression and recovery.

To use your art, put a transparent PNG in the generated project's **assets/**. Add `images: {kite: "assets/kite.png"}` to FILM. Inside a shot, call `s.sprite("kite", x, y, {width: 180, pivot:[0.5,0.85], angle:12})`. The pivot uses normalized image coordinates. Options include height, flip and alpha. The image rotates around the anchor. Use separate parts for limbs and a common shoulder or wrist, or draw new poses for a turn. For a frame sequence, preload named poses and switch the name with a stepped track.

## Sound and voices

Each cue in FILM.sounds has a global `at` frame, a positive `length` in frames, and a `kind`. Choose wind, rain, whoosh, impact, click, noise, tone, pluck or chime. Optional gain defaults to 0.2, pan runs from −1 to 1, and hz and endHz set a pitch sweep on tonal cues. An empty score produces silence. A generated score works in the browser and in a full export.

For dialogue or a mixed score, save your finished soundtrack as **mix.wav** next to scene.html and set `audio: "mix.wav"` on FILM. This replaces the synthesized cues. Match its length to the film. For an eight-second voice track, for example, a local conversion with FFmpeg is below.

```sh
ffmpeg -n -i voice.wav -af apad -t 8 -ar 48000 -ac 2 -c:a pcm_s16le mix.wav
```

To study a local video or time a shot from a reference, use [the reference guide](reference.md). A custom film can use as many shots as needed. For long projects, render draft sections first.

## Export a revision

Use Python 3.10+, Playwright for Python, a Chromium browser, and FFmpeg with ffprobe, libx264 and AAC on PATH. Install Playwright in a virtual environment with `python -m pip install playwright`. Run `python -m playwright install chromium` or use an existing Edge or Chrome installation. Run these commands from the generated project with that environment active.

```sh
python export.py --check
python export.py --test
python export.py
python export.py --out revision-02.mp4
```

The silent test creates **test.mp4**. The full run creates **final.mp4** with stereo AAC. Existing files are protected. If video playback in the editor skips frames, check the exported video. The exporter samples each frame independently.

See [production tools](production.md) for the Three.js preview, body and expression controls, story contacts, verified snapshots and frame-based editing.
