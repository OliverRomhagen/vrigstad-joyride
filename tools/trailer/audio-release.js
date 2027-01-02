// Synthesises the release trailer's soundtrack (release-shots.js, v0.3.0's cut) to .work/audio.wav with the instruments in synth.js, as audio.js
// does for the teaser. Every shot is a whole number of bars, so every cut falls on a bar line: the music keeps one beat from
// the first frame to the last, and each part of it starts on a bar, in step with the chords. Only the hits follow the picture,
// on the frames the shots mark (X.mark, in .work/meta.json); a mark a render didn't record falls back to the frame the shot
// was written for. Shots in slow motion keep their frames, so a hit on a mark lands where the picture has it.
const fs = require('fs');
const path = require('path');
const shots = require('./release-shots');
const { mix } = require('./synth');
const WORK = path.join(__dirname, '.work');
const meta = JSON.parse(fs.readFileSync(path.join(WORK, 'meta.json'), 'utf8'));

const FPS = 30;
const at = {}, end = {}; let total = 0;
for (const s of shots) { at[s.name] = total / FPS; total += s.len; end[s.name] = total / FPS; }
const END = total / FPS;
const has = name => at[name] != null;
const ev = (shot, key, fallback) => at[shot] + (meta[shot] && meta[shot][key] != null ? meta[shot][key] : fallback) / FPS;
// a hit on a mark goes on the grid's nearest sixteenth when that is within SNAP s of the picture, which the eye doesn't
// catch, and stays on the picture when it isn't: a hit a little off the beat, under a running groove, sounds like a mistake
const SNAP = 0.05;

const { BEAT, CH, kick, snare, hat, pluck, bass, pad, impact, riser, sweep, brass, stab, ding, siren, groove, write } = mix(END);
const BAR = 4 * BEAT;
const snap = t => { const q = Math.round(t / (BEAT / 4)) * (BEAT / 4); return Math.abs(q - t) <= SNAP ? q : t; };
// the chord of the bar t is in: [bass root, arpeggio notes]
const chordAt = t => CH[Math.floor(t / BAR + 1e-6) % CH.length];
// the chord as a stab: its first three notes, an octave under the arpeggio
const triad = t => chordAt(t)[1].slice(0, 3).map(hz => hz / 2);
// the beats to leave out of a groove before a hit that is off the beat: the one before it, and one on it, so the hit
// lands in a gap, not beside a kick
const gapBefore = t => [[t - BEAT + 0.04, t + 0.04]];
const barOf = t => Math.round(t / BAR);
const nextBeat = t => Math.ceil(t / BEAT - 1e-6) * BEAT;
// the full groove from t0 to t1, both on the beat, in step with the piece's chords
// (counted from the bar line, silent until its first beat, so the chords change on the bar whatever beat it starts on)
const full = (t0, t1, g = 1, gaps = []) => { const a = nextBeat(t0), s0 = Math.floor(a / BAR + 1e-6) * BAR; if (t1 > a) groove(s0, Math.round((t1 - s0) / BEAT), [...(a > s0 + 1e-6 ? [[s0, a]] : []), ...gaps], g, Math.round(s0 / BAR)); };
// the light layer: hats, the chords' arpeggio and their bass on the beat, no kick or snare; for the lake and the village
const light = (t0, t1, g = 1) => { for (let t = nextBeat(t0); t < t1 - 1e-6; t += BEAT) { const b = Math.round(t / BEAT), [root, arp] = CH[Math.floor(b / 4) % CH.length];
  hat(t, 0.45 * g); hat(t + BEAT / 2, 0.75 * g, b % 4 === 3);
  for (let s = 0; s < 2; s++) pluck(t + s * BEAT / 2, arp[(b * 2 + s) % 4], 0.85 * g, s ? 0.4 : -0.4);
  if (b % 2 === 0) bass(t, BEAT - 0.02, root, 0.55 * g); } };
// a pad on the chords of the bars it covers
// a low pad (root and fifth) that follows the chords bar by bar, for the quiet moments: attack and release at its ends only
const lowPad = (t0, t1, g = 1, attack = 0.3, release = 0.5) => { for (let t = t0; t < t1 - 1e-6;) { const next = Math.min(t1, (Math.floor(t / BAR + 1e-6) + 1) * BAR), [root] = chordAt(t);
  pad(t, next - t + (next < t1 ? 0.2 : 0), [root, root * 1.5, root * 2], g, t === t0 ? attack : 0.15, next < t1 ? 0.2 : release); t = next; } };
const chordPad = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 1e-6; t += BAR) { const [root] = CH[barOf(t) % CH.length]; pad(t, Math.min(BAR, t1 - t) + 0.25, [root * 2, root * 3, root * 4], g, 0.4, 0.5); } };

// --- the cold open: Torget's quiet, a pad and a soft tick on the beat, the line said over it; the last beat before the version empty
const tVersion = at.v02_version;
chordPad(0, tVersion - BEAT, 0.8);
for (let t = 2 * BAR; t < tVersion - BEAT; t += BEAT) hat(t, 0.22);

// --- the version: a hit on the bar, a sweep down, a riser into the lake
impact(tVersion, 1.2); sweep(tVersion, 0.8, 900, 60, 0.6);
riser(tVersion + BAR / 2, BAR / 2, 0.6);

