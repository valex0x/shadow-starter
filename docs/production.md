# Production tools

Run the studio commands from the extracted kit. Use Python 3.10 or newer. All project paths below are examples. Choose a fresh folder for every new film. The assistant writes the creative code. The commands create projects, compile timing, check the work and package chosen cuts.

## Three.js flight

```sh
python studio.py new projects/flight --from three --seconds 8 --fps 30
cd projects/flight
python preview.py
```

Open the printed loopback URL in a WebGL 2 browser. Stop the preview with Ctrl+C. The player opens **Lantern Run**, a folded glider flying through five rings. Edit `film.js` to change the geometry, camera, materials or lighting. Each pose depends on the requested frame, so seeking and exporting use the same path. Try changing `ringColor` in `edits.js` for a short range. This example checks the projected center of the glider and clearance above the water.

The two Three.js r187 modules and the MIT license are included in `three/`. No package manager, CDN or external server is needed. The browser requires a local origin for module imports. The exporter supplies its own offline origin and works with the preview stopped. Canvas scenes still open directly. Add `--acting` to a 3D project with a character. Animate 3D joints in `draw` using `s.motion`. For Canvas characters use `s.actor`.

## Two-contact acting study

Run `python studio.py new projects/parry --from parry`. Step through frames 52 and 88 in scene.html. The fighter plants both feet and deflects two incoming objects with the lead hand. The example uses distance-driven steps, blink and jaw tracks, timed recoil, a separate head response, impact sparks and frame-specific contact checks. Toggle the original motion to compare poses.

## Choose the stage from a brief

```sh
python studio.py route "A calm chef catches a plate"
python studio.py new projects/chef --auto --brief "A chef catches a plate with a slow camera"
python studio.py new projects/pass --brief "A glider flies through a canyon in 3D"
```

The local English and Russian phrase matcher suggests a route. An explicit `--from blank` or `--from three` takes priority. Specify timing and aspect with `--seconds`, `--fps` and `--format`. New projects default to 1920 × 1080, 24 fps. A review recommendation with no clear technique starts a Canvas study. Text, revisions, sound, voice, Blender, montage and compositing requests get a route without creating an unrelated scene. For `continue` restore a snapshot. For `sound` use remix. For `montage` use the timeline below. See the optional dialogue and Blender tools below. Compositing is a separate authoring step.

## From action to movement

Keep `project.js` when replacing the exercise in `film.js`. Choose `chef-v3` for active acting, `calm` for gentle movement or `off` for holds. A shot overrides the film, which overrides the project. The motion profile shapes the reaction to an authored event. It cannot infer a grip or pose from prose.

For a fixed plot skip pitch selection. For an open brief the assistant fills `ideas.json` and runs `python studio.py choose projects/chef`. A winning pitch needs at least 30/50 and at least 3/5 for clarity and feasibility. Revise weak ideas before staging. If the selected pitch includes a `direction` object with `beats`, the choice compiles those cues automatically in a fresh project. To carry story contacts into a new film, create `projects/chef/beats.json` from the chosen timing.

```json
{
  "fps": 24,
  "frames": 144,
  "beats": [
    {"frame": 8, "action": "Notice the falling plate"},
    {"frame": 71, "action": "Catch", "motion": {"id": "plate", "response": "wrist", "strength": 0.9}},
    {"frame": 125, "action": "Relax"}
  ]
}
```

Run `python studio.py direct projects/chef projects/chef/beats.json` from the kit. It writes `direction.js`. Recompile after changing the beats. Global frames map to the corresponding shot and local frame. A beat without `motion` stays a story note. You can also declare shot-local `events` in `film.js`. Give events distinct IDs. Keep project timing synchronized with the film.

Use the following pattern inside an active shot, with an authored `pose` and `plateHandle` in the same coordinates.

```js
const wrist=s.motion.pose(plateHandle,{anticipation:[-10,6],recoil:[5,9]},"plate");
const actual=s.actor({...pose,hands:[pose.hands[0],wrist],
  expression:{look:[-1,0],lid:Expression.lids(s.f,[[5,7,8,11]]),jaw:.3,brow:2}});
return {points:{wrist:actual.hands[1]},metrics:{gap:Math.hypot(
  wrist[0]-actual.hands[1][0],wrist[1]-actual.hands[1][1])}};
```

