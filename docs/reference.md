# Turn a reference into a motion study

Pick one question. For a jump, when does the back foot leave the floor? For a camera move, how fast does the nearest post cross the frame compared with the distant roof?

## Start from a local clip

Use a video you own or have permission to study. In the project folder, run the following with Python, FFmpeg and ffprobe available. The script has no Python package dependencies.

```sh
python reference.py "my clip.mp4" --start 1.2 --duration 3 --out study
```

Open **study/contact.jpg**. The gold numbers identify the cells, and the white numbers are seconds from the start of the source video. **study/timing.csv** records those times at higher precision. Fill in the observation columns yourself or give both files to an agent that can inspect images. Keep local references and studies out of public uploads.

For a worked example, render The Shadow to `final.mp4` and run these two passes.

```sh
python reference.py final.mp4 --start 4.5 --duration 3 --out study-wide
python reference.py final.mp4 --start 5.4 --duration 0.4 --samples 12 --out study-jump
```

In the wide pass, compare cells **05** and **07**. The runner takes off and the shadow stays crouched. In the tighter pass, cells **03** and **04** show the original frames 164 and 165. A one-frame difference can disappear between samples.

The [script](../reference.py) splits the interval into equal time bins and takes the first available frame in each. It uses presentation timestamps, including for variable frame rates. Times are in seconds. Defaults are start 0, duration 3, up to 12 samples and a new folder named `study`. Choose 1–24 samples. A short clip, a gap in timestamps or a range near the end may yield fewer frames. Use a fresh folder each time. If the requested interval contains no frame, move the start earlier or widen the interval.

Use ordinary local video files such as MP4, MOV, WebM or MKV. The script rejects links and playlists. The JPEG is for visual analysis. No audio, camera estimates or automatic pose tracking are produced.

## Read the movement

1. In **pose_or_contact**, mark anticipation, release, airborne motion, contact and recovery. Mark any cuts. Track a single anchor such as a heel or the center of a prop.
2. In **anchor_x_pct** and **anchor_y_pct**, record its position from the top left as percentages of the visible image. Ignore the border and labels. Divide the change in position by **step_s** to estimate screen speed. A change from 30% to 42% over 0.2 seconds is 60% of the frame width per second. Stop the calculation across a cut.
3. For **camera**, **near_layer** and **far_layer**, track landmarks fixed in the scene. If a nearby post moves left 12% while a roof moves left 3%, try a four-to-one parallax ratio. Independent character motion cannot tell you the camera path by itself.
4. In **adaptation**, describe a new action and setting that use that timing. At the target frame rate, `round(elapsed_s * fps)` gives a starting frame relative to the excerpt. Offset it by the start of the new shot, then adjust for weight and contact.

> Inspect contact.jpg and timing.csv. Mark visible changes and flag uncertain intervals. Estimate the timing of the takeoff and the camera movement separately. Use the timing in an original scene where a courier jumps from a ferry to a pier. Keep the distant town almost still as a foreground rope crosses the frame. Show me the three key poses and a silent motion test.

## Start from a YouTube or X link

Give a video-capable agent the URL, exact time range and one feature to study. If the agent can play it, ask for observations with timestamps. If it cannot, provide your own accessible excerpt or a few labeled stills. This tool never downloads a video. For a cut-down file, count time from the beginning of that file.

> Study 00:08–00:11 at the supplied link. Describe the camera height, when the move starts and stops, and what crosses the frame. If you cannot see those seconds, ask for the excerpt. Apply the movement to an original shot with different characters, artwork and sound.

## Start from a drawing

Attach your drawing directly to the agent. Identify two details to keep, the ground line, the joints that move and the parts hidden behind the foreground. For 2D, separate the moving parts and give each a pivot. For 2.5D, split the background, subject and foreground and provide enough scenery beyond the edges for a camera move. Use the drawing as a guide to build the poses. Check that hands meet props and planted feet stay still.
