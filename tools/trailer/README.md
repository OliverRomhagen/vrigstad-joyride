# Trailers

How the teaser and the release trailers are made, and what a new one must keep to. The commands are in the repo's README ("The teaser and poster").

## How it works

`capture.js` opens the built game in a headless Chrome per shot and drives it on a virtual clock (`rig.js`: `__step` moves the game one frame of 1/30 s). A shot is `{ name, n, setup }`: `setup` stages the game through the capture hook (`window.__G`, `src/game/capture-hook.ts`) and defines `window.__frame(i, n)`, which runs before every frame. `inpage.js` has the helpers (cameras, captions, subtitles, slow motion with `X.slow`). `X.mark(key, i)` records the frame something happens on, in `.work/meta.json`, for the score to hit. The score is synthesised in `audio-release.js` (release) or `audio.js` (teaser) with `synth.js`, and `encode.js` makes the mp4 and the gif. `CUT=release` picks `release-shots.js`.

## Rules for a release trailer

- **Outshine the last one.** Change the structure, not just the shots: an opening, a through-line, a device the last one didn't use. v0.2.0 was title, captions, montage; v0.3.0 opens cold in the street and follows one day, with the villagers' own lines as subtitles.
- **Every shot is a whole number of bars**: a multiple of 60 frames (120 BPM at 30 fps, a bar is 2 s), so every cut lands on a bar line. Check with `CUT=release node -e "require('./cut').forEach(s => s.len % 60 && console.log(s.name, s.len))"`.
- **No shot shorter than two bars (4 s)**, the version card and the fixes card aside: a line of text on black reads in one bar. A one-second shot reads as a flash, not a feature. A caption or tag stays up for the whole shot (`X.io(i, from, n - 2, …)`), not a window left from an older, shorter length. It goes early only when something takes its place: the next tag (`v10_melee` hands its tag to the notes'), or the picture going to black (`v05_drown` fades its tag out with the light, for the drowning card).
- **The music keeps one beat** from the first frame to the last. Each part starts on a bar, in step with the chords (`groove`'s `bar0`); only the hits follow the picture, on the frames the shots mark. Starting a groove on the frame something happens throws the beat off the cuts.
- **One tone through it.** Time of day in order (never back from dusk to noon); the stinger after the Discord card is the one exception, an after-the-credits scene that may go back to an earlier hour, as v0.3.0's goes from 23:00 to 21:00. One musical layer per act, and cut a shot that breaks the flow rather than keep it for completeness.
- **What's new is what it shows.** A shot that depends on an open PR is rendered from that PR's head with the trailer files copied in, and says so (`pr:` on the shot); name those shots when the trailer is handed over, as they go if the PR doesn't merge first.

## Traps

- **Models show only near you.** A car more than 120 m from the player, or past the nearest eight, is drawn as a box (`DETAIL_RANGE_M` in `src/game/render/vehicle-visuals.ts`), however near the trailer's camera is, and turns into its model in the middle of the shot when you come near. Keep the cars a shot shows within that of the player when it starts, as `v13_roadblock` does by starting 115 m from the block; the rig then waits for their models before the first frame (`modelsReady` in `rig.js`). Nothing loads during a setup, which steps the game without letting the page breathe.
- **Heights:** `G.hAt(x, z)` is the ground. On water use `G.waterLevelAt`, and for a car or a jetski its `mesh.position.y`; a camera at the wrong height ends up under the lake or inside a head.
- **Look at every shot** as a contact sheet of its frames before encoding, and at the encoded video sampled every few seconds: a camera that drifts off its subject passes every check.
- **Without Google Chrome**, set `CHROME` to Playwright's Chromium (README).
