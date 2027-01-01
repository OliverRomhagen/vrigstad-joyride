// fallow-ignore-file duplicate-export -- shots.js and this file are the same shape on purpose: cut.js and encode.js load one or the other and read the same names
// Shot list for the release trailer of v0.2.0 (pnpm run release-trailer): what is new since v0.1.0, for the release notes
// and the Discord post. It works as shots.js does: each setup runs in a freshly loaded game page and defines window.__frame(i, n),
// called before every rendered frame, and frame counts are multiples of 15 so cuts land on the beat (120 BPM at 30 fps).
// A setup is sent to the page as its source, so it can't use anything from this file: each one is self-contained.
// It reuses three of the teaser's shots (the opening card, the aerial and Gripen!) by name. v0.1.0's shots are in its tag.
const teaser = require('./shots');
const VERSION = 'v0.2.0';
// the community's invite, from the one place it is kept (site/.env, VITE_DISCORD_URL), shown without its https://
const DISCORD = (require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'site', '.env'), 'utf8').match(/^VITE_DISCORD_URL=(.+)$/m) || [])[1]?.trim().replace(/^https?:\/\//, '');
if (!DISCORD) throw new Error('release-shots.js: no VITE_DISCORD_URL in site/.env');

const card = html => new Function(`const X = __X; X.mode('cine'); X.fade(1); window.__frame = (i, n) => X.card(${JSON.stringify(html)}, X.io(i, 1, n - 1, 3));`);

// a shot's own helpers can't come from this file (a setup is sent to the page as its source), so the ones several shots share
// are strings spliced into their source: CLEAR sends anyone within r m of (x, z) far off, every step, so the crowd keeps out of the frame
const CLEAR = 'const clear = (o, r) => __X.pre.push(() => { for (const q of __G.crowd.npcs) if (!q.fighter && Math.hypot(q.x - o.x, q.z - o.z) < r) { q.x = 600; q.z = 600; } });';
// KEY presses or lets go a key as a player's does: a keydown or keyup on the page, which the game's input reads
const KEY = "const key = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));";
const shot = (name, n, body, extra = {}) => ({ name, n, ...extra, setup: new Function(`${CLEAR}\n${KEY}\n${body}`) });

const NEW = [
  { name: 'v01_version', n: 60, setup: card(`<p>Until</p><h2>${VERSION}</h2>`) },

  // the gun bench (#511, #2367): the `bossmakarn` mode's lines, the hagelbössa in the vise. The shot keeps the bench's screen and
  // camera, as the garage's did, and picks one ready-made build after another, the gun in the vise rebuilt each time
  shot('v02_bench', 165, `const G = __G, X = __X; X.start(); X.fov(50);
    for (const line of ['time noon', 'time hold', 'go bench', 'bench']) G.commands.run(line, 'script');
    __step(10); X.hideToast();
    const root = document.getElementById('gun-bench');
    if (!root || root.hidden) throw new Error('v02_bench: bench did not open the gun bench');
    document.getElementById('tx').style.zIndex = 10000;   // the caption over the bench's screen, above the gun and right of the shelf's name, clear of the list
    Object.assign(document.querySelector('#tx .cap').style, { left: '20%', right: '41%', top: '17%', bottom: 'auto' });
    const pick = k => { const b = root.querySelector('[data-act="pick:' + k + '"]'); if (b && !b.disabled) b.click(); };
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i >= 20 && i % 20 === 0 && i / 20 <= 7) { pick(i / 20); X.mark('build' + i / 20, i); }
      X.caps(i, [[6, 74, '<small>New at the range</small>A gun bench'], [84, 160, '<small>Take it apart</small>Build it your way']]); };`),

  // the arena (#2437): four Halmgubbar among cover, who shoot back. God mode keeps you up for the take, and the Guldärtpuffran
  // (#2304) is in your hands, its peas homing on them. The camera stands behind the bots' line, low, looking back at you between them
  shot('v03_arena', 180, `const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(46);
    for (const line of ['time noon', 'time hold', 'arena stage squad', 'god on', 'give guldartpuffra', 'weapon guldartpuffra']) G.commands.run(line, 'script');
    __step(10); X.hideToast();
    const bots = G.crowd.npcs.filter(q => q.fighter);
    if (bots.length < 3) throw new Error('v03_arena: the squad has ' + bots.length + ' bots');
    const bx = bots.reduce((s, q) => s + q.x, 0) / bots.length, bz = bots.reduce((s, q) => s + q.z, 0) / bots.length;
    const dx = p.x - bx, dz = p.z - bz, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;   // from the bots to you
    // you step out from behind the table, half way to them, and face them: the view aims, as a player's mouse does
    p.x = bx + ux * d * 0.6; p.z = bz + uz * d * 0.6; G.view.camYaw = p.h = Math.atan2(-ux, uz); G.view.camPitch = 0.18;
    __step(4);
    // off to the side of the line between you and them, so both are in the frame, drifting a little towards them
    const mx = (bx + p.x) / 2, mz = (bz + p.z) / 2, side = [1, -1].find(k => !X.inBuilding(mx + uz * 11 * k, mz - ux * 11 * k, 1)) || 1;
    X.setCam(cam => { const k = X.ss(X.k), cx = mx + uz * 11 * side - ux * 2 * k, cz = mz - ux * 11 * side - uz * 2 * k;
      X.lens(cam, 44); cam.position.set(cx, G.hAt(cx, cz) + 1.6, cz); cam.lookAt(mx, G.hAt(mx, mz) + 1.1, mz); });
    let target = 0;
    X.pre.push(() => { const up = bots.filter(q => !(q.fighter.outS > 0)); const q = up[target % Math.max(1, up.length)]; if (!q) return;
      G.view.camYaw = Math.atan2(q.x - p.x, -(q.z - p.z)); });   // the view on a bot still up, so the peas fly at it
    key('KeyC', true); key('KeyC', false);   // aim
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (window.__joyride.state().arena.aiming > 0) X.mark('aimed', i);
      if (i === 40 || i === 95) { key('KeyX', true); X.mark(i === 40 ? 'fire' : 'fire2', i); }
      if (i === 70 || i === 130) { key('KeyX', false); target++; }
      if (bots.some(q => q.fighter.outS > 0)) X.mark('down', i);
      X.caps(i, [[8, 80, '<small>New: the arena</small>Halmgubbar shoot back'], [96, 172, '<small>The Guldärtpuffran</small>Peas that find their mark']]); };`),

  // Tallåsen (#2609): Vrigstads IF's ground, its pitches, clubhouse and goals. The \`tallasen\` mode's lines put a Volvo on the centre
  // spot facing the north goal; it drives at the goal, and the camera stands behind the net, low, looking out down the pitch
  shot('v04_tallasen', 120, `const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(44);
    for (const line of ['time noon', 'time hold', 'go tallasen', 'car volvo240', 'enter', 'go tallasen']) G.commands.run(line, 'script');
    const car = G.game.pcar; if (!car) throw new Error('v04_tallasen: no car on the centre spot');
    clear(car, 80); __step(10); X.hideToast();
    const fx = Math.sin(car.h), fz = -Math.cos(car.h), pts = [[car.x, car.z], [car.x + fx * 120, car.z + fz * 120]];
    const gx = car.x + fx * 52, gz = car.z + fz * 52;   // in front of the goal, where the car stops
    // behind the car and a little up, so the goal it drives at is ahead in the frame, the pitch's lines running to it
    X.setCam(cam => { const x = car.x - fx * 8 + fz * 2.5, z = car.z - fz * 8 - fx * 2.5; X.lens(cam, 44); cam.position.set(x, G.hAt(x, z) + 2.2, z); cam.lookAt(car.x + fx * 20, G.hAt(car.x, car.z) + 1.2, car.z + fz * 20); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i === 10) { X.autopilot(pts, { max: 16 }); X.mark('go', i); }
      if (Math.hypot(car.x - gx, car.z - gz) < 6) { X.autopilot(null); G.keys.brake = true; }
      X.caps(i, [[12, 110, '<small>New: Tallåsen</small>Pitches, clubhouse and goals']]); };`),

  // the petrol station (#2299) at night, lit (#798): canopy, price sign and pumps. A December night, held, under a clear sky;
  // \`go macken\` stands you at it, and the camera circles slowly round you, so the canopy and the pumps turn past
  shot('v05_macken', 120, `const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(48);
    for (const line of ['time hold', 'go macken']) G.commands.run(line, 'script');
    clear(p, 40); __step(20); X.hideToast();
    const h0 = p.h, c = { x: p.x + Math.sin(h0) * 6, z: p.z - Math.cos(h0) * 6 };   // the middle of what you face
    X.setCam(cam => { const a = h0 + Math.PI + X.lerp(-0.5, 0.5, X.ss(X.k)), r = 20, x = c.x + Math.sin(a) * r, z = c.z - Math.cos(a) * r;
      X.lens(cam, 48); cam.position.set(x, G.hAt(x, z) + 3.2, z); cam.lookAt(c.x, G.hAt(c.x, c.z) + 2.2, c.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      X.caps(i, [[10, 110, '<small>Built by hand</small>Petrol stations, lit at night']]); };`, { query: '&clouds=clear', startMs: Date.UTC(2026, 11, 20, 21) }),

  // the cargo moped (#2730): the \`flakmoped\` mode's lines, the MCB 1189 out of Torget at its own pace, filmed alongside
  shot('v06_moped', 105, `const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(42);
    for (const line of ['time noon', 'time hold', 'go torget', 'car mcb-1189', 'enter']) G.commands.run(line, 'script');
    const car = G.game.pcar; if (!car) throw new Error('v06_moped: not on the moped');
    // on the road out of Torget the chases take (where \`go torget\` parks it, no road goes on in a straight enough line)
    const pts = X.route(18.1, 32.7, 0, 600, 1); X.clearTraffic(pts); clear(car, 30);
    car.x = pts[0][0]; car.z = pts[0][1]; car.h = car.vh = Math.atan2(pts[1][0] - pts[0][0], -(pts[1][1] - pts[0][1])); G.placeCar(car);
    X.autopilot(pts, {}); X.pts = pts; __step(60); X.hideToast();
    X.setCam(X.rigSide(5, 1.5, 0.9));
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 0) X.mark('moped', i);
      X.caps(i, [[10, 98, '<small>New at Torget</small>The MCB 1189 cargo moped']]); };`),

  // the car's own door (#2607): a parked Volvo, you at its driver's door; E swings the door open, you climb in, and it shuts.
  // The camera stands ahead of the car on the door's side, as the carjack's did
  shot('v07_door', 90, `const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(42);
    for (const line of ['time noon', 'time hold', 'go torget', 'car volvo240']) G.commands.run(line, 'script');
    const c = G.cars[G.cars.length - 1]; if (!c) throw new Error('v07_door: no car parked');
    clear(c, 25); c.keeper = 'player';
    const lx = -Math.cos(c.h), lz = -Math.sin(c.h), fx = Math.sin(c.h), fz = -Math.cos(c.h);   // the car's left (its driver's door) and its front
    p.x = c.x + lx * 2.2 - fx * 0.3; p.z = c.z + lz * 2.2 - fz * 0.3; __step(10); X.hideToast();
    const cx = c.x + lx * 3.6 + fx * 2.2, cz = c.z + lz * 3.6 + fz * 2.2;   // close to the door, a little ahead of it, so it swings towards the lens
    X.setCam(cam => { X.lens(cam, 38); cam.position.set(cx, G.hAt(cx, cz) + 1.2, cz); cam.lookAt(c.x + lx * 1.0 - fx * 0.4, G.hAt(c.x, c.z) + 1.0, c.z + lz * 1.0 - fz * 0.4); });
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (i === 12) { G.action(); X.mark('door', i); }
      X.hideToast();
      X.caps(i, [[24, 86, '<small>New</small>Every car opens its own door']]); };`),

  // the police (#2562, #2195): they follow the roads now, cutting across only when it's quicker, each with its own siren. The
  // chase out of Torget, filmed from in front, low, as the three come round after you
  { name: 'v08_police', n: 120, setup: () => { const X = __X; X.chase('volvo', '#7a2530', 200, [7, 12, 17], 19); X.mode('cine'); X.fov(50); X.setCam(X.rigFront(11, 2.8, 1.1, 10));
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[10, 110, '<small>The police</small>Follow the roads now']]); }; } },

  // and the rest, a card each over the chase seen from above, dimmed, as v0.1.0's did: held three beats (45 frames), the last a bar
  // (60). The new sounds are named here, since the rig records none of the game's own sound
  { name: 'v09_also', n: 285, setup: () => { const X = __X; X.chase('volvo', '#7a2530', 260, [12, 20, 28], 30); X.mode('cine'); X.fov(52); X.setCam(X.rigDrone(18, 14, 6, 9));
    const lines = ['<p>Also new</p><h2>Every car its own horn</h2>', '<p>Also new</p><h2>And its own exhaust</h2>', '<p>Also new</p><h2>RC challenges at Lillebror</h2>', '<p>Also new</p><h2>Shop signs, gardens, stone walls</h2>', '<p>In the lab</p><h2>Witnesses, melee and donuts</h2>', '<p>And</p><h2>Nearly 50 fixes</h2>'];
    const HOLD = 45;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.fade(0.55); X.hideToast(); const j = Math.min(lines.length - 1, Math.floor(i / HOLD)), from = j * HOLD, to = j === lines.length - 1 ? n - 1 : from + HOLD - 1;
      X.card(lines[j], X.io(i - from, 0, to - from, 5)); if (i === from) X.mark('card' + j, i); }; } },

  { name: 'v10_title', n: 150, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.74); __step(200);
    window.__frame = (i, n) => { X.fade(i < 12 ? X.lerp(1, 0.74, i / 12) : i > n - 24 ? X.lerp(0.74, 1, (i - (n - 24)) / 20) : 0.74);
      X.card('<h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div><p>${VERSION} · out now</p><div class="url">vrigstad-joyride.se/play/</div>', X.io(i, 10, n - 4, 10)); };`) },

  // the last word: the Discord, over the same dimmed scene as the title card, in Vrigstad's own spelling
  { name: 'v11_discord', n: 105, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.8); __step(200);
    window.__frame = (i, n) => { X.fade(i < 10 ? X.lerp(1, 0.8, i / 10) : i > n - 20 ? X.lerp(0.8, 1, (i - (n - 20)) / 16) : 0.8);   // up out of the title's fade, and back down at the end
      X.card('<p>Welkåm to Vrigstad!</p><h2>Join the Discord</h2><p>for more updates</p><div class="url">${DISCORD}</div>', X.io(i, 4, n - 6, 8)); };`) },

  // after the credits: v0.1.0's stinger promised "Bring a friend" for this release, and the online room (#2588) keeps it, in the lab.
  // The same December night on Torget, your Volvo parked and a friend's coming up the road to pull in beside it, moved by hand in
  // the mode the game gives another player's car ('remote'), so the shot needs no multiplayer code
  { name: 'v12_stinger', n: 210, query: '&clouds=clear&lights=on', startMs: Date.UTC(2026, 11, 20, 21), setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(42);
    G.commands.run('time hold', 'script');
    const pts = X.route(18.1, 32.7, 0, 600, 1), S = 46, SIDE = 1.7; X.clearTraffic(pts);
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const turn = s0 => { let m = 0; for (let s = s0; s <= s0 + S + 10; s += 2) m = Math.max(m, Math.abs(wrap(X.along(pts, s).h - X.along(pts, s0).h))); return m; };
    let s0 = 80; for (let s = 80; s < 500; s += 4) if (turn(s) < turn(s0)) s0 = s;
    const at = (s, side) => { const o = X.along(pts, s0 + s); return { x: o.x + Math.cos(o.h) * side, z: o.z + Math.sin(o.h) * side, h: o.h }; };
    const me = at(S, -SIDE), mine = X.makeCar('volvo', '#7a2530', me.x, me.z, me.h); X.getIn(mine, true);
    X.pre.push(() => { for (const p of G.crowd.npcs) if (Math.hypot(p.x - me.x, p.z - me.z) < 40) { p.x = 600; p.z = 600; } });
    const f0 = at(0, SIDE), friend = X.makeCar('volvo', '#27406b', f0.x, f0.z, f0.h); friend.mode = 'remote';
    __step(20); X.hideToast(); X.fade(1);
    const fx = Math.sin(me.h), fz = -Math.cos(me.h), rx = Math.cos(me.h), rz = Math.sin(me.h), mid = at(S - 14, 0);
    const cx = me.x + fx * 9 + rx * (2 * SIDE + 3.2), cz = me.z + fz * 9 + rz * (2 * SIDE + 3.2);
    X.setCam(cam => { cam.position.set(cx, G.hAt(cx, cz) + 0.9, cz); cam.lookAt(mid.x, G.hAt(mid.x, mid.z) + 1.1, mid.z); });
    const ARRIVE = [40, 132];
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      const k = Math.min(1, Math.max(0, (i - ARRIVE[0]) / (ARRIVE[1] - ARRIVE[0]))), e = 1 - (1 - k) * (1 - k);
      const q = at(S * e, SIDE); friend.x = q.x; friend.z = q.z; friend.h = q.h; friend.v = k < 1 ? 2 * S * (1 - k) / ((ARRIVE[1] - ARRIVE[0]) / 30) : 0; friend.brk = k > 0.6 && k < 1; G.placeCar(friend);
      if (i === ARRIVE[1]) X.mark('arrive', i);
      X.fade(i < 30 ? 1 : i < 42 ? X.lerp(1, 0, (i - 30) / 12) : i < 150 ? 0 : i < 162 ? X.lerp(0, 1, (i - 150) / 12) : 1);
      X.card('<p>In the lab now</p><h2>Bring a friend</h2><p>Start a room from the Friends tab</p>', X.io(i, 166, n - 4, 8)); }; } },
];

// The cut, in the order the shots play
const CUT = ['01_open', '02_aerial', 'v01_version', 'v02_bench', 'v03_arena', 'v04_tallasen', 'v05_macken', 'v06_moped', 'v07_door', 'v08_police', 'v09_also', '15_gripen', 'v10_title', 'v11_discord', 'v12_stinger'];
const ALL = [...teaser.all, ...NEW];
module.exports = CUT.map(name => { const s = ALL.find(o => o.name === name); if (!s) throw new Error('no shot ' + name); return { ...s, head: 0, len: s.n }; });
module.exports.spare = [];
module.exports.version = VERSION;
module.exports.out = 'release-' + VERSION;
module.exports.still = false;
module.exports.gif = [['v02_bench', 1.2, 3.6], ['v03_arena', 1.4, 4.4], ['v04_tallasen', 0.6, 3], ['v05_macken', 0.6, 3], ['v06_moped', 0.4, 2.6], ['v07_door', 0.3, 2.3], ['v08_police', 0.6, 3], ['15_gripen', 1.1, 2.9]];
