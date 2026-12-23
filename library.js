window.prompts = [
  {
    "id": "prompt-1",
    "num": "1",
    "sub": "Set up the project",
    "str": "Read README.md and SKILL.md. Find Python 3.10 or newer on this computer, then run: python studio.py new projects/my-short --format wide --seconds 6 --fps 24. Check separately whether FFmpeg, ffprobe and Playwright are ready for MP4 export. List what’s missing and ask me before installing anything. Finish by giving me the full path to projects/my-short/scene.html."
  },
  {
    "id": "prompt-2",
    "num": "2",
    "sub": "Find the story",
    "str": "My idea is [one sentence]. Give me five ways to tell it in six seconds with no dialogue. For each one, describe the first picture, the moment everything changes and the last picture. Use characters I could draw with five simple shapes. Reject any version that needs a caption to make sense. Tell me which one you’d pick and why."
  },
  {
    "id": "prompt-3",
    "num": "3",
    "sub": "Draw the key poses",
    "str": "My story is [one sentence with the ending]. In projects/my-short, replace the practice animation in film.js with three still drawings: the opening, the most important moment and the ending. Hold each one for 48 frames. Keep the same character, scale and camera. No sound, effects or movement between poses yet. Add the plan to brief.md, show me all three side by side and wait."
  },
  {
    "id": "prompt-4",
    "num": "4",
    "sub": "Animate from a timeline",
    "str": "Keep the three approved poses in projects/my-short. Turn the story into a timeline from frame 0 to 143 at 24 fps, with one visible action per line. Leave at least 24 frames for the ending. Show me the timeline first. Once I approve it, add it to brief.md and animate between the poses. Keep the camera still and the film silent. When it runs, save every 12th frame into one picture, look at it yourself and fix any pose that doesn’t read before you show me."
  },
  {
    "id": "prompt-5",
    "num": "5",
    "sub": "Add impact",
    "str": "In projects/my-short, find the frame where [A] hits, grabs or pulls [B]. Show a clear wind-up before it. Make the last move into contact happen in one frame. Hold the contact for two frames, then let [B] react. [B] must not move before contact. Keep the supporting foot or object planted. Show me the frame before contact, the contact, the hold and the reaction in one image."
  },
  {
    "id": "prompt-6",
    "num": "6",
    "sub": "Add weight",
    "str": "In projects/my-short, fix the weight of [movement]. If something jumps or falls, make its steps smaller near the top and larger near the ground. If a character stops, let the heaviest part stop first and let [tail, scarf, hair, string] settle 2 to 4 frames later. Keep the key poses, contact frames and total length the same. Before you start, save a copy of the current version so I can compare them."
  },
  {
    "id": "prompt-7",
    "num": "7",
    "sub": "Add depth",
    "str": "First save a copy of projects/my-short as a backup. Then, in projects/my-short itself, put the scene on three layers with the kit’s layer function: far background at depth 0.2, character and ground at 1, one foreground object at 1.4. Move the camera 100 pixels to the right over the shot. No zoom or rotation. The foreground object may pass in front of the character but must never cover the face or the main action. Show me the first and last frames."
  },
  {
    "id": "prompt-8",
    "num": "8",
    "sub": "Add one effect",
    "str": "In projects/my-short, add [one effect] on the frame where [event] happens. Attach it to the thing that causes it: a trail follows the tip of the object, sparks start at the point of contact. Make it peak on contact and clear within 8 frames. Never cover [the face, hands or key object]. Keep all poses and timing the same. Show me the shot with the effect on and off."
  },
  {
    "id": "prompt-9",
    "num": "9",
    "sub": "Fix one shot",
    "str": "In projects/my-short, save a copy of the current version first. The problem is on frame [number]: [what I see]. Change only [one thing] between frames [start] and [end]. Do not touch [pose, camera, timing, colors]. Show me the same frame before and after at the same size, and list anything else that changed."
  },
  {
    "id": "prompt-10",
    "num": "10",
    "sub": "Sound and MP4",
    "str": "In projects/my-short/film.js, add one short sound on the exact frame where [event] happens, using the kit’s sound tools. Use the same variable for the sound and the movement so they always shift together. Let me listen in scene.html and wait for my OK. Then run python projects/my-short/export.py --check, followed by python projects/my-short/export.py. Confirm the MP4 has 144 frames, lasts 6 seconds and has stereo audio. Give me the file path."
  },
  {
    "id": "prompt-11",
    "num": "11",
    "sub": "Get an honest review",
    "str": "This image shows a six-second silent cartoon, two frames per second, left to right and top to bottom. You haven’t seen the script. Tell me the story as you understand it. Name the first picture that confused you. Then list the three biggest problems, worst first, with one specific fix for each. Look for unreadable poses, a character changing size, important action near the edge and an ending that goes by too fast."
  },
  {
    "id": "prompt-12",
    "num": "12",
    "sub": "Make a film with me",
    "str": "You are my animation partner. Read SKILL.md and create a new project called [name] with studio.py: six seconds, 24 fps, wide.\nMy idea: [idea].\nWork in this order. Stop for my approval after each step.\n1. Three versions of the story, one sentence each.\n2. Three still poses: start, big moment, end.\n3. A timeline with a frame number for every action.\n4. Silent animation between the approved poses.\n5. One pass for impact and weight.\n6. Depth or one effect, only if the story needs it.\n7. One sound on the main action.\n8. An MP4 and one picture with two frames per second, so I can get a review in a new chat.\nEvery drawing must depend only on its frame number. From step 2 on, look at the frames yourself and tell me the weakest one before I ask. Never change something I already approved."
  },
  {
    "id": "rules",
    "sub": "House rules",
    "str": "# House rules\n- Every picture depends only on its frame number. The player\n  may use a timer, the drawings may not. No Math.random.\n  Frame 72 must look the same every time.\n- Poses first, movement second, effects third, sound last.\n- One main action at a time. It must read at phone width.\n- Never change an approved pose, camera or color unless I ask.\n- Before you say \"done\", look at the frames before, at and\n  after the main action, and tell me what looks wrong."
  },
  {
    "id": "style",
    "sub": "Finish one frame before painting the whole film",
    "str": "In projects/my-short, make a separate preview of the approved key pose. Try [style] with [two recognizable details], [background] and [direction of the light]. Use the same drawing function for this character in every pose. Compare the rough and finished silhouettes at phone size. Wait for approval before applying the design to the other frames. Record the choices in brief.md.",
    "extra": true
  },
  {
    "id": "reference",
    "sub": "Read a reference like a director",
    "str": "Study [clip and time range] to answer [one question]. Separate what you can see from what you infer. Record the first cue, reaction and outcome with approximate times. Suggest an original exercise that uses the same timing principle with different shapes and a different ending. If you cannot see the clip, tell me which frames to provide.",
    "extra": true
  },
  {
    "id": "parallax-study",
    "sub": "Test parallax with the action frozen",
    "str": "In a separate preview of projects/my-short, hold a clear pose still. Pick a distant background feature, a subject with a mark underneath it and a nearby object. Use layer depths 0.2, 1 and 1.4. Move the camera 100 pixels right with no zoom or rotation. Show the first and last views together. Keep the subject and its mark on the same layer. Leave the main shot unchanged.",
    "extra": true
  },
  {
    "id": "mute",
    "sub": "Get a fresh read without giving away the ending",
    "str": "Watch this six-second clip once on mute. Tell me what you think happened, what you expected just before the ending and where you looked first. Name the earliest confusing moment. Separate what you saw from what you guessed. If you only have stills, identify the missing interval you need. Don’t edit the project.",
    "extra": true
  },
  {
    "id": "kite-repair",
    "sub": "Raise the resting pose",
    "str": "From the kit folder run python studio.py new projects/kite-repair --from kite-rough with the available Python. Stop if the folder exists. Work only inside projects/kite-repair. Save a copy of film.js. At frame 120 the cloud covers the kite’s eyes. Raise the last three kite poses at 117, 132 and 143 until both closed eyes are visible. Keep the cloud path, earlier movement and sound timing intact. Show frames 101, 120 and 143 before and after. Report anything else that changed.",
    "extra": true
  },
  {
    "id": "sketch",
    "sub": "Animate my sketch",
    "str": "I’ve attached my own drawing. Keep [two details] recognizable. Mark which parts need to move independently and which pieces of the background will be uncovered. Propose one small movement I can test before animating the rest. Tell me which layers to supply. If you can’t see the drawing, say so.",
    "extra": true
  },
  {
    "id": "loop",
    "sub": "Find the seam",
    "str": "In a separate copy, play [movement] three times in a row with no fade. Compare the last two positions with the first two. Check position, direction and speed across the join, including loose parts and background motion. Show me the join at normal speed and frame by frame. Avoid an extra hold from a duplicated endpoint.",
    "extra": true
  },
  {
    "id": "resume",
    "sub": "Pick up where we stopped",
    "str": "Open projects/my-short. Read brief.md and inspect film.js. Show me the frame the last note refers to. Tell me what’s approved, what still needs work and whether the saved file agrees with the note. Wait before changing anything.",
    "extra": true
  },
  {
    "id": "sequel",
    "sub": "Keep the character, change the story",
    "str": "Read the approved project at [path]. Preserve its silhouette, palette and one signature gesture. Suggest three new six-second situations with different endings. After I choose, create a fresh project folder and carry over only the reusable drawing functions and assets we need. Leave the first film untouched. Show the new key pose before animating.",
    "extra": true
  }
];
