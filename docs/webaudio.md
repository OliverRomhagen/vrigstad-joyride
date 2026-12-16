# Web Audio: the traps a game meets

What the game's sound code has to get right in the browser's [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API), for the player the audio plan proposes (`docs/plans/audio.md`): one audio context, sounds built from live nodes, and a few loops that follow the game. `webaudio-specialist` reviews against it. When in doubt, check MDN and the [spec](https://webaudio.github.io/web-audio-api/).

**Grades:** **[S]** sourced: read in the linked page, on 2026-12-05; **[J]** judgment; **[U]** unverified: believed, not yet checked against a source.

## The context

| | |
|---|---|
| A context made outside a user gesture starts `suspended` and makes no sound until `resume()` runs in one; one made in a `click` handler starts `running`. Make or resume it in the Start button's click ([best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices#autoplay_policy)). | **[S]** |
| `state` is `suspended`, `running`, `closed` or `interrupted`. iOS Safari moves it to `interrupted` when the user leaves the page, and it needs `resume()` when they come back. How `interrupted` is reached may differ between browsers ([`state`](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)). | **[S]** |
| Suspend the context when the tab is hidden (`visibilitychange`) and resume it when it shows: a hidden tab draws no frames, so a loop would keep sounding at its last values (the game itself doesn't pause there yet). | **[J]** |
| One context for the page. Making one per sound, or a new one after each pause, costs time and can hit a browser's limit on contexts. | **[J]** |
| `navigator.audioSession` lets a page say what kind of audio it makes (`auto`, `playback`, `transient`, `transient-solo`, `ambient`, `play-and-record`); it is experimental, with limited support ([`AudioSession/type`](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type)). | **[S]** |
| On iOS, Web Audio is silent while the ring/silent switch is set to silent, unless the page sets `navigator.audioSession.type = 'playback'` (Safari 16.4 and later). MDN doesn't say. Check on an iPhone before relying on it. | **[U]** |

## Changing a value over time

| | |
|---|---|
| Set parameters through the `AudioParam` methods when timing matters: a method's schedule overrides a later write to `.value` ([best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)). | **[S]** |
| `exponentialRampToValueAtTime` can't reach 0: the value must be positive, and 0 throws. Ramp to a small value (0.0001) and stop, or use `setTargetAtTime` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/exponentialRampToValueAtTime)). | **[S]** |
| `setTargetAtTime` approaches its target exponentially: after one time constant it is 63.2 % of the way there, after three 95 %, after five 99.3 % ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setTargetAtTime)). A game input that follows the car (throttle into a filter's cutoff) is a `setTargetAtTime` each frame with a time constant of a few tens of milliseconds, which smooths it for free. | **[S]** / **[J]** |
| Before scheduling a new ramp on a parameter, cancel what is still scheduled (`cancelScheduledValues`, or `cancelAndHoldAtTime` where supported), or the old ramp finishes on top of the new one. | **[J]** |
| A gain cut to 0 in one step clicks. Fade over 5 to 10 ms, then stop the source. | **[J]** |
| Schedule against `ctx.currentTime`, the audio clock, not the frame clock or `performance.now()`. | **[J]** |

## Sources and voices

| | |
|---|---|
| An oscillator or buffer source can be started only once: a second `start()` throws `InvalidStateError`, even after `stop()` ([`start()`](https://developer.mozilla.org/en-US/docs/Web/API/AudioScheduledSourceNode/start)). Each play makes new source nodes. | **[S]** |
| Source nodes are cheap to make; disconnect what has ended (`onended`) so the graph doesn't keep it. | **[J]** |
| A loop (the engine, the siren) builds its nodes once when it starts and only writes parameters each frame; nothing is created per frame. | **[J]** |
| `createPeriodicWave` normalises a custom wave to a peak of 1 unless it is given `{ disableNormalization: true }` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/createPeriodicWave)), so a gentle shape plays as loud as a steep one. Scale the harmonics yourself and turn normalising off when a wave's depth means something, such as an engine's per-cylinder pattern. | **[S]** / **[J]** |
| A waveform raised to a power around a band-limited jump (a sawtooth's reset) clicks once a cycle: the jump passes through 0 within a sample or two, so the power drops out there. Take the peak from a triangle's corner instead. | **[J]** |
| An oscillator that must stay in step with another (a pattern that repeats once per cam turn, against the firings) takes every wire that moves the other's pitch, its jitter included: one left out drifts off within seconds. | **[J]** |
| Waits in the sound code (ask again later, linger before stopping) are in seconds of real time, not frames: the game draws at 30 fps with its limit on and at 120 on some screens, and a wait in frames runs four times as long on one as on the other. | **[J]** |
| A looping noise buffer must run on across its wrap. Pink and brown noise are running sums: a buffer ends wherever its sum drifted and starts from near 0, so the loop jumps there, a tick in a low band once a loop under everything that plays it. Generate past the end and fade that continuation over the start (`src/game/audio/noise.ts`, #1416); tilting the whole buffer or matching averages leaves a jump or pushes the peak. | **[J]** |
| Web Audio has no voice limit of its own. The game keeps one: a budget per device, a priority per sound, and the lowest priority stopped first when it's full. | **[J]** |

## Space

| | |
|---|---|
| `PannerNode.panningModel` is `equalpower` by default, simple and efficient; `HRTF` gives higher-quality stereo by convolving with measured impulse responses ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode/panningModel)). It is costlier, and its gain is mostly on headphones. | **[S]** / **[J]** |
| three.js's `PositionalAudio` sets `panningModel = 'HRTF'` (`node_modules/three/src/audio/PositionalAudio.js`, `three` 0.187.0). Set it back to `equalpower`, or build the panner directly. | **[S]** |
| A positional loop past its maximum distance is stopped, not left playing at zero volume: a silent voice still costs. | **[J]** |

## Cost and testing

| | |
|---|---|
| A live synth runs on the audio thread for every voice, every block. Its cost on a phone is not known for this game: measure it on a real one (the plan's first ticket does). | **[J]** |
| Node has no Web Audio. Unit-test the patches (plain data), the voice budget and the priority order with a stub player; play the sound in a browser. | **[J]** |
| Headless Chromium in the smoke tests can run an `AudioContext`, but a test asserts on state in the test hook (a sound started, a voice count), never on what was heard. | **[J]** |
