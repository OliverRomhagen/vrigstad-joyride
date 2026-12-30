// Synthesises the release trailer's soundtrack (release-shots.js, v0.3.0's cut) to .work/audio.wav with the instruments in synth.js, as audio.js
// does for the teaser. Cues are timed from the shot list and from .work/meta.json: the frames the shots mark (X.mark), a toast,
// the bust. A mark a render didn't record falls back to the frame the shot was written for. Shots in slow motion keep their
// frames, so a cue on a mark lands where the picture has it.
const fs = require('fs');
const path = require('path');
const shots = require('./release-shots');
const { mix } = require('./synth');
const WORK = path.join(__dirname, '.work');
const meta = JSON.parse(fs.readFileSync(path.join(WORK, 'meta.json'), 'utf8'));

const FPS = 30;
const at = {}; let total = 0;
for (const s of shots) { at[s.name] = total / FPS; total += s.len; }
const END = total / FPS;
const has = name => at[name] != null;
const ev = (shot, key, fallback) => at[shot] + (meta[shot] && meta[shot][key] != null ? meta[shot][key] : fallback) / FPS;
const len = name => shots.find(s => s.name === name).len / FPS;

const { BEAT, kick, snare, hat, pluck, pad, impact, riser, sweep, brass, stab, ding, siren, groove, write } = mix(END);
const beatsTo = (a, b) => Math.max(0, Math.round((b - a) / BEAT));

// --- A. the cold open: Torget's quiet, a pad and a far tick, the line said over it; then nothing for a breath before the version
const tVersion = at.v02_version;
pad(0, tVersion - 0.25, [110, 164.81, 220], 0.8, 2, 0.4);
for (let t = 1; t < tVersion - 0.6; t += BEAT) hat(t, 0.25);

// --- B. the version slams in: a hit and a sweep down, a riser into the lake
impact(tVersion, 1.2); sweep(tVersion, 0.7, 900, 60, 0.7);
const tBeach = at.v03_beach, tDive = at.v04_dive, tDrown = at.v05_drown;
riser(tVersion + 0.4, tBeach - tVersion - 0.4, 0.7);

// --- C. Slättsjöbadet: summer, a light groove (plucks and hats, no kick) under the crane down
pad(tBeach, tDive - tBeach + 0.3, [220, 277.18, 329.63, 440], 0.7, 1, 0.4);
for (let b = 0; b < beatsTo(tBeach, tDive); b++) { const t = tBeach + b * BEAT;
  hat(t, 0.5); hat(t + BEAT / 2, 0.8, b % 4 === 3);
  const arp = [440, 554.37, 659.25, 554.37]; for (let s = 0; s < 2; s++) pluck(t + s * BEAT / 2, arp[(b * 2 + s) % 4], 0.8, s ? 0.4 : -0.4); }

// --- D. the dive: the groove in under the climb, a riser to the leap, everything drawn out in the slow motion, a hit on the splash
const tLeap = ev('v04_dive', 'leap', 34), tSplash = ev('v04_dive', 'splash', 88);
groove(tDive, beatsTo(tDive, tLeap - 0.5), [], 0.8);
riser(tLeap - 1.2, 1.2, 0.9);
sweep(tLeap, tSplash - tLeap, 520, 140, 0.7);
pad(tLeap, tSplash - tLeap, [55, 82.41, 110], 0.9, 0.2, 0.2);
impact(tSplash, 1.1);

// --- E. the drowning: only a low pad, thinning, then the trailer's one silence on Drunknad!
const tDrowned = ev('v05_drown', 'drowned', 70), tSki = at.v06_jetski;
pad(tDrown, tDrowned - tDrown, [55, 82.41], 0.9, 0.6, 1.2);
impact(tDrowned, 0.5);

// --- F. out of the silence, the jetski: a hit and the groove back in full, through the horses
impact(tSki, 1.2); sweep(tSki, 0.5, 200, 1200, 0.5);
const tNote = at.v08_note;
groove(tSki, beatsTo(tSki, tNote));
if (has('v07_horses')) { impact(at.v07_horses, 0.6); brass(at.v07_horses, 0.5, 110, 0.9); brass(at.v07_horses + BEAT, 0.5, 164.81, 0.9); }

// --- G. Gunnar's notice: the groove stops, a paper-quiet pad and a ding as it opens
const tArena = at.v09_arena;
sweep(tNote, 0.4, 520, 55, 0.8);
pad(tNote, tArena - tNote, [196, 246.94, 293.66], 0.8, 0.3, 0.3);
ding(tNote + 0.3, 0.8);

