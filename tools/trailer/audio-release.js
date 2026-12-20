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

// --- C. the bike, the trees, the drift and the carjack: full groove, with a hit on the jump, the tree going down, the drift and the driver thrown out
const tRoof = at.r06_roof;
groove(tGate, Math.round((tRoof - tGate) / BEAT));
impact(tGate, 0.8);
impact(ev('r03_bike_jump', 'jump', 70), 0.8); sweep(ev('r03_bike_jump', 'jump', 70), 0.6, 300, 900, 0.5);   // up off the table
impact(ev('r04_trees', 'tree', 60), 1);
impact(ev('r05_drift', 'drift', 20), 0.6);
impact(ev('r14_carjack', 'carjack', 14), 0.9); stab(ev('r14_carjack', 'carjack', 14), [196, 246.94, 293.66], 1.2);

// --- D. the roof: the music stops under the police, and an oom-pah takes over while they wait
sweep(tRoof, 0.45, 520, 55, 1);
for (let b = 1; b < Math.floor((at.r15_weapons - tRoof) / BEAT); b++) { const t = tRoof + b * BEAT; if (b % 2) brass(t, 0.36, b % 4 === 1 ? 110 : 82.41, 1.1); else stab(t, [220, 277.18, 329.63], 1.3); }

// --- D2. the weapons: the groove back, a hit as the trigger is pulled and the minigun's rattle on the off-beats while it fires
const tGun = at.r15_weapons, tFire = ev('r15_weapons', 'fire', 8);
groove(tGun, Math.floor((at.r16_moose - tGun) / BEAT));   // floor: it stops before the moose, not over it
impact(tFire, 0.7);
for (let t = tFire + 0.4; t < at.r16_moose - 0.5; t += BEAT / 4) snare(t, 0.22);   // the barrels spun up

// --- D3. the moose: the groove stops dead, and a low brass answers the moose, twice
const tMoose = at.r16_moose;
sweep(tMoose, 0.5, 480, 60, 0.9);
brass(tMoose + BEAT, BEAT * 2, 55, 1.3, 0.02, 0.1); brass(tMoose + BEAT * 4, BEAT * 3, 49, 1.3, 0.03, 0.15);
pad(tMoose, at.r07_cats - tMoose, [110, 164.81], 0.5, 0.6, 0.3);

// --- E. the cats: soft, a pad and a chime
const tCats = at.r07_cats;
pad(tCats, at.r08_potato - tCats + 0.4, [220, 277.18, 329.63, 440], 1, 0.3, 0.5);
ding(tCats + 0.4, 0.7);

// --- F. het potatis: a tick that speeds up, a chime on each pass the HUD shows
const tPot = at.r08_potato, tPotEnd = at.r17_night;
for (let t = tPot, step = BEAT / 2; t < tPotEnd - 0.05; t += step, step = Math.max(BEAT / 6, step * 0.96)) hat(t, 0.7, false);
pad(tPot, tPotEnd - tPot, [110, 164.81], 0.6, 0.4, 0.3);
for (const [f] of (meta.r08_potato && meta.r08_potato.toasts) || []) if (f > 0) ding(tPot + f / FPS, 0.6);

// --- F1. the night: a dark pad, three knocks on the kiosk's back, and a chime as the hatch slides up (1.6 s to answer, 1.8 s to open)
const tNight = at.r17_night, tKnock = ev('r17_night', 'knock', 22);
pad(tNight, at.r10_map - tNight, [110, 130.81, 164.81, 220], 0.8, 0.8, 0.5);
for (let j = 0; j < 3; j++) kick(tKnock + j * 0.17, 0.55);
ding(tKnock + 2.6, 0.8);

// --- F2. the flat map, a chime as it opens, then the rest fast: the groove back, a hit on every card
ding(at.r10_map + 6 / FPS, 0.8);
ding(ev('r12_menu', 'menu', 5), 0.7);   // the menu opens
ding(ev('r12_menu', 'lab', 58), 0.5);   // and its lab tab
pad(at.r10_map, at.r11_also - at.r10_map, [220, 329.63], 0.6, 0.3, 0.2);
const tAlso = at.r11_also;
riser(at.r11_also - 1, 1, 0.8);
groove(tAlso, Math.round((at['15_gripen'] - tAlso) / BEAT));
for (let j = 0; j < 5; j++) impact(ev('r11_also', 'card' + j, j * 45), j === 4 ? 1 : 0.55);   // a hit as each card comes up

// --- G. Gripen: sirens close in, then the bust
const tGrip = at['15_gripen'], tBust = ev('15_gripen', 'busted', 44);
siren(tGrip, tBust - tGrip, 1);
for (let t = tGrip; t < tBust - 0.05; t += BEAT / 2) { kick(t, 0.6 + 0.3 * (t - tGrip) / (tBust - tGrip)); hat(t + BEAT / 4, 0.8); }
impact(tBust, 1.1); sweep(tBust, 0.9, 620, 70, 0.8);

// --- H. title: the theme comes back for two bars and rings out
const tTitle = at.r09_title;
impact(tTitle, 1); groove(tTitle, 8); impact(tTitle + 4, 0.9);
ding(at.r13_discord + 0.2, 0.9);   // the Discord card
pad(tTitle, END - tTitle, [110, 164.81, 220, 261.63, 329.63], 1.2, 0.4, 1.8);

const peak = write(path.join(WORK, 'audio.wav'));
console.log('audio.wav', END.toFixed(1) + 's', 'peak before normalise', peak.toFixed(2));
