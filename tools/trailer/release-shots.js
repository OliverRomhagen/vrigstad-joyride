// fallow-ignore-file duplicate-export -- shots.js and this file are the same shape on purpose: cut.js and encode.js load one or the other and read the same names
// Shot list for the release trailer of v0.3.0 (pnpm run release-trailer): what is new since v0.2.0, for the release notes and
// the Discord post. It works as shots.js does: each setup runs in a freshly loaded game page and defines window.__frame(i, n),
// called before every rendered frame, and frame counts are whole bars (multiples of 60) so cuts land on the bar line (120 BPM at 30 fps).
// A setup is sent to the page as its source, so it can't use anything from this file: each one is self-contained, and the
// helpers several share are on __X (inpage.js). v0.2.0's shots are in its tag.
//
// Every shot is a whole number of bars (60 frames, 2 s) and none is shorter than two, so every cut falls on a bar line and
// the score (audio-release.js) runs on one beat from first frame to last; only its hits follow what the shots mark.
//
// v0.2.0's trailer was one pattern over and over: a feature, a big "New: …" caption, the next. This one is a day in Vrigstad
// instead, from a noon on Torget to a night by the lake, and the village speaks its own captions: what people say when you
// press E by them (#718), as subtitles with their English. The new things get a small tag in the corner, a slow motion or a
// held frame where a moment needs it, one beat of silence, and the small things come as a montage on the beat.
//
// A shot with `pr` films something on that open PR's branch: render it from there (capture.js <name> on the PR's head, with
// these files copied in), until it merges.
const fs = require('fs');
const path = require('path');
const VERSION = 'v0.3.0';
// the release before it, whose tag the fixes are counted from
const PREVIOUS = 'v0.2.0';
// the community's invite, from the one place it is kept (site/.env, VITE_DISCORD_URL), shown without its https://
const DISCORD = (fs.readFileSync(path.join(__dirname, '..', '..', 'site', '.env'), 'utf8').match(/^VITE_DISCORD_URL=(.+)$/m) || [])[1]?.trim().replace(/^https?:\/\//, '');
if (!DISCORD) throw new Error('release-shots.js: no VITE_DISCORD_URL in site/.env');
// the fixes since the last release, counted from the commits' titles: the card only plays when there are enough to boast of
const FIXES = (() => { try { return require('child_process').execFileSync('git', ['log', '--format=%s', `${PREVIOUS}..HEAD`], { cwd: __dirname, encoding: 'utf8' }).split('\n').filter(s => /^fix(\(|:)/.test(s)).length; }
  catch (err) { console.warn(`release-shots.js: couldn't count the fixes since ${PREVIOUS} (is its tag fetched?), so the fixes card is left out:`, err.message); return 0; } })();
const DEC_DUSK = Date.UTC(2026, 11, 20, 14, 30);

// a line the game's people say, as a subtitle: the Swedish as written in src/game/dialogue/pedestrians.ts, and its English
const LINE = {
  torget: ['Dä händer inte mycke på Torget. Men dä som händer, händer där.', 'Not much happens on Torget. But what does, happens there.'],
  lake: ['Slättsjön ä kall än. Ja doppa tårna, dä fick räcka.', 'Slättsjön is still cold. I dipped my toes. That was enough.'],
  everyone: ['Här känner man alla. Dej känner ja inte. Än.', 'Everyone knows everyone here. I don\u2019t know you. Yet.'],
};
// their place in CHAT_LINES (the roll picks pool[floor(roll * 20)]), so a shot can have someone say that one
const LINE_AT = { torget: 9, lake: 8, everyone: 17 };

// in a shot that shows the game's own HUD, the tag goes to the bottom left, clear of the minimap
const TAG_LOW = "Object.assign(document.querySelector('#tx .tag').style, { top: 'auto', bottom: 'calc(9.5% + 26px)' });";
// a setup made from source text, so a shot can splice in the constants above
const src = (body, extra = {}) => ({ ...extra, setup: new Function(body) });
const tag = (kicker, text, from, to) => `X.tag(${JSON.stringify(kicker)}, ${JSON.stringify(text)}, X.io(i, ${from}, ${to}, 5));`;

const NEW = [
  // ---------- cold open: no card, the village first. On Torget at noon, someone turns to you and says the game's own line;
  // over your shoulder, pushing in. The game's speech bubble is hidden, as the subtitle says it with its English
  { name: 'v01_cold', n: 180, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'go torget']) G.commands.run(line, 'script');
    __step(30); G.commands.run('go person', 'script'); __step(2); X.hideToast();
    document.getElementById('speech-bubbles')?.style.setProperty('display', 'none');
    const n = G.crowd.nearestToTalk(p.x, p.z); if (!n) throw new Error('v01_cold: nobody to talk to on Torget');
    n.talk = null; X.keepClear(p, 9, n);
    let dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz); const ux = dx / d, uz = dz / d;
    p.x = n.x - ux * 1.9; p.z = n.z - uz * 1.9; G.view.camYaw = p.h = Math.atan2(ux, -uz);   // close enough to talk, facing them
    // over your shoulder, wide of your head, so their face is clear of it; pushing in on them
    X.setCam(cam => { const k = X.ss(X.k), back = X.lerp(1.9, 1.1, k), side = X.lerp(1.5, 1.05, k);
      const x = p.x - ux * back + uz * side, z = p.z - uz * back - ux * side; X.lens(cam, X.lerp(38, 28, k));
      cam.position.set(x, G.hAt(x, z) + 1.7, z); cam.lookAt(n.x, G.hAt(n.x, n.z) + 1.45, n.z); });
    __step(4);
    window.__frame = (i, n2) => { X.k = i / (n2 - 1); X.hideToast(); X.fade(1 - X.ss(i / 18));
      if (i === 15) { const roll = G.crowd.lineRnd; G.crowd.lineRnd = () => (${LINE_AT.torget} + 0.5) / 20; G.crowd.talkTo(n); G.crowd.lineRnd = roll; X.mark('talk', i); }
      if (i >= 30) X.say('En Vrigstadbo', ${JSON.stringify(LINE.torget[0])}, ${JSON.stringify(LINE.torget[1])}, X.io(i, 30, n2 - 3, 6)); };`) },

  // the version slams in on black, on the beat after the line
  { name: 'v02_version', n: 60, ...src(`const X = __X; X.mode('cine'); X.fade(1);
    window.__frame = (i, n) => X.card('<p>Summer in Vrigstad</p><h1>${VERSION}</h1>', X.io(i, 0, n - 2, 2));`) },

  // ---------- act one, the lake. Slättsjöbadet (#2759, #2758): a crane down out of the sky over the beach, the jetties and the
  // diving tower, someone on the sand saying what they think of the water
  { name: 'v03_beach', n: 180, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.wideShadows();
    for (const line of ['time noon', 'time hold', 'go slattsjobadet']) G.commands.run(line, 'script');
    __step(20); X.hideToast();
    const fx = Math.sin(p.h), fz = -Math.cos(p.h), c = { x: p.x + fx * 45, z: p.z + fz * 45 };   // what you face from the sand: the jetties
    X.sunAt = c;
    X.setCam(cam => { const k = X.ss(X.k), back = X.lerp(70, 8, k), up = X.lerp(60, 2.2, k), side = X.lerp(-25, -4, k);
      const x = p.x - fx * back + fz * side, z = p.z - fz * back - fx * side; X.lens(cam, 46);
      cam.position.set(x, G.hAt(p.x, p.z) + up, z); cam.lookAt(c.x, G.hAt(p.x, p.z) + X.lerp(0, 2, k), c.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      ${tag('New', 'Slättsjöbadet', 6, 'n - 2')}
      if (i >= 50) X.say('En badgäst', ${JSON.stringify(LINE.lake[0])}, ${JSON.stringify(LINE.lake[1])}, X.io(i, 50, n - 4, 6)); };`) },

  // the diving tower (#3061): up the ladder off camera, then a scored dive off its open end, W held from the take-off to
  // the water for one clean somersault. Slow motion from the moment you leave the platform, back to full speed for the
  // splash, and the score the game gives it as the tag. The camera stands on the water, beside the drop, looking up
  { name: 'v04_dive', n: 120, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'god on', 'go hopptornet']) G.commands.run(line, 'script');
    __step(10); X.hideToast();
    // up the ladder, held forward, until you stand on the top (the smoke test's check, tests/e2e/smoke.spec.js): a dive
    // starts only within a metre of the open end, which is where the climb leaves you
    const y0 = p.y, st = () => window.__joyride.state(), onTop = () => { const t = st(); return t.climb === null && t.y === t.floor && t.floor > 4; };
    G.keys.up = true;
    for (let s = 0; s < 1800 && !onTop(); s++) __step(1);
    G.keys.up = false; __step(2);
    if (!onTop()) throw new Error('v04_dive: never got to the top of the tower (y ' + p.y.toFixed(2) + ')');
    const H = p.h; G.view.camPitch = 0.1;   // facing the open end, as the climb leaves you
    const top = p.y, fx = Math.sin(H), fz = -Math.cos(H), rx = Math.cos(H), rz = Math.sin(H);
    const ex = p.x + fx * 2.5, ez = p.z + fz * 2.5;   // where you go over the edge, about
    const cx = ex + fx * 3 + rx * 9, cz = ez + fz * 3 + rz * 9;
    X.setCam(cam => { X.lens(cam, 42); cam.position.set(cx, y0 + 0.8 + X.k * 0.6, cz); cam.lookAt(X.lerp(ex, p.x, 0.5), X.lerp(top + 0.6, p.y + 0.6, 0.6), X.lerp(ez, p.z, 0.5)); });
    let slow = -1, score = -1, jumped = -1;
    const x0 = p.x, z0 = p.z;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i === 15) G.keys.up = true;
      // the climb leaves you about 1.3 m from the top board's open end: a jump from a standstill lands back on the planks,
      // which ends the dive with nothing said (loop.ts's diveStep), so take a few steps first and jump while still on the
      // board, Space with W held as the smoke test dives, queued as Space queues it (main.ts's jump)
      const walked = Math.hypot(p.x - x0, p.z - z0);
      if (jumped < 0 && i > 15 && !onTop()) throw new Error('v04_dive: walked off the top before the jump (walked ' + walked.toFixed(2) + ' m)');
      if (jumped < 0 && walked >= 0.5) { jumped = i; G.game.jumpQ = true; X.mark('jump', i); }
      if (slow < 0 && jumped >= 0 && p.y < top - 0.25 && !p.swimming) { slow = i; X.slow(0.25); X.mark('leap', i); }
      if (slow >= 0 && (p.swimming || i - slow > 54) && window.__speed < 1) { X.slow(1); X.mark('splash', i); G.keys.up = false; }
      const d = window.__joyride.state().dive;
      if ((jumped >= 0 && i === jumped + 2 && !d.active) || (i === 75 && jumped < 0)) { const t = window.__joyride.state(); throw new Error('v04_dive: the jump took no dive: ' + JSON.stringify({ jumped, walked: Math.hypot(p.x - x0, p.z - z0).toFixed(2), y: t.y, floor: t.floor, climb: t.climb, dive: d, queued: G.game.jumpQ, top, at: [p.x.toFixed(2), p.z.toFixed(2)] })); }
      if (d.last && score < 0) { score = i; X.mark('score', i); X.hideToast(); }
      X.hideToast();
      if (score < 0) ${tag('New', 'The diving tower', 8, 'n - 2')}
      else X.tag(d.last.kind === 'magplask' ? 'Magplask!' : 'Dive ' + d.last.score + ' of 10', 'Somersault, twist, get a score', X.io(i, score, n - 2, 4)); };`) },

  // swimming (#2799) until your strength runs out (#2812): the trailer's one silence, the swimmer seen low over the water, and
  // the game's own Drunknad! card. Stamina is set nearly empty so it runs out within the shot
  { name: 'v05_drown', n: 120, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'god off', 'go slattsjon']) G.commands.run(line, 'script');
    __step(10); X.hideToast(); G.keys.up = true;
    for (let s = 0; s < 1200 && !p.swimming; s++) __step(1);
    if (!p.swimming) throw new Error('v05_drown: never got deep enough to swim');
    __step(45); G.commands.run('stamina 3', 'script'); X.hideToast();
    let sy = G.waterLevelAt(p.x, p.z);   // the surface: a swimmer is drawn there while y stays on the bed
    const card = document.getElementById('title-card'); card.style.zIndex = 60;   // over the fade, so it shows on black
    X.setCam(cam => { const w = G.waterLevelAt(p.x, p.z); if (w > -1e9) sy = w; const fx = Math.sin(p.h), fz = -Math.cos(p.h), x = p.x + fx * 3.4 - fz * 1.4, z = p.z + fz * 3.4 + fx * 1.4;
      X.lens(cam, 38); cam.position.set(x, sy + 0.45 + X.k * 0.7, z); cam.lookAt(p.x, sy + 0.25, p.z); });
    let gone = -1;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (!card.hidden && gone < 0) { gone = i; X.mark('drowned', i); }
      const dark = gone < 0 ? 0 : Math.min(1, (i - gone + 1) / 3); X.fade(dark);
      X.tag('New', 'Swim, while your strength lasts', X.io(i, 6, n - 2, 5) * (1 - dark)); };   // up until the picture goes to black for the card`) },

  // out of that silence, the jetski (#2801) bursts past at water level, the groove back with it: a lap of Slättsjön, the hire
  // from the camping. Filmed alongside, low
  { name: 'v06_jetski', n: 120, query: '&wind=250,6', ...src(`const G = __G, X = __X; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'macro vattenskoter']) G.commands.run(line, 'script');
    const ski = G.game.pcar; if (!ski || ski.type !== 'jetski') throw new Error('v06_jetski: not on the jetski');
    const pts = [[-469, -675], [-469, -720], [-465, -800], [-430, -870], [-390, -920], [-420, -970], [-475, -960], [-490, -870], [-480, -760]];
    X.autopilot(pts, { look: 18 }); __step(75); X.hideToast();
    // alongside, low over the water: from the jetski as drawn, since the ground under the lake is its bed
    let sh = ski.h;
    X.setCam(cam => { sh += Math.atan2(Math.sin(ski.h - sh), Math.cos(ski.h - sh)) * 0.12; const fx = Math.sin(sh), fz = -Math.cos(sh), wy = ski.mesh ? ski.mesh.position.y : G.hAt(ski.x, ski.z);
      const x = ski.x - fz * 4.6 + fx * (1.5 + 4 * X.k), z = ski.z + fx * 4.6 + fz * (1.5 + 4 * X.k); X.lens(cam, 46);
      cam.position.set(x, wy + 0.6, z); cam.lookAt(ski.x - fx * 5, wy + 0.5, ski.z - fz * 5); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 0) X.mark('ski', i);
      ${tag('New', 'Hire a jetski at the camping', 10, 'n - 2')} };`) },

  // the horses at Månsagården (PRs 2872, 2890), in the lab: up on one and away across the paddock at a gallop, filmed beside it
  { name: 'v07_horses', pr: 2890, n: 120, query: '&lab=horses', setup: async () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold']) G.commands.run(line, 'script');
    p.x = -451; p.z = 399; __step(5);
    // the lab's code comes in after the page: wait for the herd, then up on the nearest horse (Vrigstad Express, by the gate)
    for (let t = 0; t < 120 && !G.game.ride; t++) { p.x = -458; p.z = 410.5; __step(2); G.commands.run('ride-horse', 'script'); await new Promise(r => setTimeout(r, 100)); }
    const horse = G.game.ride; if (!horse) throw new Error('v07_horses: never got up on a horse');
    X.hideToast(); horse.x = -449; horse.z = 397; horse.h = Math.atan2(-34, 44);   // the far corner, facing across the paddock
    G.keys.up = true; G.keys.run = true; __step(70); X.hideToast();
    X.setCam(X.rigSide(7.5, 3, 1.3));
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 0) X.mark('gallop', i);
      X.tag('In the lab', 'Ride the horses at Månsagården', X.io(i, 8, n - 2, 5)); }; } },

  // ---------- act two, trouble. Galne Gunnar's notice on Torget's tree (#2706), read as the game shows it, full frame
  { name: 'v08_note', n: 90, ...src(`const G = __G, X = __X, p = G.player; X.start();
    for (const line of ['time noon', 'time hold', 'go torget']) G.commands.run(line, 'script');
    __step(10); p.x = -14.6; p.z = 25.8; G.view.camYaw = p.h = -0.91; __step(6); G.action(); __step(6); X.hideToast();
    const note = document.getElementById('note-screen');
    if (!note || note.hidden) throw new Error('v08_note: the notice did not open');
    const ui = document.getElementById('ui'); if (ui && !ui.contains(note)) ui.style.visibility = 'hidden';
    X.bars(false);   // the note is taller than the letterboxed frame
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.fade(i > n - 8 ? (i - (n - 8)) / 8 : 0); };`) },

  // the note's way in: the arena's training room and its mixed track (#2805), in at a run with the Kpisten
  { name: 'v09_arena', n: 120, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'god on', 'arena stage mixed', 'arena take kpisten', 'weapon kpisten']) G.commands.run(line, 'script');
    __step(20); X.hideToast();
    const H = p.h;   // the game's own camera, which knows the training room's walls, behind you down the track
    X.pre.push(() => { let best = null, bd = 40; for (const q of G.crowd.npcs) if (q.fighter && !(q.fighter.outS > 0)) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
      if (best) G.view.camYaw = Math.atan2(best.x - p.x, -(best.z - p.z)); else G.view.camYaw = H; });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i === 4) G.keys.up = true;
      if (i === 34) { X.key('KeyC', true); X.key('KeyX', true); X.mark('fire', i); }
      if (i === 104) { X.key('KeyX', false); X.key('KeyC', false); }
      if (G.crowd.npcs.some(q => q.fighter && q.fighter.outS > 0)) X.mark('down', i);
      ${tag('New at the arena', 'A mixed track', 8, 110)} };`) },

  // melee, out of the lab for everyone (#2816): a kick on Torget, slowed down as it lands, and what they drop (#2821) as real
  // Swedish notes (#2857). The star a kick costs is called off, so the police stay out of it
  { name: 'v10_melee', n: 180, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time 15', 'time hold', 'go torget']) G.commands.run(line, 'script');
    __step(30); G.commands.run('go person', 'script'); __step(2); X.hideToast();
    document.getElementById('speech-bubbles')?.style.setProperty('display', 'none');
    const n = G.crowd.nearestToTalk(p.x, p.z); if (!n) throw new Error('v10_melee: nobody on Torget');
    X.keepClear(p, 10, n);
    const a = Math.atan2(n.x - p.x, -(n.z - p.z)); p.x = n.x - Math.sin(a) * 1.0; p.z = n.z + Math.cos(a) * 1.0; G.view.camYaw = p.h = a; __step(2);
    const mx = (p.x + n.x) / 2, mz = (p.z + n.z) / 2, rx = Math.cos(a), rz = Math.sin(a);
    // wide enough for where the kick sends them: off to the side, looking a little ahead of the two of you
    X.setCam(cam => { const x = mx + rx * 7.5 + Math.sin(a) * 1.5, z = mz + rz * 7.5 - Math.cos(a) * 1.5; X.lens(cam, 44);
      cam.position.set(x, G.hAt(x, z) + 1.3, z); cam.lookAt(mx + Math.sin(a) * 2.2, G.hAt(mx, mz) + 0.7, mz - Math.cos(a) * 2.2); });
    let slow = -1;
    window.__frame = (i, n2) => { X.k = i / (n2 - 1); X.hideToast();
      if (i === 15) X.key('KeyC', true); if (i === 17) X.key('KeyC', false);
      if (slow < 0 && n.down) { slow = i; X.slow(0.3); X.mark('down', i); }
      if (slow >= 0 && i - slow === 30) X.slow(1);
      if (i === 75) { G.commands.run('stars 0', 'script'); G.commands.run('drop money 500', 'script'); X.mark('drop', i); }
      if (i > 75) G.commands.run('stars 0', 'script');   // a witness (#2904) may call the kick in: the police stay out of the notes
      if (i === 118) G.keys.up = true;   // over to the notes, which you take by walking over them
      if (i === 150) G.keys.up = false;
      X.hideToast();
      if (slow >= 0) X.say('Den du sparka', 'Aj! Va gör du?!', 'Ow! What are you doing?!', X.io(i, slow + 2, slow + 44, 4));
      ${tag('New', 'Melee, for everyone', 6, 71)}
      if (i > 77) X.tag('New', 'Money in real Swedish notes', X.io(i, 78, n2 - 2, 5)); };`) },

  // the notes up close: a fan of them on the cobbles, glowing in the colour of the biggest, the camera turning round them low
  { name: 'v11_notes', n: 60, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'go torget']) G.commands.run(line, 'script');
    __step(10); G.commands.run('drop money 1000', 'script');   // after a step: go moves you on the next one, and the drop lands ahead of where you are
    __step(20); X.hideToast(); X.keepClear(p, 8);
    const fx = Math.sin(p.h), fz = -Math.cos(p.h), c = { x: p.x + fx * 2.5, z: p.z + fz * 2.5 };
    const gy = G.hAt(c.x, c.z);
    X.setCam(cam => { const a = p.h + Math.PI * 0.6 + X.k * 0.9, x = c.x + Math.sin(a) * 1.5, z = c.z - Math.cos(a) * 1.5; X.lens(cam, 34);
      cam.position.set(x, gy + 0.55, z); cam.lookAt(c.x, gy + 0.12, c.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 0) X.mark('glow', i);
      ${tag('New', 'Money in real Swedish notes', 4, 56)} };`) },

  // ---------- act three, the drive: on Tallåsen's pitch at dusk, the Volvo slides a circle on the player's car's new physics,
  // Rapier for everyone (#2551), the sparks turning as the turbo charges, and lets go in the boost's fire (#2792)
  { name: 'v12_drift', n: 180, query: '&clouds=clear&lights=on', startMs: DEC_DUSK, ...src(`const G = __G, X = __X; X.start(); X.mode('cine');
    for (const line of ['time hold', 'go tallasen', 'car volvo240', 'enter', 'go tallasen']) G.commands.run(line, 'script');
    const car = G.game.pcar; if (!car) throw new Error('v12_drift: no car on the pitch');
    X.keepClear(car, 90); __step(10); X.hideToast();
    const fx = Math.sin(car.h), fz = -Math.cos(car.h), rx = Math.cos(car.h), rz = Math.sin(car.h);
    const cx = car.x + fx * 14 - rx * 16, cz = car.z + fz * 14 - rz * 16;   // off the side of the pitch, ahead of where the slide begins
    X.setCam(cam => { X.lens(cam, 40); cam.position.set(cx, G.hAt(cx, cz) + 1.1, cz); cam.lookAt(car.x, G.hAt(car.x, car.z) + 0.7, car.z); });
    G.joy.y = 1; __step(12);   // rolling, straight: the shot takes it up to speed
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); G.joy.y = 1;
      if (i === 30) { G.keys.brake = true; X.mark('slide', i); }
      if (i >= 30 && i < 120) G.joy.x = -0.85;
      if (i === 120) { G.keys.brake = false; G.joy.x = 0; X.mark('boost', i); }
      if (i < 117) ${tag('New', 'A car that drives on real physics', 10, 116)}
      else X.tag('New', 'Drift for sparks, let go for fire', X.io(i, 121, n - 2, 5)); };`) },

  // three stars, and the police block the road ahead (#2814): the camera waits behind the roadblock, the Volvo comes at it
  { name: 'v13_roadblock', n: 180, ...src(`const G = __G, X = __X; X.start(); X.mode('cine');
    for (const line of ['time 19', 'time hold', 'god on', 'car volvo240', 'enter', 'go vaxjovagen']) G.commands.run(line, 'script');
    const car = G.game.pcar; if (!car) throw new Error('v13_roadblock: no car');
    const pts = X.route(car.x, car.z, car.h, 1600, 1); X.clearTraffic(pts); X.autopilot(pts, { max: 27 });   // about 97 km/h: the run from 115 m fills the shot up to the hit
    G.commands.run('stars 3', 'script');
    X.pre.push(() => { G.wanted.blockGap = 0; G.wanted.blockCheck = 0; });   // look for a spot every step, so the block comes soon
    for (let s = 0; s < 1500 && !G.wanted.blocks.length; s++) __step(1);
    const b = G.wanted.blocks[0]; if (!b) throw new Error('v13_roadblock: no roadblock was set');
    for (let s = 0; s < 900 && Math.hypot(car.x - b.x, car.z - b.z) > 115; s++) __step(1);   // within the game's 120 m for a car's model, measured from you: further, the block's cars are boxes
    X.hideToast();
    const ux = (b.x - car.x), uz = (b.z - car.z), d = Math.hypot(ux, uz), dx = ux / d, dz = uz / d;   // from you to the block
    // beside the road, 26 m short of the block on your side: the block ahead in the frame, the Volvo comes up from behind and past
    const cx = b.x - dx * 26 - dz * 6, cz = b.z - dz * 26 + dx * 6;
    let hit = -1;
    X.setCam(cam => { X.lens(cam, 40); cam.position.set(cx, G.hAt(cx, cz) + 1.4, cz);
      const k = Math.min(1, Math.max(0, 1 - Math.hypot(car.x - b.x, car.z - b.z) / 60)); cam.lookAt(X.lerp(b.x - dx * 10, b.x, k), G.hAt(b.x, b.z) + 1.1, X.lerp(b.z - dz * 10, b.z, k)); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (hit < 0 && Math.hypot(car.x - b.x, car.z - b.z) < 7) { hit = i; X.mark('hit', i); }
      if (hit >= 0) X.say('Du', 'Va fan, vem satte dit den där?!', 'What the hell, who put that there?!', X.io(i, hit + 3, n - 2, 4));
      ${tag('New', 'Roadblocks at three stars', 10, 'n - 2')} };`) },

  // Hagabanan's motocross (#2701): a hard crash throws you over the bars. Slow motion as you go, and the picture holds still
  // in the air: the drive act's last frame
  { name: 'v14_crash', n: 120, ...src(`const G = __G, X = __X; X.start(); X.mode('cine');
    for (const line of ['time 19', 'time hold', 'go hagabanan', 'car husqvarna-250cr', 'enter', 'go hagabanan', 'god off']) G.commands.run(line, 'script');
    const bike = G.game.pcar; if (!bike) throw new Error('v14_crash: not on the bike');
    __step(10); X.hideToast();
    const fx = Math.sin(bike.h), fz = -Math.cos(bike.h), rx = Math.cos(bike.h), rz = Math.sin(bike.h);
    const wall = X.makeCar('volvo', '#7a2530', bike.x + fx * 30, bike.z + fz * 30, bike.h + Math.PI / 2);
    const cx = wall.x - fx * 4 + rx * 9, cz = wall.z - fz * 4 + rz * 9, lx = wall.x - fx * 3, lz = wall.z - fz * 3;
    X.setCam(cam => { X.lens(cam, 40); cam.position.set(cx, G.hAt(cx, cz) + 1.1, cz); cam.lookAt(lx, G.hAt(lx, lz) + 1.2, lz); });
    let off = -1, freeze = -1;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); G.keys.up = true; G.joy.y = 1;
      if (i === 2) bike.v = Math.max(bike.v, 17);
      if (off < 0 && !G.game.inCar) { off = i; X.slow(0.25); X.mark('thrown', i); }
      if (off >= 0 && freeze < 0 && i - off >= 24 && i % 15 === 0) { freeze = i; X.slow(0); X.mark('freeze', i); }
      if (off >= 0) X.say('Du', 'Hoppsan. Dä där va inte meningen.', 'Oops. That was not the plan.', X.io(i, off + 6, n - 2, 4));
      ${tag('New', 'Crash hard, fly far', 6, 'n - 2')} };`) },

  // ---------- the montage: the small things, a beat or two each, cut on the music
  // eye glints (#2865), on your cat, close
  { name: 'm1_eyes', n: 30, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['go torget', 'time noon', 'time hold', 'adopt cat']) G.commands.run(line, 'script');
    __step(60); X.hideToast();
    const cat = G.colony.owned || G.colony.cats.find(k => k.owned); if (!cat) throw new Error('m1_eyes: no cat');
    X.keepClear(p, 6); cat.x = p.x + Math.sin(p.h) * 1.6; cat.z = p.z - Math.cos(p.h) * 1.6; cat.h = p.h + Math.PI; __step(2);
    const gy = G.hAt(cat.x, cat.z);
    X.setCam(cam => { const h = cat.h || 0, x = cat.x + Math.sin(h) * 0.75, z = cat.z - Math.cos(h) * 0.75; X.lens(cam, 32);
      cam.position.set(x, gy + 0.3, z); cam.lookAt(cat.x, gy + 0.24, cat.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); ${tag('New', 'A glint in every eye', 2, 28)} };`) },

  // your cat in the cargo moped's load bed (#2796)
  { name: 'm2_catbed', n: 120, ...src(`const G = __G, X = __X; X.start(); X.mode('cine');
    for (const line of ['time 15', 'time hold', 'go torget', 'adopt cat', 'car mcb-1189', 'enter']) G.commands.run(line, 'script');
    __step(45); X.hideToast();
    const car = G.game.pcar; if (!car) throw new Error('m2_catbed: not on the moped');
    const pts = X.route(18.1, 32.7, 0, 400, 1); X.clearTraffic(pts);
    X.autopilot(X.from(pts, 0), { max: 5 }); __step(60); X.hideToast();   // under way
    // beside the load bed from the first frame, on the moped's own heading, so the cat in the bed is in the middle of the frame
    X.setCam(cam => { const fx = Math.sin(car.h), fz = -Math.cos(car.h), x = car.x - fz * 4.4 - fx * 0.8, z = car.z + fx * 4.4 - fz * 0.8, y = car.mesh ? car.mesh.position.y : G.hAt(car.x, car.z);
      X.lens(cam, 42); cam.position.set(x, y + 1.6, z); cam.lookAt(car.x - fx * 0.5, y + 1.0, car.z - fz * 0.5); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); ${tag('New', 'Cats ride in the flakmoped', 4, 'n - 2')} };`) },

  // a hug for your cat (#2713)
  { name: 'm3_hug', n: 120, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['go torget', 'time 15', 'time hold', 'adopt cat']) G.commands.run(line, 'script');
    __step(90); X.hideToast(); X.keepClear(p, 6);
    const cat = G.colony.owned || G.colony.cats.find(k => k.owned); if (!cat) throw new Error('m3_hug: no cat');
    cat.x = p.x + Math.sin(p.h) * 0.9; cat.z = p.z - Math.cos(p.h) * 0.9; __step(1);
    G.colony.pet(cat); if (!G.colony.petting) throw new Error('m3_hug: the cat was out of reach'); G.colony.petting.move = 'hug';
    __step(22); X.hideToast();   // the cat on its way in: the shot opens as you take it up
    X.setCam(cam => { const fx = Math.sin(p.h), fz = -Math.cos(p.h), x = p.x + fx * 3.3 - fz * 1.2, z = p.z + fz * 3.3 + fx * 1.2; X.lens(cam, 36);
      cam.position.set(x, G.hAt(p.x, p.z) + 1.3, z); cam.lookAt(p.x, G.hAt(p.x, p.z) + 1.05, p.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); ${tag('New', 'Pet your cat. Hug it', 4, 'n - 2')} };`) },

  // Lillebror's RC car lapping Torget by itself (#2876, merged after this cut was rendered), from down at its height
  { name: 'm4_rc', n: 120, setup: async () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time 15', 'time hold', 'go torget']) G.commands.run(line, 'script');
    const find = () => G.cars.find(c => c.type === 'rc' && c.mode !== 'remote');
    for (let t = 0; t < 150 && !find(); t++) { __step(2); await new Promise(r => setTimeout(r, 100)); }
    const rc = find(); if (!rc) throw new Error('m4_rc: no RC car on Torget');
    __step(120); X.hideToast();
    // ahead of it, low, from the car as drawn (hAt on Torget can read the square's own surface, not the cobbles it runs on)
    X.setCam(cam => { const h = rc.h, y = rc.mesh ? rc.mesh.position.y : G.hAt(rc.x, rc.z), x = rc.x + Math.sin(h) * 2.2 + Math.cos(h) * 0.9, z = rc.z - Math.cos(h) * 2.2 + Math.sin(h) * 0.9; X.lens(cam, 40);
      cam.position.set(x, y + 0.3, z); cam.lookAt(rc.x, y + 0.1, rc.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.tag('New', 'Lillebror laps Torget', X.io(i, 4, n - 2, 5)); }; } },

  // Lillebror's RC plane, lent to everyone now (#2854): off the stand and up over Torget, on the toy's own chase camera,
  // banking round the square
  { name: 'm8_plane', n: 120, setup: async () => { const G = __G, X = __X; X.start(); X.mode('cine');
    for (const line of ['time 15', 'time hold', 'go rc']) G.commands.run(line, 'script');
    // the toys' code comes in after the page, for everyone: wait until rc takes a line
    // (rc is registered once that code is in: until then the line is an unknown command). Once only: each run sends the plane home
    let out = null;
    for (let t = 0; t < 150; t++) { __step(2); out = G.commands.execute('rc play plane standard free', 'script'); if (out.ok || !/^Unknown command/.test(out.text)) break; await new Promise(r => setTimeout(r, 100)); }
    if (!out || !out.ok) throw new Error('m8_plane: no plane to fly (' + (out ? out.text : 'nothing') + ')');
    X.hideToast();
    // up and away: climb out over the square, then a long bank
    G.joy.y = 0.7; G.joy.x = 0; __step(80); G.joy.y = 0.25; G.joy.x = 0.35; __step(40); X.hideToast();
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 0) X.mark('plane', i);
      G.joy.y = i < 40 ? 0.15 : -0.1; G.joy.x = i < 70 ? 0.45 : -0.3;
      X.tag('New', 'Lillebror lends his RC toys', X.io(i, 4, n - 2, 5)); }; } },

  // a shotgun's kick (#2732): EPA-lillebror fires the Hagelbössa and it rocks him back on his heels, slowed down as it lands
  { name: 'm9_kick', n: 120, query: '&character=lillebror', ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time 15', 'time hold', 'go torget', 'god on', 'give hagelbossa', 'weapon hagelbossa']) G.commands.run(line, 'script');
    __step(30); X.hideToast(); X.keepClear(p, 14);
    const h = p.h, fx = Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h);
    p.x += fx * 7; p.z += fz * 7; __step(2);   // out from under Torget's trees, onto the open square
    // something to hit: a parked Volvo broadside, close enough that the buckshot finds its glass
    X.makeCar('volvo', '#7a2530', p.x + fx * 8, p.z + fz * 8, h + Math.PI / 2); __step(4);
    // side on, a little ahead, low: the lean back reads against the sky
    // from where the player is drawn (T), not p, which the aim can turn
    X.setCam((cam, T) => { const x = T.x + rx * 5.5 + fx * 2.4, z = T.z + rz * 5.5 + fz * 2.4, gy = G.hAt(T.x, T.z); X.lens(cam, 40);
      cam.position.set(x, gy + 1.25, z); cam.lookAt(T.x + fx * 1.2, gy + 1.0, T.z + fz * 1.2); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i === 2) X.key('KeyC', true);   // aimed from the start: C aims, X fires
      if (i === 20) { X.key('KeyX', true); X.slow(0.3); X.mark('bang', i); }
      if (i === 22) X.key('KeyX', false);
      if (i === 60) X.slow(1);
      if (i === 84) X.key('KeyX', true); if (i === 86) X.key('KeyX', false);
      ${tag('New', 'Big guns kick back', 6, 'n - 2')} };`) },

  // the minimap's layers (#2823), the ostkaka mark among them: the game's own screen, with its layers menu open
  { name: 'm5_minimap', n: 30, ...src(`const G = __G, X = __X; X.start();
    for (const line of ['time noon', 'time hold', 'go torget', 'drop ostkaka', 'settings minimap-ostkaka on']) G.commands.run(line, 'script');
    __step(20); X.hideToast(); X.key('KeyO', true); X.key('KeyO', false); __step(4); ${TAG_LOW}
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); ${tag('New', 'Choose what the minimap shows', 2, 28)} };`) },

  // empty cans into the pantmaskin at Hemköp (#2821), the receipt ticking up
  { name: 'm6_pant', n: 30, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time noon', 'time hold', 'go hemkop', 'give tomburk 12']) G.commands.run(line, 'script');
    __step(10); X.keepClear(p, 6); G.action(); __step(15); X.hideToast();
    const fx = Math.sin(p.h), fz = -Math.cos(p.h), rx = Math.cos(p.h), rz = Math.sin(p.h);
    X.setCam(cam => { const x = p.x + rx * 2.8 - fx * 1.6, z = p.z + rz * 2.8 - fz * 1.6; X.lens(cam, 40);
      cam.position.set(x, G.hAt(p.x, p.z) + 1.7, z); cam.lookAt(p.x + fx * 0.8, G.hAt(p.x, p.z) + 1.2, p.z + fz * 0.8); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); ${tag('New', 'Pant your cans at Hemköp', 2, 28)} };`) },

  // every weapon its own picture (#2817): the wheel held open, the game's own screen
  { name: 'm7_weapons', n: 120, setup: async () => { const G = __G, X = __X; X.start();
    for (const line of ['time 15', 'time hold', 'go torget', 'macro weapon-icons']) G.commands.run(line, 'script');
    // the pictures are drawn in idle moments, a gun at a time: give them real time
    for (let t = 0; t < 80 && document.querySelectorAll('.lab-weapon img.tile, #lab-wheel img').length < 1; t++) { __step(2); await new Promise(r => setTimeout(r, 120)); }
    for (let t = 0; t < 30; t++) { __step(1); await new Promise(r => setTimeout(r, 60)); }
    X.hideToast();
    Object.assign(document.querySelector('#tx .tag').style, { top: 'auto', bottom: 'calc(9.5% + 26px)' });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 24) X.key('KeyQ', true); X.tag('New', 'Every gun, its own picture', X.io(i, 2, n - 2, 5)); }; } },

  // Pastorn at the church (#3021), grey hair in a bun (#3055): she turns from her stroll as you come up and greets a new face, losing the verse halfway.
  // Over your shoulder, pushing in, as the cold open is; her plate of answers and her bubble hidden, as the subtitle says it
  { name: 'v19_pastorn', n: 180, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time 16', 'time hold', 'go pastorn']) G.commands.run(line, 'script');
    __step(10); X.hideToast(); X.keepClear(p, 12);
    document.getElementById('speech-bubbles')?.style.setProperty('display', 'none');
    const kmenu = document.getElementById('kmenu'); if (kmenu) kmenu.style.visibility = 'hidden';
    // go pastorn stands you 2.2 m from her, facing a little past her (GO_PASTORN_SIDE_RAD / 2 in main.ts): she is there
    const a = p.h + 0.3, px = p.x + Math.sin(a) * 2.2, pz = p.z - Math.cos(a) * 2.2, ux = Math.sin(a), uz = -Math.cos(a);
    X.setCam(cam => { const k = X.ss(X.k), back = X.lerp(2.2, 1.3, k), side = X.lerp(1.6, 1.1, k);
      const x = p.x - ux * back + uz * side, z = p.z - uz * back - ux * side; X.lens(cam, X.lerp(38, 30, k));
      cam.position.set(x, G.hAt(x, z) + 1.7, z); cam.lookAt(px, G.hAt(px, pz) + 1.45, pz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (kmenu) kmenu.style.visibility = 'hidden';
      if (i === 15) { G.action(); X.mark('talk', i); }   // E: she stops and turns to you
      if (i >= 30) X.say('Pastorn', 'Nämen, ett nytt ansikte! Som dä står skrivet: välkommen, främling. Ungefär så.', 'Well, a new face! As it is written: welcome, stranger. Something like that.', X.io(i, 30, n - 3, 6));
      ${tag('New', 'Pastorn at the church', 6, 'n - 2')} };`) },

  // the hair salon on Torget (#2950), one of the new rooms you walk into (#2949): sat in the barber chair, the game's own
  // camera on your face in the mirror, a haircut tried a beat at a time
  { name: 'm10_salon', n: 120, ...src(`const G = __G, X = __X; X.start();
    for (const line of ['time 15', 'time hold', 'go frisor', 'barber-chair']) G.commands.run(line, 'script');
    __step(20); X.hideToast();
    if (!document.querySelector('[data-act^="pick:"], [data-act^="part:"]')) throw new Error('m10_salon: the barber chair opened no builder');
    ${TAG_LOW}
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i >= 15 && i % 15 === 0 && i <= 90) { const d = 'Digit' + (1 + (i / 15) % 6); X.key(d, true); X.key(d, false); X.mark('cut' + i / 15, i); }
      ${tag('New', 'A haircut at Permanenten', 4, 'n - 2')} };`) },

  // Prickskytt (#2914): up the church tower's scaffold with the Älgstudsare, the scope on the party at the inn below.
  // The game's own camera, from your own eyes, the view drifting across the party; no shot, as the aim isn't staged.
  // The perch faces the inn level, which looks over the trees into the haze: the scope is brought down on the Halmgubbe
  // nearest the party's middle, the yaw set and the aim's own pitch (pickadoll's) turned as a locked mouse turns it
  { name: 'm11_sniper', n: 120, ...src(`const G = __G, X = __X, p = G.player; X.start();
    for (const line of ['time 17', 'time hold', 'prickskytt again']) G.commands.run(line, 'script');
    __step(30); X.hideToast();
    if (!window.__joyride.state().sniper) throw new Error('m11_sniper: prickskytt did not start');
    X.key('KeyC', true); __step(15); X.hideToast(); ${TAG_LOW}
    const party = G.crowd.npcs.filter(q => q.fighter && Math.hypot(q.x - p.x, q.z - p.z) < 260);
    if (!party.length) throw new Error('m11_sniper: no party below the tower to aim at');
    const mx = party.reduce((s, q) => s + q.x, 0) / party.length, mz = party.reduce((s, q) => s + q.z, 0) / party.length,
      t = party.reduce((b, q) => Math.hypot(q.x - mx, q.z - mz) < Math.hypot(b.x - mx, b.z - mz) ? q : b), ty = G.hAt(t.x, t.z) + 1.2;
    const gl = document.getElementById('gl'), dir = new G.THREE.Vector3(), c = G.camera.position;
    const pitchErr = () => { G.camera.getWorldDirection(dir); return Math.atan2(ty - c.y, Math.hypot(t.x - c.x, t.z - c.z)) - Math.asin(dir.y); };
    const move = px => { for (let left = px; Math.abs(left) > 0.5; left -= Math.sign(left) * Math.min(120, Math.abs(left)))
      gl.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, movementY: Math.sign(left) * Math.min(120, Math.abs(left)) })); };
    G.view.camYaw = Math.atan2(t.x - p.x, -(t.z - p.z)); __step(3);
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => gl });
    let err = pitchErr(); move(40); __step(3);   // a probe, for how far the scope turns for a pixel, which its magnification sets
    // rad for a pixel: a move down lowers the aim, nearer a target below, so what is left to turn grows toward 0
    const perPx = (pitchErr() - err) / 40; if (!(perPx > 0)) throw new Error('m11_sniper: moving the mouse did not turn the scope');
    for (let k = 0; k < 12 && Math.abs(err = pitchErr()) > 0.002; k++) { move(-err / perPx); __step(3); }
    delete document.pointerLockElement;
    if (Math.abs(err) > 0.01) throw new Error('m11_sniper: the scope never came down on the party (off by ' + err.toFixed(3) + ' rad)');
    const yaw0 = G.view.camYaw;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      G.view.camYaw = yaw0 + X.lerp(-0.05, 0.05, X.ss(X.k));
      ${tag('New', 'Prickskytt from the church tower', 4, 'n - 2')} };`) },

  // and the fixes, when there are enough to name, over black
  { name: 'v15_fixes', n: 60, ...src(`const X = __X; X.mode('cine'); X.fade(1);
    window.__frame = (i, n) => X.card('<p>And</p><h2>${FIXES} fixes</h2>', X.io(i, 1, n - 2, 3));`) },

  // ---------- the title: the day goes down over Slättsjöbadet in a few seconds, the clock run by hand, and the title comes up
  // over the dusk
  { name: 'v16_title', n: 240, query: '&clouds=scattered', ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.wideShadows();
    for (const line of ['time 20', 'time hold', 'go slattsjobadet']) G.commands.run(line, 'script');
    __step(20); X.hideToast(); X.keepClear(p, 30);
    const fx = Math.sin(p.h), fz = -Math.cos(p.h), c = { x: p.x + fx * 50, z: p.z + fz * 50 }; X.sunAt = c;
    X.setCam(cam => { const k = X.ss(X.k), x = p.x - fx * X.lerp(14, 9, k) + fz * 6, z = p.z - fz * X.lerp(14, 9, k) - fx * 6; X.lens(cam, 44);
      cam.position.set(x, G.hAt(p.x, p.z) + 3.2, z); cam.lookAt(c.x, G.hAt(p.x, p.z) + 3, c.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      const h = 20 + 3 * X.ss(Math.min(1, i / 160)); G.commands.run('time ' + h.toFixed(3), 'script'); X.hideToast();
      X.fade(i < 166 ? 0 : X.lerp(0, 0.55, Math.min(1, (i - 166) / 14)));
      X.card('<h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div><p>${VERSION} \u00b7 out now</p><div class="url">vrigstad-joyride.se/play/</div>', X.io(i, 180, n - 2, 8)); };`) },

  // the Discord, over the same dusk, in Vrigstad's own spelling
  { name: 'v17_discord', n: 120, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time 23', 'time hold', 'go slattsjobadet']) G.commands.run(line, 'script');
    __step(20); X.hideToast();
    const fx = Math.sin(p.h), fz = -Math.cos(p.h), c = { x: p.x + fx * 50, z: p.z + fz * 50 };
    X.setCam(cam => { const x = p.x - fx * 9 + fz * 6, z = p.z - fz * 9 - fx * 6; X.lens(cam, 44); cam.position.set(x, G.hAt(p.x, p.z) + 3.2, z); cam.lookAt(c.x, G.hAt(p.x, p.z) + 3, c.z); });
    window.__frame = (i, n) => { X.hideToast(); X.fade(i > n - 20 ? X.lerp(0.62, 1, (i - (n - 20)) / 16) : 0.62);
      X.card('<p>Welkåm to Vrigstad!</p><h2>Join the Discord</h2><p>for more updates</p><div class="url">${DISCORD}</div>', X.io(i, 4, n - 6, 8)); };`) },

  // after the credits: a summer evening on Torget, seen through your own eyes. Someone turns to you, and says the last word
  { name: 'v18_stinger', n: 180, ...src(`const G = __G, X = __X, p = G.player; X.start(); X.mode('cine');
    for (const line of ['time 21', 'time hold', 'go torget']) G.commands.run(line, 'script');
    __step(30); G.commands.run('go person', 'script'); __step(2); X.hideToast();
    document.getElementById('speech-bubbles')?.style.setProperty('display', 'none');
    const n = G.crowd.nearestToTalk(p.x, p.z); if (!n) throw new Error('v18_stinger: nobody to talk to');
    n.talk = null; X.keepClear(p, 9, n);
    if (p.mesh) p.mesh.visible = false;   // your own eyes: no body in the way
    X.setCam(cam => { const a = Math.atan2(n.x - p.x, -(n.z - p.z)), back = X.lerp(0.2, -0.25, X.ss(X.k)), x = p.x - Math.sin(a) * back, z = p.z + Math.cos(a) * back; X.lens(cam, 36);
      if (p.mesh) p.mesh.visible = false;
      cam.position.set(x, G.hAt(p.x, p.z) + 1.62, z); cam.lookAt(n.x, G.hAt(n.x, n.z) + 1.55, n.z); });
    window.__frame = (i, n2) => { X.k = i / (n2 - 1); X.hideToast();
      X.fade(i < 24 ? 1 : i < 36 ? X.lerp(1, 0, (i - 24) / 12) : i < n2 - 14 ? 0 : X.lerp(0, 1, (i - (n2 - 14)) / 10));
      if (i === 45) { const roll = G.crowd.lineRnd; G.crowd.lineRnd = () => (${LINE_AT.everyone} + 0.5) / 20; G.crowd.talkTo(n); G.crowd.lineRnd = roll; X.mark('talk', i); }
      if (i >= 60) X.say('En Vrigstadbo', ${JSON.stringify(LINE.everyone[0])}, ${JSON.stringify(LINE.everyone[1])}, X.io(i, 60, n2 - 20, 6)); };`) },
];

