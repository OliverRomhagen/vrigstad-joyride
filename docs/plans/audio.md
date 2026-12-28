# Audio: sounds as data, and a studio to build them

A proposal: three points are decided (see "Decided so far"), the rest is open. It says how the game could make most of
its sounds without audio files, and how a dev tool in the console could let anyone build and tune them. The tickets it
would become are drafted at the end.

## The idea in short

- **A sound is a small piece of plain data**, a _patch_: which waveforms and noise it is made of, how its loudness and
  pitch move over time, how it is filtered, and which values from the game drive it while it plays.
- **One player** turns a patch into Web Audio nodes when the sound starts. A synthesized sound has no audio file, so
  nothing to license or download, and it can follow the game live: the engine's pitch follows the car's speed.
- **Voices are a made-up language** that sounds Swedish without being it, synthesized like everything else (see
  "Voices"). The text on screen carries the meaning.
- **Recordings stay possible.** A recording would be one more kind of module, one that plays a file, so it goes
  through the same mix; it brings a loader and a `LICENSE` entry per file, and isn't part of the first ticket. The
  same slot would take a voice generated when the game is built, as the [game design plan](game-design.md) proposes
  for Radio Vrigstad's host and ads, or one arriving live from a model in the browser. Neither is designed here.
- **Everything is reachable from the console**, as the tunables and the time of day are: playing a sound, changing a
  knob, building a patch, saying a line. The studio's panel only runs those commands.
- **A studio in the console** edits the same patches the game plays. You build a board from modules and wires, a
  change is heard at once, in the game, and Copy gives the patch as code to paste into the repo.

The game makes no sound today. The only synthesis in the repo is the trailer's offline tool (`tools/trailer/synth.js`),
which writes WAV files from functions; its timbres (it has a siren) are worth borrowing, its shape isn't reusable.

## Why our own format

Every existing effect generator looked at (sfxr, jsfxr, ZzFX, bfxr2, rFXGen) computes a finished clip and then plays
it. That is right for a coin pickup and wrong for an engine: a clip can't change while it plays. Reading the game's
code for what needs a sound gives these requirements, and a fixed sfxr-style list of knobs fails the ones marked ✗:

| A patch must be able to say | Needed by | sfxr-style list |
|---|---|---|
| Several layers, each an oscillator or noise with its own gain | crash (burst + thump + glass), engine | ✗ |
| An envelope on gain, and on pitch or filter cutoff | every one-shot | partly |
| A filter per layer: type, cutoff, resonance | engine, crash, wind | one, fixed |
| A slow oscillator (LFO) routed to pitch, gain or cutoff | siren's two tones, a damaged engine's wobble | vibrato only |
| **A value bound to a named game input, through a curve** | engine (speed, throttle, damage), skid (slip) | ✗ |
| Random ranges per value, rolled each play | crash, footsteps | one global |
| Loop or one-shot, with a release when a loop stops | engine, siren, skid | ✗ |
| A start delay per layer | glass after the crash | ✗ |
| Variants that override a base patch | five engines from one | ✗ |
| Mix data: bus, gain, 3D or flat, distances, voice limit, cooldown, priority | all | ✗ |

So: our own format with live nodes, using sfxr's and ZzFX's words for the knobs (attack, sustain, release, slide,
vibrato) so their presets can be ported by hand.

### A patch is a board: modules and wires

A fixed list of layers, each with one filter and one LFO, would cover the table above and stop there: the first sound
that needs two filters in a row, or one LFO slowing another, would need the format changed. So a patch is a small
graph instead, the way a modular synth is a board of modules joined by cables:

- **A module** is one box that makes or shapes a signal: an oscillator, noise, a filter, a gain, an envelope, an LFO,
  a delay, a distortion, a game input, the output.
- **A wire** joins one module's output to another module's input, or to one of its knobs. An LFO wired to an
  oscillator's frequency is vibrato; wired to a gain it is tremolo; a game input wired to a filter's cutoff is the
  engine opening up with throttle.

This is what Web Audio is underneath, so the player stays thin, and anything can be chained to anything.

**Module kinds are a registry**, like commands and tunables. A kind declares its knobs the way a tunable is declared
(a unit, a range, a line of help) and its inputs and outputs; the audio code has a builder for it. The studio draws a
module from that declaration, so a new kind gets its knobs, its wiring and its `sound` commands without any studio
code, and a plugin can add a kind of its own. Bit crush, duty sweep and phaser would arrive that way later, as kinds
built on an AudioWorklet.

A sketch, to show the size of it, not to fix the names:

