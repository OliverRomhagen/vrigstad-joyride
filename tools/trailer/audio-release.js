// Synthesises the release trailer's soundtrack (release-shots.js, v0.2.0's cut) to .work/audio.wav with the instruments in synth.js, as audio.js
// does for the teaser. Cues are timed from the shot list and from .work/meta.json: the frames the shots mark (X.mark), a toast,
// the bust. A mark a render didn't record falls back to the frame the shot was written for.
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
const ev = (shot, key, fallback) => at[shot] + (meta[shot] && meta[shot][key] != null ? meta[shot][key] : fallback) / FPS;

const { BEAT, kick, snare, hat, pad, impact, riser, sweep, brass, stab, ding, siren, groove, write } = mix(END);


// --- A. the opening card and the aerial: the teaser's quiet drone, a tick creeping in under "nothing ever happens here"
const tVersion = at.v01_version;
pad(0, tVersion + 0.3, [110, 164.81, 220, 261.63], 1, 2.5, 0.25);
pad(at['02_aerial'], tVersion - at['02_aerial'] + 0.3, [329.63, 493.88], 0.5, 3, 0.25);
for (let t = at['02_aerial'] + 2; t < tVersion - 0.05; t += BEAT / 2) hat(t, 0.2 + 0.6 * (t - at['02_aerial'] - 2) / (tVersion - at['02_aerial'] - 2));

// --- B. "Until v0.2.0": a hit, a riser into the bench, where each build snaps into the vise on a tick
impact(tVersion, 1.1);
const tBench = at.v02_bench, tArena = at.v03_arena;
riser(tVersion + 0.2, tBench - tVersion - 0.2, 1);
pad(tBench, tArena - tBench, [110, 164.81, 220], 0.6, 0.3, 0.3);
for (let t = tBench; t < tArena - 0.05; t += BEAT / 2) hat(t, 0.5, false);
for (let j = 1; j <= 7; j++) { const t = ev('v02_bench', 'build' + j, j * 20); stab(t, [196, 246.94, 293.66], 0.9); snare(t, 0.35); }

// --- C. the arena: the groove drops as the first peas fly, a hit on the first Halmgubbe down
const tFire = ev('v03_arena', 'fire', 40);
for (let s = 0; s < 4; s++) snare(tFire - 0.5 + s * 0.125, 0.5 + s * 0.15);
impact(tFire, 0.9);
const tPolice = at.v08_police;
groove(tFire, Math.round((at.v05_macken - tFire) / BEAT));
sweep(ev('v03_arena', 'fire2', 95), 0.4, 300, 1000, 0.5);
if (meta.v03_arena && meta.v03_arena.down != null) impact(ev('v03_arena', 'down', 0), 0.8);

// --- D. Tallåsen: still the groove, a hit as the car sets off for the goal
impact(ev('v04_tallasen', 'go', 10), 0.7);

// --- E. the petrol station at night: the groove stops, a low pad and a chime under the canopy's light
const tMack = at.v05_macken;
sweep(tMack, 0.45, 520, 55, 0.9);
pad(tMack, at.v06_moped - tMack + 0.3, [55, 82.41, 110, 164.81], 0.9, 0.5, 0.6);
ding(tMack + 0.5, 0.7);

// --- F. the moped and the door: an oom-pah for the moped putting out of Torget, a stab as the door swings open
const tMoped = at.v06_moped, tDoor = at.v07_door;
for (let b = 0; b < Math.floor((tDoor - tMoped) / BEAT); b++) { const t = tMoped + b * BEAT; if (b % 2 === 0) brass(t, 0.36, b % 4 === 0 ? 110 : 82.41, 1.1); else stab(t, [220, 277.18, 329.63], 1.3); }
const tOpen = ev('v07_door', 'door', 12);
impact(tOpen, 0.6); stab(tOpen, [196, 246.94, 293.66], 1.2);
pad(tDoor, tPolice - tDoor, [220, 329.63], 0.6, 0.3, 0.2);

// --- G. the police and the rest: sirens under the full groove, a hit on every card
riser(tPolice - 1, 1, 0.8);
impact(tPolice, 1);
const tAlso = at.v09_also;
groove(tPolice, Math.round((at['15_gripen'] - tPolice) / BEAT));
siren(tPolice, tAlso - tPolice, 0.6);
for (let j = 0; j < 6; j++) impact(ev('v09_also', 'card' + j, j * 45), j === 5 ? 1 : 0.55);   // a hit as each card comes up, the fixes the loudest

// --- H. Gripen: sirens close in, then the bust
const tGrip = at['15_gripen'], tBust = ev('15_gripen', 'busted', 44);
siren(tGrip, tBust - tGrip, 1);
for (let t = tGrip; t < tBust - 0.05; t += BEAT / 2) { kick(t, 0.6 + 0.3 * (t - tGrip) / (tBust - tGrip)); hat(t + BEAT / 4, 0.8); }
impact(tBust, 1.1); sweep(tBust, 0.9, 620, 70, 0.8);

// --- I. title: the theme comes back for two bars and rings out
const tTitle = at.v10_title;
impact(tTitle, 1); groove(tTitle, 8); impact(tTitle + 4, 0.9);
ding(at.v11_discord + 0.2, 0.9);   // the Discord card
pad(tTitle, at.v12_stinger - tTitle, [110, 164.81, 220, 261.63, 329.63], 1.2, 0.4, 1.8);

// --- J. after the credits: silence under the black, a low pad as the night comes up, two toots from the friend's car as it stops, a hit on the card
const tSting = at.v12_stinger, tArrive = ev('v12_stinger', 'arrive', 132);
pad(tSting + 1, END - tSting - 1, [55, 82.41, 110], 0.6, 1.2, 1.2);
brass(tArrive + BEAT / 2, 0.14, 220, 0.9); brass(tArrive + BEAT, 0.3, 220, 0.9);
impact(tSting + 166 / FPS, 0.9); ding(tSting + 166 / FPS + 0.1, 0.6);

const peak = write(path.join(WORK, 'audio.wav'));
console.log('audio.wav', END.toFixed(1) + 's', 'peak before normalise', peak.toFixed(2));
