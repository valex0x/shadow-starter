---
name: direct-canvas-film
description: Create or revise an original 2D or layered 2.5D Canvas film inside a generated Shadow Starter project. Turn story material into timed shots, animated poses, a camera move, sound and verified MP4 files.
---

# Direct this film

Use the local film.js as the editable timeline. Read the project guide (README.md in a generated project, docs/making-films.md in the distribution) for the API. Respect the requested stage of work. A storyboard, an export test and a finished short are different deliverables.

## Understand the material

For a new film, fill in brief.md with the premise, three essential images, continuity rules and a shot list. Preserve the supplied style, proportions and meaningful constraints. For a change to an existing scene, edit only the parts that need it.

- From a sentence, choose an action the viewer can see and a concrete consequence. For an explainer, decide what becomes clear by the final frame.
- For a drawing, keep the given image in assets/. Use separate head, hand, prop or background layers when available. If there is only a flat sketch, design the articulated parts or redraw them with paths. Keep its signature landmarks.
- For a link, inspect the specified passage when available. For a local excerpt, see reference.md. Record the useful timing, contacts, lens height and relative layer motion. If the link cannot be played, ask for that excerpt or key drawings and keep working on the independent staging. Never assert you watched inaccessible material.

## Build the film

1. Design the first and last poses at final aspect ratio. Keep actor sizes, facing, eyelines, contact points and travel direction consistent across cuts. Use the simplest shot that explains the change.
2. Implement each shot with an integer frame count and a draw function. Derive poses from frame numbers. Keep the subject readable on a phone. Pin planted feet. Solve elbows and knees from the hand and foot targets. Use one shared point when two objects touch. In 2.5D, separate background, midground, actors and foreground, overscan the moving layers, then test the two camera extremes.
3. Match the soundtrack to global frames. Choose the hardest action for FILM.test. With the Playwright environment active, run `python export.py --check`, then `python export.py --test`. Review the silent result, the frame before and after contact, and the final pose. When only a test is requested, stop here.
4. For a finished movie, fix any slips, run `python export.py` or use `--out revision-02.mp4` for an existing destination. Check the decoded duration, frame count and audio. Watch the actual MP4 in motion and on mute when playback is available. Return the film and editable project paths, including anything still unverified.

Keep personal reference clips and working folders local unless the user chooses to share them.