```ts
export const BUS = { ENGINE: 'engine', EFFECTS: 'effects', VOICE: 'voice', AMBIENCE: 'ambience', UI: 'ui' } as const;
export const KIND = { OSCILLATOR: 'oscillator', NOISE: 'noise', FILTER: 'filter', LFO: 'lfo', INPUT: 'input' /* … */ } as const;
export const WAVE = { SINE: 'sine', TRIANGLE: 'triangle', SAW: 'sawtooth', SQUARE: 'square' } as const;
export const FILTER = { LOWPASS: 'lowpass', HIGHPASS: 'highpass', BANDPASS: 'bandpass' } as const;
export const CURVE = { LINEAR: 'linear', EXPONENTIAL: 'exponential' } as const;
export const GAME_INPUT = { REVS: 'revs', THROTTLE: 'throttle', SPEED: 'speed', DAMAGE: 'damage' } as const;
/** the knobs a wire can end at; the values are the names typed in the console */
export const KNOB = { FREQUENCY_HZ: 'frequency-hz', CUTOFF_HZ: 'cutoff-hz', GAIN: 'gain' /* … */ } as const;
/** where every patch ends: its bus */
export const OUT = 'out';

interface Patch {
  /** another patch's id: this one starts as a copy of it, and its `modules` and `mix` override knob by knob */
  base?: string;
  /** id → module: a union by `kind`, so each kind has exactly its own knobs and the compiler checks them */
  modules: Record<string, Module>;
  /** a module's output into another module's signal input, or into one of its knobs when `knob` is given;
   *  `OUT` is always there and isn't listed in `modules` */
  wires: { from: string; to: string; knob?: Knob }[];
  /** a loop holds its envelopes open until it is stopped, then lets them release; a one-shot runs them once */
  isLoop: boolean;
  /** share of a knob's value that is rolled per play: { module: 'thump', knob: KNOB.FREQUENCY_HZ, share: 0.15 };
   *  entries with the same `group` share one roll */
  variation?: { module: string; knob: Knob; share: number; group?: string }[];
  /** plain-language sliders over several knobs, for the studio: { label: 'idle pitch', help, group,
   *  targets: [{ module: 'revs', knob: KNOB.TO_MIN, from: 18, to: 45 }] } */
  controls?: { label: string; help?: string; group?: string; targets: { module: string; knob: Knob; from: number; to: number }[] }[];
  mix: {
    bus: Bus;
    gainDb: number;
    positional: boolean;
    referenceM?: number;
    maxM?: number;
    maxVoices: number;
    cooldownS?: number;
    /** its tier when the voices run out: warning, reward, own-action, world or ambient (PRIORITY) */
    priority: Priority;
  };
}

// a siren: an LFO switches a square oscillator between two tones
// `definePatch` returns the patch as it is, and makes TypeScript check each wire against this patch's own modules
const siren = definePatch({
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 760 },
    // an LFO's depth is in the unit of the knob it is wired to: here Hz, so 650 to 870 Hz
    swing: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 1.1, depth: 110 },
    band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200 },
  },
  wires: [
    { from: 'swing', to: 'tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'tone', to: 'band' },
    { from: 'band', to: OUT },
  ],
  isLoop: true,
  mix: { bus: BUS.EFFECTS, gainDb: -6, positional: true, referenceM: 15, maxM: 400, maxVoices: 3, priority: PRIORITY.WARNING },
});

// the part of an engine that opens up with throttle: a game input is a module too, with the range it maps to
const engineLoad = {
  throttle: { kind: KIND.INPUT, input: GAME_INPUT.THROTTLE, toMin: 300, toMax: 2500, curve: CURVE.LINEAR, smoothS: 0.05 },
  load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 300 },
  // wires: { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ }
};
```

What the sketch settles and what it leaves:

- **A value from the game is an `input` module.** It names the input (`revs`, `throttle`, `damage`), the range it maps
  to, a curve and a smoothing time. The wiring writes the inputs each frame; a patch can't read anything it isn't
  given.
- **Timing lives in the envelope kind:** attack, sustain, release and a start delay, so glass can come 300 ms after
  the crash.
- **An octave down** is an oscillator's `ratio` knob (0.5) on the frequency it is wired to. More arithmetic than
  that would be a kind of its own.
- **Bussing inside a patch needs nothing extra.** Any number of wires can end at the same module, and Web Audio adds
  them together: three oscillators into one filter is a bus. One module can feed several others.
- **Side-chaining is a wire to a knob:** one signal steering another's gain or cutoff. A `follower` kind, which turns
  a signal's loudness into a control value, would let one part of a patch duck another.
