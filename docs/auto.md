# One brief, one finished film

In the kit, open **index.html → Make another film**, choose **One brief** and copy the prompt into your coding assistant. The assistant writes the story, stages the scene and runs local tools. The form stays offline. The Python commands work without an API key.

For the guided article, keep using Prompts 1–12. Prompt 12 pauses for review. One-brief mode takes the production through export unless the user sets a smaller scope or asks for a checkpoint.

## Instructions for the coding assistant

1. Read the brief and project notes. Preserve the requested story, ending, style, duration and format. If the project does not yet exist, run `python studio.py new projects/my-film --auto --brief "your brief"` from the kit. Choose a fresh folder for a new film. Do not overwrite an earlier cut.
2. If the user supplied the plot, record it in `brief.md` and skip selection. For an open premise, fill all three entries in `ideas.json` with distinct visible turns. Score each from 1 to 5 for opening, clarity, payoff and feasibility. Explain the weak point of each idea in `reason`. Run `python studio.py choose projects/my-film` from the kit, using the actual folder. The tool ranks those scores with weights 2, 3, 3 and 2. It keeps all three pitches in `selection.json`. Clarity, payoff, feasibility and then title break ties. Choose poses for the selected story. Do not expose a vote unless requested.
3. Plan the starting pose, decisive contact, reaction and readable final beat in frames. Include `direction.beats` in each pitch for automatic contact timing on selection, or compile the chosen beats separately with `studio.py direct`. Keep project.js. Replace the practice action in `film.js`. Test the hardest movement first. A character, prop or environment should visibly cause the next change. Keep the viewer oriented at cuts.
4. For active character work, keep `motionProfile: "chef-v3"`. Mark events in local shot frames and drive the body with `s.motion`. Report world positions as shown below. Use `"calm"` for gentler acting or `"off"` for diagrams, still shots and prescribed timing. Keep the camera and sound on their original clocks.
5. From the project, inspect contact poses with `python export.py --sheet 10,11,12` using the actual frames. Run `python export.py --test --report test.report.json`. Watch the silent test, review warnings and repair physical mistakes. Keep deliberate pauses. Check the ending separately if outside the test.
6. Set sound cues on global frames. Preview, then run `python export.py --archive --report final.report.json`. Review decoded sound warnings, the actual MP4 at normal speed and the last beat. Deliver the editable project and MP4, and state anything unverified. Keep the work local.

## Acting example

```js
// Inside FILM.shots. The catch is frame 24 relative to this shot.
{
  name: "Take the weight", frames: 60, motionUnit: 500,
  events: [{id: "catch", frame: 24, response: "wrist"}],
  draw(s) {
    const m = s.motion;
    const wrist = m.pose([220, 165], {
      anticipation: [-9,-14], recoil: [10,32], followThrough: [-4,-8]
    }, "catch");
    const shoulder = [275, 148 + 10*m.reaction];
    // Draw the figure. Attach a held prop to the same wrist.
    const actual=s.actor({hip:[279,218], neck:shoulder, hands:[[330,188],wrist],
             feet:[[245,305],[310,305]], face:-1});
    return {points:{wrist:actual.hands[1]}, planted:{left:actual.feet[0],right:actual.feet[1]}};
  }
}
```

Use `m.impact` for the contact peak and `m.secondaryMotion` for a delayed detail. `m.weight("reaction","catch")` isolates an event. Without an event id, overlapping responses add. Scale an event with `strength` or change its pace with `tempo`. Both default to 1. The measured hand compression lasts 7/30 s at that tempo. All phases are sampled at the film's actual frame rate.

Use **Show original motion** in the player to compare the current frame with the added impulses disabled. This preview never changes the exported cut. The included Catch scene demonstrates both states.

## Read the report

Coordinates are in scene units before camera movement, Y down. Set `motionUnit` to a typical character height or stage height. Return `points` throughout an action. Include `planted` only while planted, relative to the supporting surface. Include `airborne: {ball:[x,y]}` only during an unpowered arc. Use the final measured coordinates after solving the pose.

The report identifies the point and inclusive film-frame range. Review warnings for frozen or mechanical movement, slipping feet, uneven flight and a missing response. Only labelled points can be assessed. The audio report compares active AAC windows to the master and checks signed timing at 48 kHz. Quiet or ambiguous passages need listening. Neither check rates the story.

## Revise or join

For local edits, run `python export.py --cache` once. Change only the JSON array in `edits.js`, then run `python export.py --cache --out take-02.mp4`. In Catch, try the following at global frames 80 through 95.

```js
window.FRAME_EDITS = [{"start":80,"end":96,"values":{"accent":"#2e9ead"}}];
```

Read values through `s.params` in your draw function. Keep ranges ordered and disjoint, with the end excluded. Treat edits as data. Other source changes trigger a fresh render. Only use caching for repeatable local scenes. The cache stores stills and measured points locally. A full pass without the flag always renders every frame.

To combine finished clips, run `python studio.py join first.mp4 second.mp4 --out cut.mp4 --fps 30` from the kit. Clips stay in order. The editor fits them inside the frame, preserves clip audio and pads silent clips. Use `--format vertical` or `--format square` for other frames.