// --- H. the arena and the melee: a snare roll into the groove as the firing starts, a hit on the kick, drawn out in its slow motion
const tFire = ev('v09_arena', 'fire', 34), tMelee = at.v10_melee, tNotes = has('v11_notes') ? at.v11_notes : at.v12_drift;
for (let s = 0; s < 8; s++) snare(tArena + s * BEAT / 4, 0.3 + s * 0.08);
groove(tArena + 2 * BEAT, beatsTo(tArena + 2 * BEAT, tMelee));
impact(tFire, 0.8);
const tKick = ev('v10_melee', 'down', 26);
groove(tMelee, beatsTo(tMelee, tKick));
impact(tKick, 1); sweep(tKick, 1, 300, 80, 0.6);
pad(tKick, tNotes - tKick, [110, 130.81, 164.81], 0.7, 0.2, 0.3);
stab(ev('v10_melee', 'drop', 70), [523.25, 659.25, 783.99], 1.2);
// the notes: a ding for the glow, on their own shot when it plays, else as they drop
if (has('v11_notes')) { ding(tNotes + 0.1, 1.1); pad(tNotes, len('v11_notes'), [261.63, 329.63, 392], 0.6, 0.3, 0.3); } else ding(ev('v10_melee', 'drop', 70) + 0.1, 1);

// --- I. the drive: a riser under the slide's charge, the full groove from the boost, sirens on the roadblock, a hit on it
const tDrift = at.v12_drift, tBoost = ev('v12_drift', 'boost', 86), tBlock = at.v13_roadblock, tCrash = at.v14_crash;
riser(tDrift, tBoost - tDrift, 1);
for (let t = tDrift; t < tBoost - 0.05; t += BEAT / 2) hat(t, 0.6);
impact(tBoost, 1.1); sweep(tBoost, 0.6, 180, 1400, 0.6);
groove(tBoost, beatsTo(tBoost, tCrash));
siren(tBlock, tCrash - tBlock, 0.8);
impact(ev('v13_roadblock', 'hit', 130), 1);

// --- J. the crash: a hit as you go, the slow motion drawn out, and silence on the held frame
const tThrown = ev('v14_crash', 'thrown', 40), tFreeze = ev('v14_crash', 'freeze', 54);
groove(tCrash, beatsTo(tCrash, tThrown));
impact(tThrown, 1); sweep(tThrown, tFreeze - tThrown, 700, 200, 0.6);
impact(tFreeze, 1.2);

// --- K. the montage: the groove on the beat, a hit and a stab on every cut
const montage = ['m1_eyes', 'm2_catbed', 'm3_hug', 'm4_rc', 'm5_minimap', 'm6_pant', 'm7_weapons'].filter(has);
const tMont = at[montage[0]], tMontEnd = at[montage[montage.length - 1]] + len(montage[montage.length - 1]);
groove(tMont, beatsTo(tMont, tMontEnd));
for (const [j, name] of montage.entries()) { impact(at[name], 0.45); stab(at[name], j % 2 ? [220, 277.18, 329.63] : [196, 246.94, 293.66], 1.1); }
if (has('v15_fixes')) impact(at.v15_fixes, 1);

// --- L. the title: the clock runs down over the lake under a pad, the theme for two bars as the title comes up, then the Discord
const tTitle = at.v16_title, tDisc = at.v17_discord, tSting = at.v18_stinger;
pad(tTitle, tDisc - tTitle + 0.5, [110, 164.81, 220, 261.63, 329.63], 1.1, 1.2, 1.5);
const tCard = tTitle + 108 / FPS;
impact(tCard, 1.1); groove(tCard - 4 * BEAT, beatsTo(tCard - 4 * BEAT, tDisc));
ding(tDisc + 0.2, 0.9);
pad(tDisc, tSting - tDisc, [110, 164.81, 220], 0.8, 0.3, 1.5);

// --- M. after the credits: silence, a low evening pad as the picture comes up, a ding on the line, and a last low hit as it goes black
pad(tSting + 0.8, END - tSting - 0.8, [55, 82.41, 110], 0.6, 1.5, 1.2);
ding(ev('v18_stinger', 'talk', 40) + 0.5, 0.5);
impact(END - 0.5, 0.7);

const peak = write(path.join(WORK, 'audio.wav'));
console.log('audio.wav', END.toFixed(1) + 's', 'peak before normalise', peak.toFixed(2));