// --- act one, the lake: the light layer through the beach and the climb; at the leap it drops to a pad for the slow motion,
// a hit on the splash, and the light layer back on the next beat
const tLeap = snap(ev('v04_dive', 'leap', 28)), tSplash = snap(ev('v04_dive', 'splash', 83)), tScore = ev('v04_dive', 'score', 90);
light(at.v03_beach, tLeap - BEAT);
chordPad(at.v03_beach, at.v04_dive, 0.5);
riser(tLeap - 1.5, 1.5, 0.8);
lowPad(tLeap, tSplash + 0.3, 0.9, 0.2, 0.3); sweep(tLeap, tSplash - tLeap, 520, 160, 0.5);
impact(tSplash, 1.1);
ding(nextBeat(tScore), 0.55);   // the score comes up
light(tSplash + BEAT, end.v04_dive, 0.8);

// the drowning: a low pad thinning out, and silence from the card to the end of the shot: the trailer's one quiet
const tDrowned = ev('v05_drown', 'drowned', 79);
lowPad(at.v05_drown, tDrowned, 0.8, 0.5, 1.4);
impact(tDrowned, 0.45);

// out of it, the jetski on the bar: a hit and the full groove, and the brass on its last bar
impact(at.v06_jetski, 1.2); sweep(at.v06_jetski, 0.5, 200, 1200, 0.45);
full(at.v06_jetski, end.v06_jetski);
const tBrass = end.v06_jetski - BAR, [brassRoot] = chordAt(tBrass);
brass(tBrass, BEAT * 0.9, brassRoot * 2, 0.8); brass(tBrass + BEAT, BEAT * 0.9, brassRoot * 3, 0.8);

// --- act two, the afternoon in the village: the light layer under the melee, a hit on the kick and a ding as the notes fall;
// the full groove back for the small things, a soft hit and a stab on each cut
// Pastorn after the melee, under the same light layer, a bell-like ding as he turns to you
const spokenEnd = has('v19_pastorn') ? end.v19_pastorn : end.v10_melee;
light(at.v10_melee, spokenEnd);
chordPad(at.v10_melee, spokenEnd, 0.45);
impact(snap(ev('v10_melee', 'down', 21)), 0.9);
ding(ev('v10_melee', 'drop', 75), 0.9);
if (has('v19_pastorn')) { ding(ev('v19_pastorn', 'talk', 15), 0.6); pad(ev('v19_pastorn', 'talk', 15), 1.2, triad(ev('v19_pastorn', 'talk', 15)), 0.5, 0.05, 0.9); }
const montage = ['m10_salon', 'm2_catbed', 'm3_hug', 'm4_rc', 'm8_plane', 'm11_sniper', 'm7_weapons'].filter(has);
full(at[montage[0]], end[montage[montage.length - 1]], 0.9);
for (const name of montage) { impact(at[name], 0.4); stab(at[name], triad(at[name]), 1); }
// each haircut on its beat: an open hat, a snip
if (has('m10_salon')) for (let k = 1; k <= 6; k++) { const m = meta.m10_salon && meta.m10_salon['cut' + k]; if (m != null) hat(at.m10_salon + m / FPS, 1.2, true); }

// --- act three, the evening on the road: a riser into the roadblock, the full groove and the siren, a hit on the block
const tBlock = at.v13_roadblock;
riser(tBlock - BAR, BAR, 0.9);
impact(tBlock, 1);
const tHit = snap(ev('v13_roadblock', 'hit', 130));
full(tBlock, end.v13_roadblock, 1, Math.abs(tHit - nextBeat(tHit - 1e-6)) > 1e-6 ? gapBefore(tHit) : []);   // a hit off the beat lands in a gap
siren(tBlock, end.v13_roadblock - tBlock, 0.7);
impact(tHit, 1);

// the crash: the groove up to the throw, a hit, and silence over the held frame to the end of the shot
const tThrown = snap(ev('v14_crash', 'thrown', 45)), tFreeze = ev('v14_crash', 'freeze', 75);   // the freeze is on a beat (release-shots.js)
full(at.v14_crash, tThrown - BEAT / 2);
impact(tThrown, 1); sweep(tThrown, tFreeze - tThrown, 700, 200, 0.5);
impact(tFreeze, 1.1);

// the drift at dusk: hats on the half beat under the run in, a riser through the slide's charge, the boost on its hit and the
// full groove from the next beat, carried on into the title
const tSlide = ev('v12_drift', 'slide', 30), tBoost = ev('v12_drift', 'boost', 120), tTitle = at.v16_title;
for (let t = at.v12_drift; t < tBoost - 0.05; t += BEAT / 2) hat(t, 0.55);
for (let t = at.v12_drift; t < tBoost - 0.05; t += BEAT) kick(t, 0.5);
riser(tSlide, tBoost - tSlide, 1);
impact(tBoost, 1.15); sweep(tBoost, 0.6, 180, 1400, 0.5);
full(tBoost, tTitle + 3 * BAR);

// --- the title: the clock runs down over the lake under the groove, which stops on the card (on the bar at 180 frames), a hit
// and the theme's chords ringing out; the Discord on a ding
const tCard = tTitle + 180 / FPS, tDisc = at.v17_discord, tSting = at.v18_stinger;
impact(tCard, 1.2); pad(tCard, tSting - tCard, [110, 164.81, 220, 261.63, 329.63], 1.1, 0.2, 1.8);
ding(tDisc + 0.1, 0.8);

// --- after the credits: silence, a low evening pad as the picture comes up, a ding on the line, a last low hit at the black
pad(tSting + BAR / 2, END - tSting - BAR / 2, [55, 82.41, 110], 0.6, 1.5, 1.2);
ding(ev('v18_stinger', 'talk', 45) + 0.5, 0.45);
impact(END - 0.6, 0.6);

const peak = write(path.join(WORK, 'audio.wav'));
console.log('audio.wav', END.toFixed(1) + 's', 'peak before normalise', peak.toFixed(2));