- `Motion.joint2d` returns the joint, reachable endpoint and miss. The actor returns the actual hands and feet. Use `stretch:true` only for intentional elastic limbs.
- `Motion.gait(distance,stride,phase,stance,lift)` returns horizontal and vertical offsets, angle and foot contact. Add horizontal distance to the first offset. Use phase 0 and 0.5 for alternate legs.
- `Motion.planted(t,hit,release,free,target)` locks an endpoint during contact. `Motion.measureContacts` measures paired 2D or 3D points over a range. `Motion.roll` computes wheel angle from distance. `Motion.track` interpolates ordered keys.
- `Expression.channels` samples named tracks for brows, jaw or other controls. `Expression.gaze` limits eye travel. Return labelled `points`, `planted` and `airborne` coordinates to the review system.
- Add `checks:{gap:{max:1},maxMiss:{max:1}}` to a shot to reject broken contacts. Metrics come from the return value of `draw` or from `audit(s,measured)`. Use `min`, `max` and `equals`. Missing or out-of-bounds values stop that frame. Deliberate holds can use `motionProfile:"off"`.

## Preview, verify and keep a cut

In a generated project, run only the commands the job calls for. Movie work requires Playwright, a browser, FFmpeg and ffprobe.

```sh
python export.py --check
python export.py --sheet 0,24,48
python export.py --clip 18 50 --out contact.mp4
python export.py --draft --out draft.mp4
python export.py --archive --report v1.report.json --out v1.mp4
```

`--clip` includes sound from the first frame up to the exclusive end. `--draft` keeps the full timing and halves the output size. `--test` remains a silent test. The export checks the encoded stream, BT.709, faststart, frame timing and audio. The report records repeated frames, still intervals, the largest luma changes, loudness, peak and signed offsets. Review the flagged frames for intentional cuts and holds. A measured active-window audio offset beyond 96 samples at 48 kHz fails verification. Silence cannot establish synchronization.

`--archive` adds `v1.sources.zip` next to a full project export. Keep it private. Store custom modules in `lib/` and supporting material in `assets/`. The snapshot includes the generated tools, editable sources, local assets and project notes. It checks file hashes to catch mismatches. Only restore your own trusted projects. Keep the movie and its snapshot together.

```sh
python studio.py branch projects/chef/v1.mp4 projects/chef-v2
python studio.py remix projects/chef/v1.mp4 projects/chef/v2.mp4 --mix replacement.wav
```

Remix uses a full-length 48 kHz stereo PCM WAV you supply, checks the copied video stream and writes a fresh matching snapshot. Files from earlier versions without a snapshot cannot be restored this way.

## Frame-based montage

Create `timeline.json` next to local clips. Use seconds for source `in` and output frame numbers for `start` and exclusive `end`. Speed ranges from 0.25 to 4. The offset of a cue is relative to the shot. Its frame is global. Tolerance is measured in frames.

```json
{
  "fps":30, "frames":90,
  "shots":[
    {"id":"run","source":"run.mp4","start":0,"end":60,"in":0.5,"speed":1.25,"motion":"required"},
    {"id":"look","source":"look.mp4","start":60,"end":90,"motion":"hold"}
  ],
  "cues":[{"shot":"run","frame":48,"offset":48,"tolerance":1}]
}
```

```sh
python studio.py timeline timeline.json
python studio.py timeline timeline.json --board board.html
python studio.py timeline timeline.json --out cut.mp4 --mix mix.wav
```

The first command checks sources, timing, cues, repeated clips and sampled movement. The board shows source thumbnails. An MP4 is made only with `--out`. Source audio follows clip speed unless you choose `--silent` or supply a full mix. Mark intentional pauses with `hold`. `required` rejects a shot if all sampled frames match. Simple whole-clip joins still work with `studio.py join`.

## Optional dialogue and Blender tools

Prepare a dialogue sheet with global frame ranges. Keep each line inside its slot. The helper preserves the actual recording length and pads gaps with silence. Supply one recording per line for multiple speakers. It writes a 48 kHz stereo dialogue stem and a separate SRT file.

```json
{"fps":24,"frames":144,"lines":[
  {"start":6,"end":66,"text":"Wait for it.","file":"voice-one.wav"},
  {"start":80,"end":130,"text":"Now!","file":"voice-two.wav"}
]}
```

Run `python dialogue.py lines.json voices`. For lines without files use `--sapi` on Windows or `--piper model.onnx` with an installed Piper package and a local voice model. No model files are bundled. Listen to the stem before using it. Put your final mix in the generated project as `mix.wav` and set `window.CUT_AUDIO = "mix.wav";` in audio-edit.js. Keep captions.srt alongside the delivery. It is a separate subtitle track.

For a separately authored, trusted Blender project run `blender --background --disable-autoexec shot.blend --python-exit-code 1 --python check_blender.py -- 1920 1080 30 1 180 --track Hero`. Match the dimensions, frame rate, inclusive frame range and object name. Use `--packed-audio` to check embedded sequencer audio. This samples camera and object transforms without rendering. Blender is installed separately.