// The cut, in the order the shots play: the day goes down through it. The fixes card plays only when there are ten or more.
// The horses (v07_horses) stay out while they are a lab experiment; Lillebror's laps (m4_rc) are out as two RC shots in a
// row say the same thing, and the plane is the one lent to everyone; the shotgun's kick (m9_kick) is too slight to hold
// four seconds, and the weapon wheel (m7_weapons), a still screen, gave its place to Prickskytt
const CUT = [
  'v01_cold', 'v02_version',                                                          // noon on Torget
  'v03_beach', 'v04_dive', 'v05_drown', 'v06_jetski',                                 // act one: noon at the lake
  'v10_melee', 'v19_pastorn',                                                         // act two: the afternoon in the village, spoken
  'm10_salon', 'm2_catbed', 'm3_hug', 'm8_plane', 'm11_sniper',                       // and the small things, on the beat
  'v13_roadblock', 'v14_crash', 'v12_drift',                                          // act three: the evening on the road, into dusk
  ...(FIXES >= 10 ? ['v15_fixes'] : []), 'v16_title', 'v17_discord', 'v18_stinger']; // night
module.exports = CUT.map(name => { const s = NEW.find(o => o.name === name); if (!s) throw new Error('no shot ' + name); return { ...s, head: 0, len: s.n }; });
module.exports.spare = NEW.filter(s => !CUT.includes(s.name));
module.exports.version = VERSION;
module.exports.out = 'release-' + VERSION;
module.exports.still = false;
module.exports.gif = [['v04_dive', 0.8, 3.6], ['v06_jetski', 0.3, 3], ['v10_melee', 0.3, 2.8], ['m3_hug', 0.5, 3.5], ['m8_plane', 0.3, 3], ['v12_drift', 2.4, 5.2], ['v13_roadblock', 2.5, 5.2], ['v14_crash', 0.8, 3]];
