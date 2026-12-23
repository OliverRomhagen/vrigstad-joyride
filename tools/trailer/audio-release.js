// Synthesises the release trailer's soundtrack (release-shots.js) to .work/audio.wav with the instruments in synth.js, as audio.js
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
const tVersion = at.r01_version;
pad(0, tVersion + 0.3, [110, 164.81, 220, 261.63], 1, 2.5, 0.25);
pad(at['02_aerial'], tVersion - at['02_aerial'] + 0.3, [329.63, 493.88], 0.5, 3, 0.25);
for (let t = at['02_aerial'] + 2; t < tVersion - 0.05; t += BEAT / 2) hat(t, 0.2 + 0.6 * (t - at['02_aerial'] - 2) / (tVersion - at['02_aerial'] - 2));

// --- B. "Until v0.1.0": a hit, a riser, and the groove drops as the bike leaves the gate
impact(tVersion, 1.1);
const tGate = ev('r02_bike_gate', 'gate', 12);
riser(tVersion + 0.2, tGate - tVersion - 0.2, 1);
for (let s = 0; s < 4; s++) snare(tGate - 0.5 + s * 0.125, 0.5 + s * 0.15);

// --- C. the bike, the trees, the drift, the carjack, the leap and Skroten's parts: full groove, with a hit on the jump, the tree going down, the drift, the driver thrown out, a whoosh as people leap clear and each hop
const tRoof = at.r06_roof;
groove(tGate, Math.round((tRoof - tGate) / BEAT));
impact(tGate, 0.8);
impact(ev('r03_bike_jump', 'jump', 70), 0.8); sweep(ev('r03_bike_jump', 'jump', 70), 0.6, 300, 900, 0.5);   // up off the table
impact(ev('r04_trees', 'tree', 60), 1);
impact(ev('r05_drift', 'drift', 20), 0.6);
impact(ev('r14_carjack', 'carjack', 14), 0.9); stab(ev('r14_carjack', 'carjack', 14), [196, 246.94, 293.66], 1.2);
if (at.r14b_dodge != null) sweep(ev('r14b_dodge', 'leap', 37), 0.35, 280, 1100, 0.6);   // a whoosh as they leap out of the car's way
if (at.r20_hop != null) [38, 62, 92, 112].forEach((f, j) => impact(ev('r20_hop', 'hop' + j, f), 0.5 + 0.1 * j));   // a thump as the hydraulics hop the car

// --- D. the roof: the music stops under the police, and an oom-pah takes over while they wait
sweep(tRoof, 0.45, 520, 55, 1);
for (let b = 1; b < Math.floor((at.r16_moose - tRoof) / BEAT); b++) { const t = tRoof + b * BEAT; if (b % 2) brass(t, 0.36, b % 4 === 1 ? 110 : 82.41, 1.1); else stab(t, [220, 277.18, 329.63], 1.3); }

// --- D2. the moose: the oom-pah stops dead, and a low brass answers the moose, twice
const tMoose = at.r16_moose;
sweep(tMoose, 0.5, 480, 60, 0.9);
brass(tMoose + BEAT, BEAT * 2, 55, 1.3, 0.02, 0.1); brass(tMoose + BEAT * 4, BEAT * 3, 49, 1.3, 0.03, 0.15);
pad(tMoose, at.r07_cats - tMoose, [110, 164.81], 0.5, 0.6, 0.3);

// --- E. the cats: soft, a pad and a chime, and another on the pounce
const tCats = at.r07_cats;
pad(tCats, at.r08_potato - tCats + 0.4, [220, 277.18, 329.63, 440], 1, 0.3, 0.5);
ding(tCats + 0.4, 0.7);
ding(ev('r07_cats', 'pounce', 70), 0.6);   // the pounce

// --- F. het potatis: a tick that speeds up, a chime on each pass the HUD shows
const tPot = at.r08_potato, tPotEnd = at.r10_map;
for (let t = tPot, step = BEAT / 2; t < tPotEnd - 0.05; t += step, step = Math.max(BEAT / 6, step * 0.96)) hat(t, 0.7, false);
pad(tPot, tPotEnd - tPot, [110, 164.81], 0.6, 0.4, 0.3);
for (const [f] of (meta.r08_potato && meta.r08_potato.toasts) || []) if (f > 0) ding(tPot + f / FPS, 0.6);

// --- F2. the flat map, a chime as it opens, then the rest fast: the groove back, a hit on every card
ding(at.r10_map + 6 / FPS, 0.8);
ding(ev('r12_menu', 'menu', 5), 0.7);   // the menu opens
ding(ev('r12_menu', 'lab', 58), 0.5);   // and its lab tab
pad(at.r10_map, at.r11_also - at.r10_map, [220, 329.63], 0.6, 0.3, 0.2);
const tAlso = at.r11_also;
riser(at.r11_also - 1, 1, 0.8);
groove(tAlso, Math.round((at['15_gripen'] - tAlso) / BEAT));
for (let j = 0; j < 6; j++) impact(ev('r11_also', 'card' + j, j * 45), j === 5 ? 1 : 0.55);   // a hit as each of r11_also's six cards comes up, the fixes the loudest

// --- G. Gripen: sirens close in, then the bust
const tGrip = at['15_gripen'], tBust = ev('15_gripen', 'busted', 44);
siren(tGrip, tBust - tGrip, 1);
for (let t = tGrip; t < tBust - 0.05; t += BEAT / 2) { kick(t, 0.6 + 0.3 * (t - tGrip) / (tBust - tGrip)); hat(t + BEAT / 4, 0.8); }
impact(tBust, 1.1); sweep(tBust, 0.9, 620, 70, 0.8);

// --- H. title: the theme comes back for two bars and rings out
const tTitle = at.r09_title;
impact(tTitle, 1); groove(tTitle, 8); impact(tTitle + 4, 0.9);
ding(at.r13_discord + 0.2, 0.9);   // the Discord card
pad(tTitle, at.r18_stinger - tTitle, [110, 164.81, 220, 261.63, 329.63], 1.2, 0.4, 1.8);

// --- I. after the credits: silence under the black, a low pad as the night comes up, two toots from the friend's car as it stops, a hit on the card
const tSting = at.r18_stinger, tArrive = ev('r18_stinger', 'arrive', 132);
pad(tSting + 1, END - tSting - 1, [55, 82.41, 110], 0.6, 1.2, 1.2);
brass(tArrive + BEAT / 2, 0.14, 220, 0.9); brass(tArrive + BEAT, 0.3, 220, 0.9);
impact(tSting + 166 / FPS, 0.9); ding(tSting + 166 / FPS + 0.1, 0.6);

const peak = write(path.join(WORK, 'audio.wav'));
console.log('audio.wav', END.toFixed(1) + 's', 'peak before normalise', peak.toFixed(2));