- **Feedback goes through a delay.** Web Audio allows a loop in the graph only with a delay in it, so an output wired
  back to an earlier module through a `delay` module gives echo, comb filters and plucked strings. A loop without one
  is refused when the patch is registered, and so is one through a delay that mixes in its dry sound, which closes
  the loop beside it. The `delay` kind keeps a feedback loop of its own, so most sounds need no
  wired loop: a few milliseconds ring as a comb (an exhaust pipe, a panel's metal), a tenth of a second is a slapback
  off a house. Nothing under about 3 ms is heard, as Web Audio makes a delay in a loop at least one 128-sample block.
- **Grit is a `shaper`**, a waveshaper whose drive rounds the loud parts off; at drive 0 it is a clean clip at ±1.
  Random hits (a crumple, droplets, birdsong in phrases) come from noise through it: a slow rumble, driven past the
  clip and raised to a power (the same signal wired into a gain and into its gain knob squares it), opens a gain
  now and then.
- **A sound carries its own controls:** a few plain-language sliders, each moving several knobs between two values,
  with a line of help and a group. The player ignores them; the studio shows them first, and they travel with the
  sound when it is copied, saved or shared.
- **A module has one signal input** in the first version, so a wire's target is either a module or one of its knobs.
  That only limits a kind that treats two inputs differently (a ring modulator, a crossfader), which would need a
  third form, left open.
- **A mix bus is a board too.** Each bus (engine, effects, voice) is built from the same modules, so it can carry a
  filter or a reverb that every patch on it shares, and one bus can duck another: voices over the engine, or the
  whole world muffled inside a safehouse. Not in the first ticket, which has plain buses, but the format shouldn't
  rule it out.
- **Names:** no fixed set is a bare string: kinds, waves, filter types, curves and game inputs are `as const` maps.
  A knob is an ordinary camelCase property (`frequencyHz`), and where a wire or a variation names one it is a
  constant (`KNOB.FREQUENCY_HZ`), as is the patch's end (`OUT`). The dotted path `tone.frequency-hz` exists only where
  someone types it, in the console and the tunables, as `topSpeed` is `top-speed` for the cars.
- **One kind of string remains:** the module names a patch's author picks (`tone`, `swing`). They are made up per
  patch, like variable names, so no shared map can list them. `definePatch` makes the compiler check them all the
  same: a wire to a module the patch doesn't have fails the typecheck. A patch built in the studio or loaded from a
  link is checked the same way when it is registered.

## How the engine would work

The sim has speed and throttle but no engine revs, so the patch's inputs are derived in the wiring:

- **Pretend revs.** Revs climb with speed inside a gear and drop at each "gear change" (three steps over the car's
  top speed). That rise and drop is most of what makes it read as a car.
- **Tone.** Two detuned sawtooths and a square an octave down, about 45 Hz at idle to 180 Hz, following the revs
  (one `input` module mapped to that range, wired to all three; the square has a `ratio` of 0.5).
- **Load.** A low-pass filter that opens with throttle (300 to 2500 Hz): foot down is bright, coasting is muffled.
- **Air.** Filtered noise whose gain follows speed, for wind and tyres.
- **Damage.** A 25 Hz wobble in loudness whose depth grows with damage.

The five car types are the same patch with different numbers. The nearest three other cars, traffic and the police,
play the same patch as the car you drive, on the world tier and a few at once (`src/game/audio/other-cars.ts`, #1181);
a cheaper variant for them waits on measuring the cost on a phone (#1406). Each frame the game only writes a handful
of numbers.

**As built** (`src/game/sim/sounds/engine.ts`, `revs.ts`, `src/game/audio/engine-sound.ts`): the recipe is the one
tuned in the studio's prototype, which went further than the sketch above (chopped combustion noise, an exhaust pipe,
at first a crackle on lift-off, removed after a playtest heard it as digital distortion), and its tone is no longer
sawtooth waves, which sounded like a synthesizer: each firing is one short bang (a triangle's corner raised to the
eighth power), and resonances for the exhaust, the block and the rasp ring with it. Each car **model** has its own
voice from research on its real engine (#1415): idle and top pitch, roughness and brightness, and its cylinder count,
a firing pattern a cam turn (a cross-plane V8's banks), its own pipe, block and rasp bands, and a diesel's knock where
it has one. Most models also have a sharper bang (the sixteenth power, its spectrum reaching twice as high) and a louder rasp, which put their character in 150 to 2000 Hz, where an ear tells engines apart and a phone plays; with the eighth power alone all eight sat under 150 Hz and a playtest heard them as one engine (#1416). The Impala's banks also fire unevenly, its gallop. Each firing varies a little in loudness and timing at random, as no real engine fires twice alike. The
revs come from three gears with a margin before a change down, and the throttle alone lifts them a little at a
standstill. Top gear ends at a cruise, four fifths of the rev range, not the limiter, since players drive flat
out. The car you drive sounds from where it is ("Space", below). The recipe's `passing` option makes a darker,
quieter copy of a car's own engine for the nearest other cars, which #1181 plays. One
engine is 75 Web Audio nodes and took about 3 % of one core of a 2020s laptop, rendered offline.

This is not how big games do it: they play recordings of real engines, sliced and matched to the revs. Synthesis suits
a stylized game and costs no assets. **Its cost on a phone is not known**: Google's Racer tried a live engine synth in
2013 and shipped recorded loops instead, because phones of the time couldn't afford it. Measuring it on a phone is part
of the first ticket, and three recorded loops are the fallback.

## Voices: a made-up language

People in the game speak a jabber that reminds you of Swedish, the way the Minions, the Sims and the villagers of
Animal Crossing speak theirs. The voice carries mood and character; the Swedish line on screen carries the meaning,
which #132 asks for anyway. It settles how voice lines are made: no recordings, no licences, no real person's voice,
and it works for any line, also one written later. The [style and tone draft](style-and-tone.md)'s "people speak
Swedish" is that written line, which the `writer` agent writes; the jabber is only what it sounds like.

- **The sound.** A buzzy tone through filters that jump between vowel shapes, one per syllable, with short bursts of
  noise as consonants. That needs one new kind of module, a vowel filter.
- **Why it sounds Swedish.** Mostly the melody: the two-peak word accent that makes Swedish sing, long and short
  syllables, and the vowel shapes of å, ä and ö.
- **Driven by the real line.** The syllables and rhythm are taken from the written Swedish text, so a long line
  sounds long and a shout sounds like one. The same text always gives the same jabber.
- **A voice per character.** One patch, with a pitch, a speed and a roughness per person, as the cars share an engine.
- **A small sequencer** turns a line into timed syllables that play the patch. It is the piece music would need too.
- **From the console:** `sound say <voice> <line>` speaks any line in any voice, and a voice's numbers are tunables.

The risk is that it grates. It needs tuning by ear, short lines, a cooldown per speaker, and its own volume setting.
None of it is built or heard yet. It would be a ticket of its own, under #132, after the first one.

## Where the code goes

| Piece | Where | Why |
|---|---|---|
| Patches and their types | `src/game/sim/sounds/` | Plain data: unit-tested in Node, copied over a network, edited by commands |
| The player (Web Audio) | `src/game/audio/`, a **new zone** | ARCHITECTURE.md already plans the folder, but under today's rules a new folder in `src/game/` is sim code, where `AudioContext` is banned. It needs its own zone: may import sim and world, not page code, like render |
| What triggers a one-shot | a listener on a sim event | ARCHITECTURE.md's example: the sim says a star was added, and audio plays a siren. No call from gameplay code |
| What drives a loop | a read of sim state each frame | As render reads it: the engine loop reads the car's speed and throttle. ARCHITECTURE.md only says audio "reacts to sim events", so this adds to it, and that line would be updated |
| The studio panel | a page module, loaded with `import()` behind a lab flag | A panel in the [panels plan](panels.md): it registers late, as a lab's panel does, and the host decides where it shows |

Rules the player follows from the first sound:

- The audio context is made on the Start button (browsers need a gesture), suspended when the tab is hidden, and
  resumed on iOS's `interrupted` state.
- Buses (engine, effects, voice, ambience, UI) into a master with a limiter.
- A voice budget (a first guess: 16 on desktop, 8 on phones). When full, the voice with the lowest priority stops.
  Among equals a one-shot goes before a loop, then the most distant: a playing loop never gives way to a new sound of
  its own tier, and a new loop takes a one-shot's voice of its tier, since a loop cut off is a gap everyone hears. A
  loop that is fading out counts as a one-shot. The siren has the highest priority of the world's sounds, so it is the
  last to go.
- A loop past its maximum distance is stopped, not muted. The siren's is 400 m, well past the 170 m it takes to evade.
- Variation uses its own `makeRnd` stream: it is cosmetic and must not shift gameplay rolls.
- Positional sound uses a `PannerNode` with equal-power panning, not the costlier HRTF model that three.js's
  `PositionalAudio` picks by default (it sets `panningModel = 'HRTF'` in r187; see `docs/webaudio.md`).

## Space

A sound with nothing round it plays inside the listener's head: the first engine did, and a detuned copy of its tone
made that worse, a chorus with no place it came from. A full acoustic simulation is not the answer, and big games
don't run one either. Each sound gets a few cheap numbers, most of which the map already holds:

| What | From | State |
|---|---|---|
| Surroundings: the sound comes back off the nearest house on either side, later the farther the wall, quieter, duller, and from that side; nothing comes back in a field | The building outlines (`src/world/walls.ts`), asked a few times a second where you stand, as the camera sees you | Built: `src/game/audio/space.ts`, one stage for all the world's buses; the menus stay dry. `?space=off` plays without it, to compare |
| Position: a sound comes from its car, its bell, its cat | The thing's place and the camera's | Built: `src/game/audio/place.ts`. The camera is the ears, and a sound played at a place gets a panner. The engine of the car you drive is the first, from under its bonnet, and the nearest three other cars' from under theirs (#1181). `?place=off` plays everything flat, to compare, and `?place=hrtf` tries the head's panner |
| Distance: quieter, and duller as the air takes the highs | The same | Quieter is built, past the patch's `referenceM`: half at twice the distance. Duller is not: #1138 |
| Inside or outside: a cabin muffles and adds its own resonance | The cockpit view, a safehouse | The car's cabin is built: `src/game/audio/cabin.ts`, one stage ahead of the echoes. From the driver's seat the world is duller, a little quieter, and the body booms low, and the houses' echoes are fainter. A safehouse is not built |
| Speed: wind and tyres rise with it; a car passing changes pitch | The cars' speeds | Wind and tyres are in the engine; the pitch change is not built |

Left out on purpose: air temperature and humidity, which change very little; rain will matter once the weather
changes (#981). Under a bridge, in the woods and between tall walls the two nearest walls say too little: a count of
what is near, and a short tail, would be the next step.

## Tyres

The tyres of the car you drive squeal as they slide (`src/game/sim/sounds/tyres.ts`, `src/game/audio/tyre-sound.ts`):
sideways in a drift, under the brake from speed, and in a burnout, the throttle down against the brake at a standstill.
One number, how hard they slide, sets how loud it is, and the hardest slides add a thin screech on top that swells in
after the squeal. The speed sets its pitch, and in a burnout the spinning wheels do. The sound is noise through narrow bands, not a
tone: a squeal that wanders, as rubber does. It starts as the slide does and dies away as the tyres grip, so it holds
no voice while they do. It is heard from the rear wheels. In water there is none.

Only a hard top sings. What the rear wheels slide on picks the sound (`tyreGround`): asphalt, concrete and paving
squeal; on gravel and dirt the slide is a low scrub and a spray of stones, its loudness stuttering as they give way;
on grass it is a soft swish with no grain. A change of ground blends over a tenth of a second.

The nearest three other cars' tyres squeal too, as they slide (#1181). Not built: skid marks to go with them.

## Music

Built (#1749): the foundation, with no music in the game yet; the shooting gallery brings the first piece.

- **A piece is data** (`src/game/sim/sounds/music.ts`): a tempo, a swing, bars of beats, voices that name instruments,
  tracks of `[beat, midi or null, beats, velocity?]` notes that loop, and stings, phrases played once. A track plays one
  note at a time: a note ends where the track's next note or rest starts. `notesBetween` says what starts in a span of
  beats, with the loop and the swing applied; `pieceProblems` checks a piece against the sounds.
- **An instrument is a patch** (`src/game/sim/sounds/instruments.ts`), a loop with two inputs the music sets ahead on
  the audio clock: `note`, the pitch as a share of the piano's keys, and `gate`, the note's loudness while it sounds.
  Each track holds one voice for the whole piece: a note is the gate shutting in 5 ms, the pitch stepping while it is
  shut, and the gate opening in 5 ms, so a note costs no nodes.
- **One slot** (`src/game/audio/music.ts`): `play(piece, owner)`, `stop(owner)`, `sting(piece, name)`,
  `setTempo(bpm)`. The last to ask plays; `stop` stops only its owner's; a sting plays out and leaves the slot empty. A
  timer every 25 ms sets the notes due in the next 100 ms; a tempo change lands on the next bar not yet set. Where the
  timer stalls while the clock runs on, the notes it missed are dropped and the piece goes on from now.
- **Its own pool and bus.** The music's voices are outside the sounds' budget (`MUSIC_VOICES`: 6, 4 on a phone), so it
  never takes a sound's voice. The music bus goes straight to the master through a loudspeaker's band (250 Hz to
  5 kHz), past the cabin and the houses' echo, at the Music setting (`?music=`, 0.6 by default). Its level is meant to
  sit 6 to 8 LU under the one-shots: a guess (−7 dB on the instruments) until it is measured.
- **From the console:** `music play scale`, `music tempo 160`, `music sting scale end`, `music stop` (`scale` is a
  check that it plays, not part of the game). The test hook's `sound.music` gives the piece, its sting and its bar.

Not built: `sound:measure` can't render a piece yet, so a piece is measured only as its instruments' held notes.

## Sound families

Sounds with the same job share their character, so a player hears what kind of thing happened before working out
which one. Interface research calls these earcon families (Blattner, Sumikawa and Greenberg, 1989); a phone's
connect and disconnect sounds are one. The guideline, proposed by the `sound-designer` agent after the menu's three
sounds turned out to work this way:

- **Sounds with the same function are one family.** A family shares its source (the recipe), its attack, its length
  class, its pitch region and its bus.
- **Members differ in at most a few named things, and each difference means something:** contour for direction (up is
  on, yes, gained; down is off, no, lost), length and low end for weight, brightness for urgency, count for amount.
- **Two families never share a source.**
- **A sound must say which member it is when heard alone**, not only beside its sibling. People compare two pitches
  well and name a single one badly, so on and off differ in contour, inside the sound, not only in pitch.
- **Per-play variation stays well under the gap between members**, and is 0 where pitch tells them apart.
- **A sound with two jobs has one owner**, chosen by what the player needs to know first, and borrows one trait,
  usually contour, from the other: a trisslott win is a money sound with the rising contour of a yes.

The guideline is the default, and a sound may break it for a reason, written in a comment beside the sound:

- **A sound that must cut through everything**, such as the siren: an alarm works because it sounds like nothing
  around it. It can still be the root of its own family, as the siren's two tones are for the wanted level.
- **A sound that copies a real thing** follows the thing, not its family: a car horn, a cat, the kiosk's bell.
- **A rare moment or a joke**, such as a trisslott jackpot or something hidden: the surprise is that it sounds like
  nothing else in the game. Rare is the condition: a sound heard often goes in a family.
- **Music and the radio**, which answer to the music, not to a function.

In the data a family is one recipe function with a typed set of its differences, as the menu's `press` is in
`src/game/sim/sounds/library.ts`: the type is the family's contract. Its cost is that a built patch no longer knows its
family, so `sound copy` gives a flat patch and tuning one member leaves the others behind. The `base` field sketched
above would carry that as data; it waits until a variant has to be built in the studio or read from a link.

The families proposed for the game. Only the first exists; the rest are a starting point for the tickets under #12:

| Family | What its sounds share |
|---|---|
| Menu presses | A tick of noise and a short tone bending into place, under 50 ms, flat, on the UI bus. Built: `click`, `toggle-on`, `toggle-off` |
| Outcomes (bought, refused, can't afford) | Two clean notes, 100 to 200 ms: up is yes, a repeated note is no |
| Money (kiosk, trisslott, fines) | Bell-like metallic partials; more coins for more money |
| Wanted level and police | The siren's two tones as a motif: a star added is that interval as a sting, evading resolves it downward, *Gripen!* closes it |
| Vehicles | The one engine patch, a step louder and rougher for each exhaust a car wears (`src/game/sim/sounds/exhaust.ts`); doors and horn share a metal-body ring |
| Impacts (crash, paintball, props) | A noise burst and a thump; length and low end grow with mass |
| Living things (voices, cats) | The vowel-filter source, used by nothing else |
| Footsteps | A heel and its toe of pink noise in the 165 to 240 Hz a phone plays, a few ms of the sole's snap above 1.8 kHz, and what the ground adds (gravel's grains and the drips of wading on a random gate, grass brushing the shoe, water pushed aside, a car's hollow comb); as hard as your pace against the fastest you can go there; a landing both feet at 220 Hz. Lowest tier, at the feet, on the effects bus. Built: `step-hard`, `step-gravel`, `step-grass`, `step-metal`, `step-water`, `step-land` in `src/game/sim/sounds/steps.ts` |
| Places | Soft noise beds with no hard attacks, flat, on the ambience bus, as loud as how much of the place is around you (`src/world/surroundings.ts`). Built: `ambience-forest` (birds, busiest at dawn, and leaves), `ambience-lake` (lapping), `ambience-wind` (over open ground, sheltered by houses and trees) in `src/game/sim/sounds/ambience.ts` |

## Making a sound

The drift's mini-turbo (#1186) took seven rounds of listening, each from a guess at numbers nobody had heard, and
ended at an acceptable start, not at right: no sound in the game is there yet, and each still needs tuning by ear.
What follows doesn't make a sound right. It settles before anyone listens what those rounds settled by ear, so the
listening goes to what only an ear can judge. Do these first:

1. **Ask what a reference stands for.** "Like Mario Kart" meant a sound of its own for each level of the boost, not
   arcade blips: the chime that came of reading it literally was rejected. When someone names a game or a film, ask
   which part of it they mean before shaping anything. Without one, a car is a real car, as in GTA: its own engine and
   exhaust doing something more, subtle, not a cue laid over it.
2. **Prefer the sound's own source.** A boost heard as the engine opening up, and a spark as the engine's own crackle,
   belong to the car; a separate effect on top reads as a sample. Reach for an input on the engine (as `boost` and
   `kick`) before a new patch, and keep a new patch in the same exhaust (the engine's pipe and boom bands). A one-shot
   beside a loop, at the loop's loudness and in its band, is lost under it: the boost's low whoff was, until the boom
   became the engine's own `kick` (#1416).
3. **Measure before anyone listens.** `pnpm run sound:measure <id>[:input=share,…] …` (`tools/measure-sounds.mjs`)
   renders sounds as the game builds them and prints, for each, its loudness in the game and its level in five bands.
   Put the new sound beside whatever plays at the same moment, at the inputs of that moment, and compare band by band:
   - anything a phone should hear needs energy from 150 Hz up: a phone plays little below that;
   - a sound with nothing above about 1 kHz and no sharp front reads as muffled, however loud it measures: the first
     turbo sounds had their whole energy under 500 Hz, and were;
   - a sound sharing its band with a louder one is covered there: aim a few dB under the loudest thing in its band
     at that moment (the drift's backfire crack sits about 6 dB under the tyre squeal above 2 kHz), not under the
     whole mix;
   - low end over the engine's own, held for half a second, booms on headphones.

   A short hit measures lower than it sounds: a 15 ms crack averaged over its 0.3 s reads about 15 dB under its peak.
   Measure a part on its own before keeping it or tuning it: halving the whoff's low sines changed nothing that
   measured, so they had never been heard.
4. **Look for lookalikes in the library.** A new sound with another's numbers is heard as that one: the first spark
   backfire had exactly the knock-down's thud (brown noise at 200 Hz, q 0.9, 0.12 s) and would have said "you hit
   someone" in every drift through Torget. `git grep` its main band and length in `src/game/sim/sounds/`.
5. **Change what the person asked, and say what else moved.** Every change that reaches other sounds (a new engine
   input, a level on a shared bus) is named when the sound is handed over, so the next listen judges the right thing.
6. **No grit on what plays all the time.** A waveshaper on a loop (the engine's grit, at a drive of only 0.06) holds
   its loudest peaks flat, and with peaks that vary at random, as the firings do, a player hears that now and then as
   a digital crackle. Get the overtones from the source instead: the bangs' shape, a rasp band, a pipe. A shaper also
   adds level, so when one comes out, measure and keep the loudness with plain gain.
7. **An input set each frame needs a glide of a frame or more.** The game writes inputs once a frame, 17 to 33 ms
   apart. A short `smoothS` (0.01 gives a 5 ms glide) reaches each value and waits, so a quick fall steps at the
   frame rate and flutters. Give anything that moves fast, such as the boost's kick, about 0.06, and a straight fall
   that the glide rounds off.
8. **Pitch carries character only so high.** Firings past about 150 Hz run together into one even tone: a V8 scaled
   from its real redline reached 200 Hz and a playtest heard an F1 car, not a burble. Players drive flat out, so the
   top of the range is what they hear most: keep it where the character survives (#1415).
9. **A V8's gallop is in its timing, not its level.** Two banks that differ only in loudness are heard as a tremolo,
   a volume that wobbles. Firing the loud bank a little early and the quiet one as late (`bankTiming: 0.14` on the
   Impala) spaces the bangs unevenly, and that is the gallop (#1416).
10. **Another car must be nearly as loud as yours to be heard beside it.** Your engine is under the camera, and a car
    passing beside you is about 10 m off, so it loses level on the way. Played 6 dB under yours, a passing engine sat
    10 to 11 dB under it in the 150 to 500 Hz they share, and was lost; 3 dB under puts it about 7 dB under: heard,
    still a step behind the car you drive (#1417).
11. **A loop is let go with the inputs it last had.** Stopping a voice runs its release but sends it nothing more, so
    an input that sets a mode holds through the whole fall: a siren yelping when its car dropped out would warble an
    octave down its wind-down. Set such an input back to its resting value just before letting the voice go, in the same
    frame, since stopping doesn't cancel an input's glide (`siren-sound.ts`, #1426).
12. **A sound in the world has no echo of its own.** The houses already answer every placed sound (`space.ts`), so a
    delay in the patch doubles them in town and adds an echo in open fields, where nothing comes back. Keep a delay
    for what the thing itself does: an exhaust's pipe, a bell's ring.
13. **Doppler comes from how things move, not from the camera.** How fast the distance to the camera changes moves
    when the player looks around, and would bend the pitch with it. Take the source's own velocity and the player's
    along the line between them (`approachShare` in `siren.ts`).
14. **A release is heard as much shorter than its number.** When a voice is stopped, each envelope falls with a time
    constant of a fifth of its release, and the whole voice fades in a quarter of its longest one, so the two fades
    multiply: the siren's first 1.4 s wind-down was 20 dB down in about 0.4 s. Work out a slide meant to be heard
    from those time constants (`stop` in `voice.ts`), not from the release itself.
15. **A bed needs real silence between its events.** Noise gated by a quick rumble that is clipped but never lets the
    gate shut sounds like snow being packed by your ear: the lake's laps, opened between half and all of their level a
    few times a second, were heard just so. Water, birds and gusts come and go; make the gaps truly quiet (a wave's
    swell squared, sets from two slow swells multiplied), and set the level by an event's top, which in a pulsed bed
    sits well over its average: the rebuilt lake's waves peak about 14 dB over it.
16. **Measure a sound with gaps over as long as its pattern.** `sound:measure` renders a loop for 1.2 s, which says
    nothing about a bed whose waves or phrases come every few seconds: the lake's first rebuild measured silent there,
    from a gate that was shut for that second. It renders an ambience bed for 60 s, a full turn of its slowest swell;
    for any other loop with gaps, render its whole pattern with `--seconds N` (`pnpm run sound:measure --seconds 30
    <id>`), which sets every loop in the run. The table's `s` column shows the length each was measured over.

## The studio

The studio is where you build your own board: add modules, wire them, turn their knobs, and hear the result in the
game. Because a patch already is a board, each step below is a new way to see and edit the same data, and none of
them changes the format.

1. **Commands.** Built so far: `sound list`, `play`, `show`, `set`, `copy` and `reset`; adding modules and wires,
   the knobs in the tunables registry and `sound on <command>` are still to come. The full set:
   `sound list`, `sound play <id>`, `sound set <id> <knob> <value>`, `sound add <id> <kind>`,
   `sound wire <id> <from> <to>`, `sound copy <id>`, `sound reset`. The split is the one the weapon lab (#511)
   plans: a patch's numeric knobs also go in the tunables registry (`tune set sound.siren.tone.frequency-hz 800`), so
   `?tune=` and a tunables panel reach them for free, and the `sound` commands add what the registry can't hold, which
   is building: modules, wires, wave types. This works in today's console.
2. **The rack.** A panel that lists a patch's modules as boxes, each drawn from its kind's declaration: its knobs as
   sliders, and beside each knob and input a "from" picker that makes a wire. Add a module from the list of kinds,
   remove one, reorder. Play repeats the sound; for a loop, sliders stand in for the game inputs (speed, throttle), or
   it follows the car you are driving. Every action runs a `sound` command with source `panel`, so a typed line and a
   slider do the same thing. Copy gives the patch as code. It is a panel as the [panels plan](panels.md) defines
   one: it doesn't know where it is shown, so it floats in a window on desktop by default, or sits as a tab in the
   docked drawer, the phone's only host once something can open a panel by touch. The game keeps running behind it, so the engine can be heard while you drive.
3. **The board.** The same modules laid out freely, with cables you drag between them, and a scope on any cable.
   This is the modular-synth view, and the one that makes long chains readable.

Easy to start with comes from what every effect generator does, sitting on top rather than shaping the format:
**starting boards** per kind of sound (hit, blip, engine, siren), **randomize**, and **mutate** (a small nudge of the
current knobs), with a lock per knob so a mutate keeps what you like. Someone new starts from a board and nudges it;
nothing stops them from opening it up and rewiring it.

Music is a different tool (it needs a sequencer and timing): see "Music" above.

## What it sets the shape of, and what it waits for

This would be the first sound format, the first audio module, among the first event listeners and one of the first
panels over the game. Others will copy what it does. The part most likely to be copied is the module-kind registry: a
declared kind that the tool draws itself from is the same idea the weapon lab's characteristics (#511) and the cars'
tune panel (#788, for #277) reach for, and whichever lands first should be built so the others can share it.

What is shared is an extension of what the tunables already have, not a new abstraction. A tunable declares a number
with a unit, a range and a line of help. That description grows to cover a choice from a fixed set (a wave, a filter
type), and later an on/off; a module kind declares its knobs with it, and a panel needs one piece of code that draws a
control from a description, whoever declared it. The cars' tune panel in #788 (open) is the first of these panels;
once the hosts exist it registers as one, and the rack follows it the same way. It draws a slider for each tunable
from its unit, range and help, for numbers only, so the rack grows that to choices rather than drawing its own. A
general registry of "kinds" for sounds, weapons and tunables alike is not proposed: they store different things, and with one user its shape would be a guess. If the weapon lab ends up
declaring kinds the way sounds do, the common part is extracted then, with two real cases to fit.

- **The event bus isn't built** (#367). The engine and a menu click don't need it: one reads state, the other is page
  code. The crash, the siren's start and stop, and the star sounds do. Proposed: the first slice ships without them,
  and they arrive as the bus's first listeners.
- **Nothing can host a panel yet.** The [panels plan](panels.md) (merged as a proposal in #820) lists the studio's
  rack among its panels and builds first: the input store (#335), then the floating host with the console in it
  (#386), then the docked drawer, and the rack registers after those. The studio's commands don't wait; its
  panel does.
- **Weapon sounds** (#512) already ask for synthesized sounds and a voice cap. They would use this format instead of
  making their own.

## Tickets this would become

All would be sub-issues of #12 "Audio events".

### 1. Sounds are data that one player turns into Web Audio

Type Task, `scope:audio`, `prio:mid`. Blocks #130, #131 and #512.

- **Problem:** the game is silent, and the tickets under #12 each need a mix and a way to describe a sound.
- **Proposal:** the patch format (modules and wires), the registry of module kinds with the first handful
  (oscillator, noise, gain, filter, envelope, LFO, game input), the player, where it sits in the architecture checks
  (its own zone, decided below), buses, limiter, voice budget, the unlock on Start, a mute and volume setting, and the `sound`
  commands. Two sounds prove it: a menu click (one-shot, flat) and the player's engine (a loop driven by speed and
  throttle). The engine is the first "done when" line of #130, which keeps the horn, the doors, the crash and the
  siren.
- **Done when:**
  - both sounds play on desktop and a phone, and stop when the tab is hidden;
  - a patch can be changed with `sound set`, heard at once, and `sound copy` gives it as code;
  - the patch types, the voice budget and the priority order have unit tests (the budget with a stub player, since
    two sounds can't fill it);
  - the engine's cost on a mid-range phone is measured and written in the PR, with the decision to keep it or fall
    back to recorded loops (which would bring the recording kind into this ticket);
  - muting works, and with sound off nothing is created;
  - `pnpm run check` passes with the player in its own zone.
- **Not in it:** crash and siren (they wait for #367), voices, recordings, the panel, music.

### 2. Crashes and sirens are heard, as listeners on game events

Not a new ticket: this is the rest of #130, which would be marked blocked by ticket 1 and #367. The crash (several
sources, variation, scaled by impact) and the siren (positional, moving, the last to be dropped when voices run out).

### 3. A studio in the console builds and tunes sounds live

Type Task, `scope:audio`, `lab`, `prio:low`. Blocked by ticket 1, #335 and #386, and the docked host once it has an issue.

- **Proposal:** the rack described above, behind `?lab=sound-studio`, with starting boards, randomize and mutate.
- **Done when:** a new sound can be built from an empty patch by adding and wiring modules, heard in the game and
  pasted into a PR; a module kind added in code shows up in the rack with no studio change; and someone who has never
  used Web Audio gets a usable crash from a starting board and mutate.
- **What would decide the experiment:** whether the sounds that ship were made in it.
- **Not in it:** the free board with draggable cables, which is its own ticket once the rack is in use.

## Decided so far

- **The first sounds don't wait for the event bus.** The engine and the menu click ship first; the crash and the siren
  arrive when the bus (#367) exists, as its listeners, not through direct calls.
- **The studio is for developers first, with players in mind for later**, like the sandbox mode in #544. It starts
  behind a lab flag, and nothing in the patch format or the commands should assume a developer is the one using it.
- **The player has its own `audio` zone**, `src/game/audio/`: it may import the rules and the world, never page
  code, as render may. Page code makes it, hands it the settings and the Start click, and plays the menu's click.
