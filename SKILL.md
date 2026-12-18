---
name: shadow-starter
description: Direct original 2D and layered 2.5D animated films from a story, drawing or timed video reference. Create an editable project, animate actors and cameras, score and test the movement, export an MP4, or edit one of the four supplied examples.
---

# Direct an animation with Shadow Starter

Choose the requested deliverable first. Answer a technique question directly. For a script, provide the story and shot list. For a silent test, stop at the test. For a completed film, follow through to the export and review.

## New film

1. Inspect the supplied material. Follow [the reference guide](docs/reference.md) for a sketch, video link or excerpt. For a local file use `python reference.py clip.mp4 --start 1 --duration 3 --out study` when useful. Read the resulting frames and timing notes. Describe what is observed separately from the choices for the new film. Preserve the user's own original assets.
2. Choose a new local folder. From the kit run `python studio.py new projects/my-film --format wide --seconds 10 --fps 24`. Adapt the format, length and fps. Choose wide, vertical or square. For a revision of an included example use `python studio.py new projects/my-film --from relay` or select beacon or bloom instead. Those examples keep their own parameters. Do not replace the original films.
3. Work in the generated folder. Read the copied SKILL.md and README.md. Fill brief.md with the actual story, continuity rules, test and final pose. Replace the catch exercise in film.js. Reuse the drawing and editing tools. Make a usable visual decision when the user leaves room for one.
4. For character action, study [Relay](films/relay/film.js). For a vehicle, weather, lens change and layered camera, study [Beacon](films/beacon/film.js). For procedural shapes, a portrait composition and frame-synced sound, study [Bloom](films/bloom/film.js). Apply just the relevant technique. Match the supplied creative direction.
5. Test the hardest movement, correct it, then export the requested cut. Deliver a working local preview, the actual MP4 when requested, the editable folder and the checks performed. Keep external publishing and personal material separate from local production.

## The Shadow

For the original paper film only, use the root scene.html, settings.js and export.py. For the scarf exercise, change only the scarf in settings.js. For creative work on this specific film, start in a separate copy.

In the example, [motion.js](motion.js) computes poses, [paint.js](paint.js) draws figures and props, [paper.js](paper.js) draws the page and eraser, and [door.js](door.js) draws the portal, light and landscape. Study the handoff between frames 164 and 165 in `frameState`. The shadow holds the last shared pose until 195. At 221–240 the pencil follows the missing edge of the original door. Coordinate the first returning light with the top corner. Show both characters standing on grass through frame 299.

Test the most important change in isolation. Pin planted feet, keep limb lengths consistent, draw a line only where the tip travels, and use one contact point for two hands holding each other. Check at normal speed, muted and small. An eraser needs a recognizable shape, contact, and a visible blank patch left behind. A story needs enough time on the result for the viewer to recognize it.

## Export paths

For the original film and for generated folders, use the local export.py. For an unmodified example from the kit root, use `python studio.py render beacon --test` or `python studio.py render beacon`. Follow [the setup guide](README.md#export-the-mp4). Use an unused output filename for each revision. Report limitations plainly, including any source footage you could not access or render you could not verify.
