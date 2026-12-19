// Shot list for the release trailer of v0.1.0 (CUT=release npm run trailer): what is new since v0.1.0-beta.4, for the release notes
// and the Discord post. It works as shots.js does: each setup runs in a freshly loaded game page and defines window.__frame(i, n),
// called before every rendered frame, and frame counts are multiples of 15 so cuts land on the beat (120 BPM at 30 fps).
// A setup is sent to the page as its source, so it can't use anything from this file: each one is self-contained.
// It reuses three of the teaser's shots (the opening card, the aerial and Gripen!) by name.
const teaser = require('./shots');
const VERSION = 'v0.1.0';

const card = html => new Function(`const X = __X; X.mode('cine'); X.fade(1); window.__frame = (i, n) => X.card(${JSON.stringify(html)}, X.io(i, 1, n - 1, 3));`);

const NEW = [
  { name: 'r01_version', n: 60, setup: card(`<p>Until</p><h2>${VERSION}</h2>`) },

  // Hagabanan (#117): the game's own `hagabanan` mode puts you on the Husqvarna at the start gate; the shot holds the throttle with the
  // wheelie key (run) down off the gate, then lets the autopilot ride the start straight. The camera stands down the straight, low, beside the dirt
  { name: 'r02_bike_gate', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(44);
    for (const line of ['go hagabanan', 'car husqvarna-250cr', 'enter', 'go hagabanan']) G.commands.run(line, 'script');
    __step(6); X.hideToast();
    const rc = G.D.rc[0], pts = X.pairs([...(rc.start || []), ...rc.loop, ...rc.loop]), bike = G.game.pcar;
    const far = X.along(pts, 34), fx = Math.sin(far.h), fz = -Math.cos(far.h), cx = far.x - fz * 6, cz = far.z + fx * 6;   // 34 m down the straight, 6 m to its side
    X.setCam(cam => { cam.position.set(cx, G.hAt(cx, cz) + 0.7, cz); cam.lookAt(bike.x, G.hAt(bike.x, bike.z) + 0.9, bike.z); });
    let go = false; X.pre.push(() => { G.keys.run = go && X.k < 0.45; });   // the wheelie: run held with the throttle, for the first part of the run
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (i === 12) { go = true; X.autopilot(pts, { max: 15, look: 9 }); X.mark('gate', i); }
      X.caps(i, [[20, 108, '<small>New: Hagabanan</small>Real motocross track']]); }; } },

  // a jump off one of Hagabanan's tables. Where a jump comes is found by riding the track in the setup until the bike leaves the
  // ground, remembering where it was each step; the bike is then put back 40 m before the take-off, at the speed it had there, and
  // the shot rides into it again. The camera stands beside the take-off and pans with the bike
  { name: 'r03_bike_jump', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(50);
    for (const line of ['go hagabanan', 'car husqvarna-250cr', 'enter', 'go hagabanan']) G.commands.run(line, 'script');
    __step(6); X.hideToast();
    const rc = G.D.rc[0], pts = X.pairs([...(rc.start || []), ...rc.loop, ...rc.loop]), bike = G.game.pcar, seen = [];
    X.autopilot(pts, { max: 15, look: 9 });
    let lift = null;
    for (let t = 0; t < 3000 && !lift; t++) { __step(1); const s = X.autoS(); seen.push({ s, x: bike.x, z: bike.z, h: bike.h, v: bike.v });
      if (s > 40 && bike.air > 0.4) lift = seen[Math.max(0, seen.length - 8)]; }   // the take-off: a few steps before it was seen in the air
    if (!lift) lift = seen[seen.length - 1];
    const back = seen.find(o => o.s >= lift.s - 40) || seen[0];
    bike.x = back.x; bike.z = back.z; bike.h = back.h; bike.vh = back.h; bike.v = back.v; bike.slip = bike.drift = bike.boost = 0; bike.air = bike.vy = bike.airT = 0; G.placeCar(bike);
    X.autopilot(X.from(pts, back.s), { max: 15, look: 9 }); __step(2); X.hideToast();
    const fx = Math.sin(lift.h), fz = -Math.cos(lift.h), cx = lift.x - fz * 9 + fx * 4, cz = lift.z + fx * 9 + fz * 4;   // beside the take-off, a little past it
    X.setCam(cam => { cam.position.set(cx, G.hAt(cx, cz) + 1.0, cz); cam.lookAt(bike.x, G.hAt(bike.x, bike.z) + 1.0 + (bike.air || 0), bike.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); if (bike.air > 0.4) X.mark('jump', i);
      X.caps(i, [[50, 112, '<small>Tables, berms and rollers</small>Send it']]); }; } },

  // trees fall (lab tree-trunks, #1609): a Volvo leaves the road for a young tree a few metres off it. The tree is found in the setup:
  // a street tree (a birch, drawn at scale 0.75 in render/world-meshes.ts addTrees, thin enough to snap), 5 to 8 m from a straight bit of a main road, with no other tree within 6 m, so one tree goes down
  { name: 'r04_trees', n: 105, query: '&lab=tree-trunks', setup: async () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(48);
    await new Promise(r => setTimeout(r, 1500));   // the lab's code loads after the page; it only has to be there before the car arrives
    const T = G.treeSpots, R = G.R; let pick = null;
    for (const ri of G.driveable) { if (R[ri].c > 2 || pick) continue; const p = R[ri].p;
      for (let v = 1; v < p.length && !pick; v++) { const ax = p[v - 1][0], az = p[v - 1][1], dx = p[v][0] - ax, dz = p[v][1] - az, L = Math.hypot(dx, dz); if (L < 20) continue;
        for (let i = 0; i < T.length && !pick; i += 3) { if (Math.abs(T[i + 2] - 0.75) > 1e-6) continue; const tx = T[i], tz = T[i + 1], u = ((tx - ax) * dx + (tz - az) * dz) / (L * L); if (u < 0.5 || u > 0.95) continue;
          const side = Math.abs((tx - ax) * dz - (tz - az) * dx) / L; if (side < 5 || side > 8) continue;
          let alone = true; for (let j = 0; j < T.length && alone; j += 3) if (j !== i && Math.hypot(T[j] - tx, T[j + 1] - tz) < 6) alone = false;
          if (alone) pick = { tx, tz, x: ax + dx * u, z: az + dz * u, h: Math.atan2(dx, -dz) }; } } }
    if (!pick) throw new Error('r04_trees: no lone young tree beside a main road');
    // the road behind the spot, then off it to the tree and on past it
    const behind = X.route(pick.x, pick.z, pick.h + Math.PI, 90, 2).reverse(), ox = pick.tx - pick.x, oz = pick.tz - pick.z, d = Math.hypot(ox, oz);
    const pts = [...behind.slice(0, -1), [pick.x - Math.sin(pick.h) * 14, pick.z + Math.cos(pick.h) * 14], [pick.tx, pick.tz], [pick.tx + ox / d * 30 + Math.sin(pick.h) * 20, pick.tz + oz / d * 30 - Math.cos(pick.h) * 20]];
    X.clearTraffic(pts);
    const car = X.makeCar('volvo', '#7a2530', pts[0][0], pts[0][1], Math.atan2(pts[1][0] - pts[0][0], -(pts[1][1] - pts[0][1]))); X.getIn(car, true); X.autopilot(pts, { max: 16 }); X.pts = pts;
    const dist = () => Math.hypot(car.x - pick.tx, car.z - pick.tz);
    for (let t = 0; t < 600 && dist() > 48; t++) __step(1);
    X.hideToast();
    const lx = pick.tx - Math.sin(pick.h) * 6 + (ox / d) * 12, lz = pick.tz + Math.cos(pick.h) * 6 + (oz / d) * 12;   // further off the road than the tree, a little before it
    X.setCam(cam => { const tx = X.lerp(car.x, pick.tx, X.ss(X.k * 1.3)), tz = X.lerp(car.z, pick.tz, X.ss(X.k * 1.3)); cam.position.set(lx, G.hAt(lx, lz) + 1.2, lz); cam.lookAt(tx, G.hAt(tx, tz) + 1.8, tz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); if (dist() < 2.5) X.mark('tree', i);
      X.caps(i, [[40, 98, '<small>Field note</small>Young birches: also not a barrier']]); }; } },

  // tyre smoke (#1497) in the teaser's drift (14e_drift): brake and steer through a bend, and the game's own drift puts the smoke out
  { name: 'r05_drift', n: 90, setup: () => { const G = __G, X = __X, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)); X.start(); X.mode('cine'); X.fov(55);
    const pts = X.route(-218, -32, Math.PI - 0.15, 400, 2); X.clearTraffic(pts);
    const o = X.along(pts, 76), car = X.makeCar('volvo', '#7a2530', o.x, o.z, o.h); X.getIn(car, true); car.v = 13; car.vh = car.h; X.autopilot(pts, { max: 14 }); X.pts = pts;
    __step(12); X.hideToast(); let from = -1;
    X.pre.push(() => { if (from >= 0 && from < 20) { G.keys.brake = true; G.joy.x = -0.4; } });
    let sv = car.vh;
    X.setCam(cam => { sv += wrapA(car.vh - sv) * 0.12; const fx = Math.sin(sv), fz = -Math.cos(sv), x = car.x - fz * 7.5 + fx * 3, z = car.z + fx * 7.5 + fz * 3;
      cam.position.set(x, G.hAt(x, z) + 1.0, z); cam.lookAt(car.x, G.hAt(car.x, car.z) + 0.9, car.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); if (from < 0 && X.autoS() >= 100) { from = 0; X.mark('drift', i); } else if (from >= 0) from++;
      X.caps(i, [[30, 84, '<small>New</small>Tyre smoke']]); }; } },

  // roofs (#1530): ?at= on the house beside Torget starts you on its ridge. Three stars, the police staged on the road below, and a
  // dance: up there nothing below can reach you, so they wait (#1528). The camera is at the street, behind the police, looking up
  { name: 'r06_roof', n: 135, query: '&at=-20.6,52.5,0.6,0.5', setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(46);
    __step(20); X.hideToast();
    const road = X.route(p.x, p.z, 0, 80, 3), near = X.along(road, 0), ax = near.x - p.x, az = near.z - p.z, ad = Math.hypot(ax, az) || 1;
    G.wanted.addStar(); G.wanted.addStar(); G.wanted.addStar(); __step(2); X.hideToast();
    G.wanted.police.forEach((c, j) => { const q = X.along(road, 6 + j * 11); c.x = q.x; c.z = q.z; c.h = q.h; c.v = 0; G.placeCar(c); });
    __step(4); X.hideToast();
    const py = () => p.mesh.position.y, cx = p.x + ax / ad * (ad + 14) + az / ad * 5, cz = p.z + az / ad * (ad + 14) - ax / ad * 5;   // past the road, beside it
    X.setCam(cam => { const k = X.k; cam.position.set(cx, G.hAt(cx, cz) + 1.6 + 1.2 * k, cz); cam.lookAt(p.x, py() + 0.4 - 1.5 * (1 - k), p.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (i === 30) { G.commands.run('emote dance', 'script'); X.hideToast(); }
      X.caps(i, [[8, 58, '<small>New</small>Roofs you can stand on'], [72, 128, '<small>The police</small>Will wait']]); }; } },

  // cats (#1624): rounder, with eleven coats. A moment at Torget for the cats to come out by the walls, then the camera at a cat's
  // height beside the nearest one, following it
  { name: 'r07_cats', n: 90, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(40);
    for (let t = 0; t < 600 && G.colony.cats.length === 0; t++) __step(1);
    __step(30); X.hideToast();
    const cats = G.colony.cats.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), k = cats[0];
    if (!k) throw new Error('r07_cats: no cat came out at Torget in 20 s');
    p.x = k.x + 6; p.z = k.z + 6;   // you, out of the frame, but near enough that the cat stays
    let a0 = null;
    X.setCam(cam => { if (a0 == null) a0 = k.h + 1.2; const a = a0 + 0.5 * X.k, x = k.x + Math.sin(a) * 1.8, z = k.z - Math.cos(a) * 1.8;
      cam.position.set(x, G.hAt(x, z) + 0.45, z); cam.lookAt(k.x, G.hAt(k.x, k.z) + 0.2, k.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[12, 84, '<small>Cats: eleven new coats</small>Same attitude']]); }; } },

  // het potatis (#1142): the kiosk's new game. `potato` takes you there and pays; the village players walk in, and the bomb goes
  // round in the HUD's own toasts, so this shot keeps the HUD (as the trisslott's does)
  { name: 'r08_potato', n: 150, setup: () => { const G = __G, X = __X; X.start(); X.fov(50); G.wallet.kr = 500; X.capLeft();
    G.commands.run('potato', 'script'); __step(2); G.view.camPitch = 0.3;
    window.__frame = (i, n) => { X.k = i / (n - 1); if (i === 0) X.mark('potato', i);
      X.caps(i, [[16, 140, '<small>New at the kiosk</small>Het potatis']]); }; } },

  { name: 'r09_title', n: 150, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.74); __step(200);
    window.__frame = (i, n) => { X.fade(i < 12 ? X.lerp(1, 0.74, i / 12) : i > n - 24 ? X.lerp(0.74, 1, (i - (n - 24)) / 20) : 0.74);
      X.card('<h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div><p>${VERSION} · out now</p><div class="url">vrigstad-joyride.se/play/</div>', X.io(i, 10, n - 4, 10)); };`) },
];

// The cut, in the order the shots play (45.5 s)
const CUT = ['01_open', '02_aerial', 'r01_version', 'r02_bike_gate', 'r03_bike_jump', 'r04_trees', 'r05_drift', 'r06_roof', 'r07_cats', 'r08_potato', '15_gripen', 'r09_title'];
const ALL = [...teaser.all, ...NEW];
module.exports = CUT.map(name => { const s = ALL.find(o => o.name === name); if (!s) throw new Error('no shot ' + name); return { ...s, head: 0, len: s.n }; });
module.exports.spare = [];
module.exports.version = VERSION;
module.exports.out = 'release-' + VERSION;
module.exports.still = false;
module.exports.gif = [['r02_bike_gate', 0.6, 2.6], ['r03_bike_jump', 1.4, 3.4], ['r04_trees', 1.2, 3.2], ['r05_drift', 0.8, 2.6], ['r06_roof', 1.2, 3.4],
  ['r07_cats', 0.5, 2.3], ['r08_potato', 1, 3], ['15_gripen', 1.1, 2.9]];
