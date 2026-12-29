---
name: direct-canvas-film
description: Create or revise an original Canvas or Three.js film inside a generated Shadow Starter project. Turn story material into timed shots, animated poses, a camera move, sound and verified MP4 files.
---

# Direct this film

Use the local film.js as the editable timeline. Read the project guide (README.md in a generated project, docs/making-films.md in the distribution) for the API. Respect the requested stage of work. A storyboard, an export test and a finished short are different deliverables.

## Stage and delivery

Read [production.md](production.md) for the stage, contacts, scene checks and versioning. For a Three.js film use the local URL printed by `python preview.py`. Keep project.js and direction.js in place when rewriting film.js. Check every important grip or landing against the actual solved points. For a final editable cut use `python export.py --archive --report final.report.json`. Keep its sources private.

## One-brief mode

If the brief requests a complete film in one pass, follow [auto.md](auto.md). Check the selected story, stage the contact and reaction, inspect the silent test and finish the MP4. The agent supplies the story scores and acting choices. Keep any explicit checkpoints.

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

## Understand the material

For a new film, fill in brief.md with the premise, three essential images, continuity rules and a shot list. Preserve the supplied style, proportions and meaningful constraints. For a change to an existing scene, edit only the parts that need it.

- From a sentence, choose an action the viewer can see and a concrete consequence. For an explainer, decide what becomes clear by the final frame.
- For a drawing, keep the given image in assets/. Use separate head, hand, prop or background layers when available. If there is only a flat sketch, design the articulated parts or redraw them with paths. Keep its signature landmarks.
- For a link, inspect the specified passage when available. For a local excerpt, see reference.md. Record the useful timing, contacts, lens height and relative layer motion. If the link cannot be played, ask for that excerpt or key drawings and keep working on the independent staging. Never assert you watched inaccessible material.

## Build the film

1. Design the first, decisive and last poses at final aspect ratio. Keep actor sizes, facing, eyelines, contact points and travel direction consistent across cuts. Use the simplest shot that explains the change.
2. Implement each shot with an integer frame count and a draw function. Derive poses from frame numbers. Keep the subject readable on a phone. Pin planted feet. Solve elbows and knees from the hand and foot targets. Use one shared point when two objects touch. In 2.5D, separate background, midground, actors and foreground, overscan the moving layers, then test the two camera extremes.
3. Check the action in silence. Add the requested effect, then match the soundtrack to global frames. Wait for sound approval if requested. Choose the hardest action for FILM.test. With the Playwright environment active, run `python export.py --check`, then `python export.py --test`. Review the silent result, the frame before and after contact, and the final pose. When only a test is requested, stop here.
4. For an approved movie, run `python export.py` or use `--out revision-02.mp4` for an existing destination. Check the decoded duration, frame count and audio. Watch the actual MP4 in motion and on mute when playback is available. Return the film and editable project paths, including anything still unverified.

Keep personal reference clips and working folders local unless the user chooses to share them.
