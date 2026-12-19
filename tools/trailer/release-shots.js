// fallow-ignore-file duplicate-export -- shots.js and this file are the same shape on purpose: cut.js and encode.js load one or the other and read the same names
// Shot list for the release trailer of v0.1.0 (CUT=release npm run trailer): what is new since v0.1.0-beta.4, for the release notes
// and the Discord post. It works as shots.js does: each setup runs in a freshly loaded game page and defines window.__frame(i, n),
// called before every rendered frame, and frame counts are multiples of 15 so cuts land on the beat (120 BPM at 30 fps).
// A setup is sent to the page as its source, so it can't use anything from this file: each one is self-contained.
// It reuses three of the teaser's shots (the opening card, the aerial and Gripen!) by name.
const teaser = require('./shots');
const VERSION = 'v0.1.0';
// the community's invite, from the one place it is kept (wiki/.env, VITE_DISCORD_URL), shown without its https://
const DISCORD = (require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'wiki', '.env'), 'utf8').match(/^VITE_DISCORD_URL=(.+)$/m) || [])[1]?.trim().replace(/^https?:\/\//, '');
if (!DISCORD) throw new Error('release-shots.js: no VITE_DISCORD_URL in wiki/.env');

const card = html => new Function(`const X = __X; X.mode('cine'); X.fade(1); window.__frame = (i, n) => X.card(${JSON.stringify(html)}, X.io(i, 1, n - 1, 3));`);

const NEW = [
  { name: 'r01_version', n: 60, setup: card(`<p>Until</p><h2>${VERSION}</h2>`) },

  // Hagabanan (#117): the game's own `hagabanan` mode puts you on the Husqvarna at the start gate; the shot holds the throttle with the
  // wheelie key (run) down off the gate, then lets the autopilot ride the start straight. The camera stands down the straight, low, beside the dirt
  { name: 'r02_bike_gate', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(44);
    for (const line of ['go hagabanan', 'car husqvarna-250cr', 'enter', 'go hagabanan']) G.commands.run(line, 'script');
    __step(6); X.hideToast();
    const rc = G.D.rc[0], pts = X.pairs([...(rc.start || []), ...rc.loop, ...rc.loop]), bike = G.game.pcar;
    const far = X.along(pts, 20), fx = Math.sin(far.h), fz = -Math.cos(far.h), cx = far.x - fz * 4.5, cz = far.z + fx * 4.5;   // 20 m down the straight, 4.5 m to its side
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

  // trees fall (lab tree-trunks, #1609): a Volvo drives straight across open ground into a young birch and snaps it. The tree is found in
  // the setup: a street tree (a birch, drawn at scale 0.75 in render/world-meshes.ts addTrees, thin enough to snap) with no other tree
  // within 6 m, and a way in 80 m long that crosses no building and passes no other tree, on ground that doesn't drop or climb much
  { name: 'r04_trees', n: 105, query: '&lab=tree-trunks', setup: async () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(48);
    await new Promise(r => setTimeout(r, 1500));   // the lab's code loads after the page; it only has to be there before the car arrives
    const T = G.treeSpots, RUN = 80, near = (x, z, r, skip) => { for (let j = 0; j < T.length; j += 3) if (j !== skip && Math.abs(T[j] - x) < r && Math.abs(T[j + 1] - z) < r && Math.hypot(T[j] - x, T[j + 1] - z) < r) return true; return false; };
    let pick = null;
    for (let i = 0; i < T.length && !pick; i += 3) { if (Math.abs(T[i + 2] - 0.75) > 1e-6) continue; const tx = T[i], tz = T[i + 1];
      if (X.inBuilding(tx, tz, 8) || near(tx, tz, 6, i)) continue;
      for (let k = 0; k < 24 && !pick; k++) { const a = (k / 24) * 2 * Math.PI, sx = tx - Math.sin(a) * RUN, sz = tz + Math.cos(a) * RUN;
        if (X.inBuilding(sx, sz, 3) || !X.clearLine(sx, sz, tx, tz) || Math.abs(G.hAt(sx, sz) - G.hAt(tx, tz)) > 4) continue;
        let free = true; for (let d = 4; d < RUN - 3 && free; d += 3) if (near(sx + Math.sin(a) * d, sz - Math.cos(a) * d, 2.5, i)) free = false;
        if (free) pick = { tx, tz, sx, sz, a }; } }
    if (!pick) throw new Error('r04_trees: no lone young birch with a clear way in');
    const fx = Math.sin(pick.a), fz = -Math.cos(pick.a), pts = [[pick.sx, pick.sz], [pick.tx, pick.tz], [pick.tx + fx * 40, pick.tz + fz * 40]];
    X.clearTraffic(pts);
    const car = X.makeCar('volvo', '#7a2530', pick.sx, pick.sz, pick.a); X.getIn(car, true); X.autopilot(pts, { max: 17 }); X.pts = pts;
    const dist = () => Math.hypot(car.x - pick.tx, car.z - pick.tz);
    for (let t = 0; t < 600 && dist() > 38; t++) __step(1);
    X.hideToast();
    // beside the way in, level with the tree, where nothing stands between the camera and the tree
    const spot = X.openSpot(pick.tx, pick.tz, 10, 18, pick.a + Math.PI / 2 + 0.35, 1) || { x: pick.tx - fz * 12, z: pick.tz + fx * 12 };
    X.setCam(cam => { const tx = X.lerp(car.x, pick.tx, X.ss(X.k * 1.6)), tz = X.lerp(car.z, pick.tz, X.ss(X.k * 1.6)); cam.position.set(spot.x, G.hAt(spot.x, spot.z) + 1.3, spot.z); cam.lookAt(tx, G.hAt(tx, tz) + 1.6, tz); });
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

  // roofs (#1530): ?at= on the house beside Torget starts you on its ridge. Three stars, the police staged between the camera and the
  // house, and a dance: up there nothing below can reach you, so they wait (#1528). The camera stands on open ground with a clear view
  // of the roof, low, and tilts up from the police to you
  { name: 'r06_roof', n: 135, query: '&at=-20.6,52.5,0.6,0.5', setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(46);
    __step(20); X.hideToast();
    const spot = X.openSpot(p.x, p.z, 22, 34, Math.PI, 2);
    if (!spot) throw new Error('r06_roof: no open spot with a view of the roof');
    const ux = (p.x - spot.x) / Math.hypot(p.x - spot.x, p.z - spot.z), uz = (p.z - spot.z) / Math.hypot(p.x - spot.x, p.z - spot.z);   // from the camera to you
    G.wanted.addStar(); G.wanted.addStar(); G.wanted.addStar(); __step(2); X.hideToast();
    G.wanted.police.forEach((c, j) => { const d = 7 + j * 4, side = (j - 1) * 3.2, x = spot.x + ux * d - uz * side, z = spot.z + uz * d + ux * side;
      if (X.inBuilding(x, z, 1.5)) return; c.x = x; c.z = z; c.h = Math.atan2(ux, -uz); c.v = 0; G.placeCar(c); });
    __step(4); X.hideToast();
    const py = () => p.mesh.position.y;
    X.setCam(cam => { const k = X.ss(X.k * 1.5); cam.position.set(spot.x, G.hAt(spot.x, spot.z) + 1.5 + 1.0 * k, spot.z); cam.lookAt(p.x, X.lerp(G.hAt(p.x, p.z) + 1, py() + 1, k), p.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); if (G.game.onRoof) X.mark('onRoof', i);
      if (i === 30) { G.commands.run('emote dance', 'script'); X.hideToast(); }
      X.caps(i, [[8, 58, '<small>New</small>Roofs you can stand on'], [72, 128, '<small>The police</small>Will wait']]); }; } },

  // cats (#1624): rounder, with eleven coats. A moment at Torget for the cats to come out by the walls, then the camera at a cat's
  // height beside the nearest one, on the open side of it, following it
  { name: 'r07_cats', n: 90, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(40);
    for (let t = 0; t < 600 && G.colony.cats.length === 0; t++) __step(1);
    __step(30); X.hideToast();
    const cats = G.colony.cats.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), k = cats[0];
    if (!k) throw new Error('r07_cats: no cat came out at Torget in 20 s');
    p.x = k.x + 6; p.z = k.z + 6;   // you, out of the frame, but near enough that the cat stays
    // a spot a couple of metres off, clear of the walls the cats keep to, turned to the cat's side; it eases after the cat as it moves
    const spot = X.openSpot(k.x, k.z, 2, 4, k.h + Math.PI / 2, 0.6) || { x: k.x + Math.sin(k.h + 1.2) * 2, z: k.z - Math.cos(k.h + 1.2) * 2 };
    const ox = spot.x - k.x, oz = spot.z - k.z;
    let cx = spot.x, cz = spot.z;
    X.setCam(cam => { cx += (k.x + ox - cx) * 0.08; cz += (k.z + oz - cz) * 0.08; cam.position.set(cx, G.hAt(cx, cz) + 0.45, cz); cam.lookAt(k.x, G.hAt(k.x, k.z) + 0.2, k.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[12, 84, '<small>Cats: eleven new coats</small>Same attitude']]); }; } },

  // het potatis (#1142): the kiosk's new game. `potato` takes you there and pays; the village players walk in, and the bomb goes
  // round in the HUD's own toasts, so this shot keeps the HUD (as the trisslott's does)
  { name: 'r08_potato', n: 150, setup: () => { const G = __G, X = __X; X.start(); X.fov(50); G.wallet.kr = 500; X.capLeft();
    G.commands.run('potato', 'script'); __step(2); G.view.camPitch = 0.3;
    window.__frame = (i, n) => { X.k = i / (n - 1); if (i === 0) X.mark('potato', i);
      X.caps(i, [[16, 140, '<small>New at the kiosk</small>Het potatis']]); }; } },

  // the flat map (#1667, #1690, #1691): M opens it, as a player's key does (a keydown on the page, which the game's input reads off window)
  { name: 'r10_map', n: 75, setup: () => { const G = __G, X = __X; X.start(); X.fov(50); __step(20); X.hideToast();
    document.getElementById('tx').style.zIndex = 10000;   // the caption over the open map, which sits above the rest of the page
    const press = code => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })); };
    window.__frame = (i, n) => { X.k = i / (n - 1); if (i === 6) press('KeyM');
      X.caps(i, [[12, 70, '<small>Fixed</small>The flat map stays on screen']]); }; } },

  // the menu (#1483): one menu with tabs where the pause card was. Esc opens it, as a player's key does, and the shot clicks through
  // two of its tabs. inpage.js hides #pause in every capture, so this shot takes that rule out first
  { name: 'r12_menu', n: 75, setup: () => { const X = __X; X.start(); X.fov(50); __step(20); X.hideToast();
    for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (let r = rules.length - 1; r >= 0; r--) if (rules[r].selectorText === '#pause' && rules[r].style.display === 'none') sheet.deleteRule(r); }
    document.getElementById('tx').style.zIndex = 10000;   // the caption over the menu
    const press = code => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true })); };
    const tab = k => { const b = document.querySelectorAll('#menu-tabs button')[k]; if (b) b.click(); };
    window.__frame = (i, n) => { X.k = i / (n - 1); if (i === 4) press('Escape'); if (i === 30) tab(1); if (i === 52) tab(2);
      if (!document.getElementById('pause').hidden) X.mark('menu', i);
      X.caps(i, [[10, 70, '<small>New</small>One menu, with tabs']]); }; } },

  // and the rest: a card for each, held three beats so it can be read (45 frames), the last a bar (60), over the chase seen from
  // above, dimmed. The new sounds are named here, since the rig records none of the game's own sound
  { name: 'r11_also', n: 240, setup: () => { const X = __X; X.chase('volvo', '#7a2530', 260, [12, 20, 28], 30); X.mode('cine'); X.fov(52); X.setCam(X.rigDrone(18, 14, 6, 9));
    const lines = ['<p>Also new</p><h2>Every engine its own sound</h2>', '<p>Also new</p><h2>Footsteps, woods, lake and wind</h2>', '<p>Also new</p><h2>Waypoints that clear</h2>', '<p>Also new</p><h2>Respray your tractor</h2>', '<p>And</p><h2>15 fixes and speed-ups</h2>'];
    const HOLD = 45;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.fade(0.55); const j = Math.min(lines.length - 1, Math.floor(i / HOLD)), from = j * HOLD, to = j === lines.length - 1 ? n - 1 : from + HOLD - 1;
      X.card(lines[j], X.io(i - from, 0, to - from, 5)); if (i === from) X.mark('card' + j, i); }; } },

  { name: 'r09_title', n: 150, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.74); __step(200);
    window.__frame = (i, n) => { X.fade(i < 12 ? X.lerp(1, 0.74, i / 12) : i > n - 24 ? X.lerp(0.74, 1, (i - (n - 24)) / 20) : 0.74);
      X.card('<h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div><p>${VERSION} · out now</p><div class="url">vrigstad-joyride.se/play/</div>', X.io(i, 10, n - 4, 10)); };`) },

  // the last word: the Discord, over the same dimmed scene as the title card, in Vrigstad's own spelling
  { name: 'r13_discord', n: 105, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.8); __step(200);
    window.__frame = (i, n) => { X.fade(i < 10 ? X.lerp(1, 0.8, i / 10) : i > n - 20 ? X.lerp(0.8, 1, (i - (n - 20)) / 16) : 0.8);   // up out of the title's fade, and back down at the end
      X.card('<p>Welcåme to Vrigstad!</p><h2>Join the Discord</h2><p>for more updates</p><div class="url">${DISCORD}</div>', X.io(i, 4, n - 6, 8)); };`) },
];

// The cut, in the order the shots play (62 s)
const CUT = ['01_open', '02_aerial', 'r01_version', 'r02_bike_gate', 'r03_bike_jump', 'r04_trees', 'r05_drift', 'r06_roof', 'r07_cats', 'r08_potato', 'r10_map', 'r12_menu', 'r11_also', '15_gripen', 'r09_title', 'r13_discord'];
const ALL = [...teaser.all, ...NEW];
module.exports = CUT.map(name => { const s = ALL.find(o => o.name === name); if (!s) throw new Error('no shot ' + name); return { ...s, head: 0, len: s.n }; });
module.exports.spare = [];
module.exports.version = VERSION;
module.exports.out = 'release-' + VERSION;
module.exports.still = false;
module.exports.gif = [['r02_bike_gate', 0.6, 2.6], ['r03_bike_jump', 1.4, 3.4], ['r04_trees', 1.2, 3.2], ['r05_drift', 0.8, 2.6], ['r06_roof', 1.2, 3.4],
  ['r07_cats', 0.5, 2.3], ['r08_potato', 1, 3], ['r10_map', 0.4, 2], ['r12_menu', 0.4, 2], ['15_gripen', 1.1, 2.9]];
