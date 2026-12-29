---
name: shadow-starter
description: Direct original Canvas and Three.js animated films from a story, drawing or timed video reference. Create an editable project, animate actors and cameras, score and test the movement, export an MP4, or edit a supplied example.
---

# Direct an animation with Shadow Starter

Choose the requested deliverable first. Answer a technique question directly. For a script, provide the story and shot list. For a silent test, stop at the test. For a completed film, honor every requested approval before export and review.

## Production choices

Read [production tools](docs/production.md) when creating or revising a film. Inspect a brief with `python studio.py route "your brief"`. For depth, flight and spatial cameras choose the local Three.js stage. For drawn acting use Canvas, keep the profile in project.js and bind the actual contact to s.motion. Check the solved endpoints, foot placement and shot limits. Use the timeline for supplied footage. For a finished generated project use `export.py --archive` and keep the archive private. For a revision use branch or remix with that matching master. The original paper film keeps its own workflow.

## One-brief mode

When asked to finish a film in one pass, follow [the one-brief workflow](docs/auto.md). Create a fresh project with `python studio.py new projects/my-film --auto --brief "your brief"`. Preserve fixed plots. For an open premise, write and score three candidates, run `studio.py choose`, and use the winner. Stage the action, review the silent test and verify the final export. Keep the user's explicit approval requests and the article workflow below intact.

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

## New film

1. Inspect the supplied material. Follow [the reference guide](docs/reference.md) for a sketch, video link or excerpt. For a local file use `python reference.py clip.mp4 --start 1 --duration 3 --out study` when useful. Read the resulting frames and timing notes. Describe what is observed separately from the choices for the new film. Preserve the user's own original assets.
2. Choose a new local folder. From the kit run `python studio.py new projects/my-short --format wide --seconds 6 --fps 24`. Adapt the format, length and fps. Choose full-hd, wide, vertical or square. Use `--from three` for WebGL and `python preview.py` inside that project. For a revision of an included example use `python studio.py new projects/my-film --from relay`. Those examples keep their own parameters. Do not replace the original films.
3. Work in the generated folder. Read the copied SKILL.md, README.md and brief.md. If this is setup only, leave the catch exercise in place and return the full path to scene.html. Fill brief.md with the actual story, continuity rules, test and final pose. Replace the catch exercise in film.js. Reuse the drawing and editing tools. Make a usable visual decision when the user leaves room for one.
4. For character action, study [Relay](films/relay/film.js). Apply just the relevant technique. Match the supplied creative direction.
5. After approval, test the hardest movement. Export only when the user asks for a movie and approves any required preview. Deliver a working local preview, the actual MP4 when requested, the editable folder and the checks performed. Keep external publishing and personal material separate from local production.

## The Shadow

For the original paper film only, use the root scene.html, settings.js and export.py. For the scarf exercise, change only the scarf in settings.js. For creative work on this specific film, start in a separate copy.

In the example, [motion.js](motion.js) computes poses, [paint.js](paint.js) draws figures and props, [paper.js](paper.js) draws the page and eraser, and [door.js](door.js) draws the portal, light and landscape. Study the handoff between frames 164 and 165 in `frameState`. The shadow holds the last shared pose until 195. At 221–240 the pencil follows the missing edge of the original door. Coordinate the first returning light with the top corner. Show both characters standing on grass through frame 299.

Test the most important change in isolation. Pin planted feet, keep limb lengths consistent, draw a line only where the tip travels, and use one contact point for two hands holding each other. Check at normal speed, muted and small. An eraser needs a recognizable shape, contact, and a visible blank patch left behind. A story needs enough time on the result for the viewer to recognize it.

## Export paths

For the original film and for generated folders, use the local export.py. For an unmodified example from the kit root, use `python studio.py render relay --test` or `python studio.py render relay`. Follow [the setup guide](README.md#export-the-mp4). Use an unused output filename for each revision. Report limitations plainly, including any source footage you could not access or render you could not verify.
