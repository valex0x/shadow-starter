# VALEX Animation Studio

## V3

[Production guide](docs/production.md) · Existing gallery, 12 prompts and guided projects retained.

- Three.js r187 with a local WebGL preview, an editable glider chase and offline export.
- Double Parry and Catch with fixed-length limbs, expressions, acting profiles, measurable contacts and shot constraints.
- Brief routing, story beats, draft and audio clip exports, frame-based montage, source boards and decoded-media checks.
- Optional dialogue stems, separate SRT subtitles and a Blender scene checker.
- Optional private snapshots, verified restoration and audio replacement with video stream copy.

## V2

The same films, the same 12 guided prompts and a new way to make an original short.

- **One brief.** In the [offline studio](index.html), open **Make another film**. Copy one prompt to your coding assistant for a complete local production, or select **Step by step** to review the work as it goes. For open-ended ideas, the assistant writes three pitches and scores them. `studio.py choose` ranks them and saves the decision. Supplied plots stay intact.
- **Character timing.** The new Catch exercise uses the `chef-v3` profile. Switch between the directed and original poses in the player at the same frame. Try `calm` or `off` for a different brief.
- **Full HD.** A new blank film defaults to 1920 × 1080. The article's `--format wide` project and existing films keep their original dimensions.
- **Review.** Export a frame report to inspect marked contact reactions, planted feet and flight arcs. Check the sound against the decoded AAC in quarter-second windows.
- **Revisions.** Reuse unchanged drawings for local edits in `edits.js`. Join ordered MP4 clips on a single frame grid, including clips without sound.
- **Local delivery.** The exporter can use the local Playwright driver on Windows when a Python event loop is unavailable.

See the [production guide](docs/auto.md) for commands and limitations. Keep previous projects with their matching copies of the engine and exporter.

## For maintainers

Run `python -B -m unittest discover -s tests` from the repository. Before publishing, run `python -B release_check.py` against the Git index. To run it at each local commit, enable the included hook with `git config --local core.hooksPath .githooks` in a checkout without other hooks. Review other hooks before changing this setting.

The check flags common private paths, addresses, credentials and working files. It requires GitHub noreply identities for local commits and checks the approved public media by blob ID. For an extracted distribution use `python -B release_check.py --folder` before adding local work. Review new media manually before adding them to the approved list. Pattern checks cannot establish that every file is safe to share.
