// fallow-ignore-file duplicate-export -- shots.js and this file are the same shape on purpose: cut.js and encode.js load one or the other and read the same names
// Shot list for the release trailer of v0.1.0 (pnpm run release-trailer): what is new since v0.1.0-beta.4, for the release notes
// and the Discord post. It works as shots.js does: each setup runs in a freshly loaded game page and defines window.__frame(i, n),
// called before every rendered frame, and frame counts are multiples of 15 so cuts land on the beat (120 BPM at 30 fps).
// A setup is sent to the page as its source, so it can't use anything from this file: each one is self-contained.
// It reuses four of the teaser's shots (the opening card, the aerial, the drift and Gripen!) by name.
const teaser = require('./shots');
const VERSION = 'v0.1.0';
// the community's invite, from the one place it is kept (site/.env, VITE_DISCORD_URL), shown without its https://
const DISCORD = (require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'site', '.env'), 'utf8').match(/^VITE_DISCORD_URL=(.+)$/m) || [])[1]?.trim().replace(/^https?:\/\//, '');
if (!DISCORD) throw new Error('release-shots.js: no VITE_DISCORD_URL in site/.env');

const card = html => new Function(`const X = __X; X.mode('cine'); X.fade(1); window.__frame = (i, n) => X.card(${JSON.stringify(html)}, X.io(i, 1, n - 1, 3));`);

const DRIFT = teaser.all.find(o => o.name === '14e_drift');

const NEW = [
  { name: 'r01_version', n: 60, setup: card(`<p>Until</p><h2>${VERSION}</h2>`) },

  // Hagabanan (#117): the game's own `hagabanan` mode puts you on the Husqvarna at the start gate; the shot holds the throttle with the
  // wheelie key (run) down off the gate, then lets the autopilot ride the start straight. The camera stands down the straight, low, beside the dirt
  { name: 'r02_bike_gate', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(44);
    for (const line of ['go hagabanan', 'car husqvarna-250cr', 'enter', 'go hagabanan']) G.commands.run(line, 'script');
    __step(6); X.hideToast();
    const rc = G.D.rc[0], pts = X.pairs([...(rc.start || []), ...rc.loop, ...rc.loop]), bike = G.game.pcar;
    bike.parts = { plastics: 'lime', graphics: 'flames', number: 'nr-22' };   // the crosser's new plastics, graphics and number (#1816)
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
    bike.parts = { plastics: 'lime', graphics: 'flames', number: 'nr-22' };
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

  // trees fall (#1609): a Volvo drives straight across open ground into a young birch and snaps it. The tree is found in
  // the setup: a street tree (a birch, drawn at scale 0.75 in render/world-meshes.ts addTrees, thin enough to snap) with no other tree
  // within 6 m, and a way in 80 m long that crosses no building and passes no other tree, on ground that doesn't drop or climb much
  { name: 'r04_trees', n: 105, setup: async () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(48);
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
      X.caps(i, [[40, 98, 'Young birches: also not a barrier']]); }; } },

  // tyre smoke (#1497) in colour (#1826): the teaser's drift (14e_drift), its setup run as is and the Volvo then given Specialare's
  // blue smoke, with its own caption and the crowd kept out of it; the game's own drift puts the smoke out
  { ...DRIFT, name: 'r05_drift', setup: new Function(`(${DRIFT.setup})(); const G = __G, c = G.game.pcar; c.parts = { ...c.parts, smoke: 'blue' };
    __X.pre.push(() => { for (const p of G.crowd.npcs) if (Math.hypot(p.x - c.x, p.z - c.z) < 25) { p.x = 600; p.z = 600; } });`),
    caps: [[30, 84, '<small>New</small>Tyre smoke, in colour']] },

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

  // your cat and the cat wand (#1892, #1908): the `cats` mode's lines (Torget at noon, a cat of your own), then Leka once it sits at
  // your heels. The wand's feather lies where the game's view looks, so the shot moves the view: it flicks the feather about while the
  // cat stalks, and holds it still once it crouches, so the pounce lands on it. The camera stands beyond the feather, so the cat
  // creeps and pounces towards it
  { name: 'r07_cats', n: 135, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(30);
    for (const line of ['go torget', 'time noon', 'time hold', 'adopt cat']) G.commands.run(line, 'script');
    X.pre.push(() => { for (const q of G.crowd.npcs) if (Math.hypot(q.x - p.x, q.z - p.z) < 25) { q.x = 600; q.z = 600; } });   // the crowd keeps out of the frame
    const k = G.colony.cats.find(c => c.owned);
    if (!k) throw new Error('r07_cats: adopt cat gave you no cat');
    for (let t = 0; t < 300 && k.state !== 'sit'; t++) __step(1);   // it comes to your heels and sits
    // the feather 2.2 m off on the far side of you from the cat (a level view puts it furthest), so the cat crosses to it
    const base = Math.atan2(p.x - k.x, -(p.z - k.z)) - 0.45; G.view.camYaw = base; G.view.camPitch = 0.06;
    G.colony.play(k);
    const w = G.colony.wand; if (!w) throw new Error('r07_cats: Leka did not start the wand (state ' + k.state + ')');
    let t = 0;   // the flick: the feather swings while the cat stalks, and lies still while it crouches and flies
    X.pre.push(dt => { const w = G.colony.wand; if (!w) return; if (!k.pounce && !w.landing && w.restS <= 0) t += dt; G.view.camYaw = base + 0.28 * Math.sin(t * 2.6); });
    for (let s = 0; s < 150 && !(k.state === 'play' && !k.pounce && Math.hypot(k.x - w.toy.x, k.z - w.toy.z) < 2); s++) __step(1);   // into the stalk, near the feather
    if (!G.colony.wand || k.state !== 'play') throw new Error('r07_cats: the wand game ended before the stalk (' + k.state + ')');
    X.hideToast();
    // in front of the cat, beyond the feather it watches, so its face is to the camera: 25° off its heading, to the side that
    // keeps you behind it holding the wand, at the height of a crouching person. It follows the cat's heading, eased, so the cat
    // stays face on as it turns after the flick, and 2 m off as it comes, so the pounce lands in the frame
    const fx = w.toy.x - k.x, fz = w.toy.z - k.z, side = ((p.x - k.x) * fz - (p.z - k.z) * fx) > 0 ? -1 : 1;
    let hx = Math.sin(k.h), hz = -Math.cos(k.h), lx = k.x, lz = k.z;
    X.setCam(cam => { hx += (Math.sin(k.h) - hx) * 0.06; hz += (-Math.cos(k.h) - hz) * 0.06; const l = Math.hypot(hx, hz) || 1, ux = hx / l, uz = hz / l;
      lx += (k.x - lx) * 0.15; lz += (k.z - lz) * 0.15;
      const a = 0.44 * side, rx = ux * Math.cos(a) - uz * Math.sin(a), rz = ux * Math.sin(a) + uz * Math.cos(a), r = 2,
        cx = lx + rx * r, cz = lz + rz * r, tx = lx + ux * 0.5, tz = lz + uz * 0.5;
      X.lens(cam, 30); cam.position.set(cx, G.hAt(cx, cz) + 0.5, cz); cam.lookAt(tx, G.hAt(tx, tz) + 0.18, tz); });
    let crouched = false;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (k.pounce) crouched = true; else if (crouched) { crouched = false; X.mark('pounce', i); }   // it leaves the ground
      X.caps(i, [[12, 126, '<small>New: a cat wand</small>Play with your cat']]); }; } },

  // and the loaf (#1908): your cat, sat long enough to settle onto its belly with its paws tucked under, on the grass where the wand
  // shot plays, filmed face on as it looks at you
  { name: 'r07b_loaf', n: 90, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(34);
    for (const line of ['go torget', 'time noon', 'time hold', 'adopt cat']) G.commands.run(line, 'script');
    X.pre.push(() => { for (const q of G.crowd.npcs) if (Math.hypot(q.x - p.x, q.z - p.z) < 25) { q.x = 600; q.z = 600; } });   // the crowd keeps out of the frame
    const k = G.colony.cats.find(c => c.owned);
    if (!k) throw new Error('r07b_loaf: adopt cat gave you no cat');
    for (let t = 0; t < 300 && k.state !== 'sit'; t++) __step(1);
    // you step round to 2 m in front of it, inside the 2.5 m it follows from, so it stays sat and its head turns to you: the camera
    // stands between, so it looks into the lens. You are hidden, as the game hides you in a car
    const h0 = k.h; p.x = k.x + Math.sin(h0) * 2; p.z = k.z - Math.cos(h0) * 2;
    X.pre.push(() => { p.mesh.visible = false; });
    __step(30 * 9); X.hideToast();   // 6 s sitting before it loafs, and the settling
    if (k.state !== 'sit') throw new Error('r07b_loaf: your cat got up (' + k.state + ')');
    // face on, a little above it, coming slowly round from one cheek to the other
    X.setCam(cam => { const e = X.ss(X.k), a = h0 + X.lerp(-0.35, 0.35, e), r = X.lerp(1.5, 1.25, e), x = k.x + Math.sin(a) * r, z = k.z - Math.cos(a) * r;
      X.lens(cam, 34); cam.position.set(x, G.hAt(x, z) + 0.42, z); cam.lookAt(k.x, G.hAt(k.x, k.z) + 0.14, k.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[10, 82, '<small>Cats move like cats</small>Sit, loaf, pounce']]); }; } },

  // the cats' coats (#1624) on their rounder shape: six strays in six coats, sat in a row on Torget, filmed low as the camera slides
  // along them. A stray's coat is rolled when it is made, so the shot makes strays until it has six coats, keeps one of each and
  // lets the rest go (the cats' meshes follow colony.cats). Each is held sat in its place, facing the camera's path; you are hidden
  { name: 'r07c_coats', n: 90, setup: () => { const G = __G, X = __X, p = G.player, col = G.colony; X.start(); X.mode('cine'); X.fov(36);
    for (const line of ['go torget', 'time noon', 'time hold']) G.commands.run(line, 'script');
    X.pre.push(() => { p.mesh.visible = false; for (const q of G.crowd.npcs) if (Math.hypot(q.x - p.x, q.z - p.z) < 25) { q.x = 600; q.z = 600; } });   // the crowd keeps out of the frame
    __step(10); X.hideToast();
    // a heading with 8 m of open ground ahead of you, for the row and the camera
    const open = h => [2, 4, 6, 8].every(d => !X.inBuilding(p.x + Math.sin(h) * d, p.z - Math.cos(h) * d, 1.5));
    let h0 = null; for (let a = 0; a < 16 && h0 === null; a++) if (open(a * Math.PI / 8)) h0 = a * Math.PI / 8;
    if (h0 === null) throw new Error('r07c_coats: no open ground round you on Torget');
    const keep = [], seen = new Set();
    for (let t = 0; t < 80 && keep.length < 6; t++) { const k = col.spawnNear(p); if (!seen.has(k.coat.id)) { seen.add(k.coat.id); keep.push(k); } }
    if (keep.length < 6) throw new Error('r07c_coats: only ' + keep.length + ' coats in 80 strays');
    col.cats.splice(0, col.cats.length, ...keep);
    const fx = Math.sin(h0), fz = -Math.cos(h0), rx = Math.cos(h0), rz = Math.sin(h0), c = { x: p.x + fx * 4, z: p.z + fz * 4 };   // 4 m ahead of you, the row across your view
    const spots = keep.map((k, j) => ({ k, x: c.x + rx * (j - 2.5) * 0.7, z: c.z + rz * (j - 2.5) * 0.7 }));
    const hold = () => { for (const { k, x, z } of spots) { k.x = x; k.z = z; k.h = k.want = h0 + Math.PI; k.state = 'sit'; k.speed = 0; k.t = 5; k.pounce = null; } };
    hold(); X.pre.push(hold); __step(20); X.hideToast();
    // low, 3.2 m off the row (four or five cats in frame), sliding along it from one end to the other and looking a little ahead of where it is
    X.setCam(cam => { const s = X.lerp(-1.3, 1.3, X.ss(X.k)), x = c.x - fx * 3.2 + rx * s, z = c.z - fz * 3.2 + rz * s, tx = c.x + rx * s * 0.6, tz = c.z + rz * s * 0.6;
      X.lens(cam, 36); cam.position.set(x, G.hAt(x, z) + 0.4, z); cam.lookAt(tx, G.hAt(tx, tz) + 0.15, tz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 0) X.mark('coats', i);
      X.caps(i, [[8, 82, '<small>New cats</small>Rounder, in eleven coats']]); }; } },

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
  // its tabs to the lab's (#1835), where what is still an experiment is switched on. inpage.js hides #pause in every capture, so this shot takes that rule out first
  { name: 'r12_menu', n: 120, setup: () => { const X = __X; X.start(); X.fov(50); __step(20); X.hideToast();
    for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (let r = rules.length - 1; r >= 0; r--) if (rules[r].selectorText === '#pause' && rules[r].style.display === 'none') sheet.deleteRule(r); }
    document.getElementById('tx').style.zIndex = 10000;   // the caption over the menu
    const press = code => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true })); };
    const tab = k => { const b = document.querySelectorAll('#menu-tabs button')[k]; if (b) b.click(); };
    window.__frame = (i, n) => { X.k = i / (n - 1); if (i === 4) press('Escape'); if (i === 30) tab(1); if (i === 58) { document.getElementById('tab-lab').click(); X.mark('lab', i); }
      if (!document.getElementById('pause').hidden) X.mark('menu', i);
      X.caps(i, [[10, 54, '<small>New</small>One menu, with tabs'], [62, 114, '<small>In the lab tab</small>A night heist']]); }; } },

  // the character builder (#1263) and who you play as (#1875), both in the lab for players: `look` opens it where you stand, the
  // camera round to your front. With ?lab=characters its first tab is Characters, and picking one stands them in your place at once,
  // as a part shows on the car on the lift: Conny, EPA-lillebror, Kaparen. Then Your look: a cap, a jacket, shorts. Nothing is
  // confirmed, as playing someone loads the page again. The shot keeps the builder's screen and the game's camera, as r19_garage does
  { name: 'r23_look', n: 150, query: '&lab=characters', setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.fov(50);
    for (const line of ['go torget', 'time noon', 'time hold']) G.commands.run(line, 'script');
    X.pre.push(() => { for (const q of G.crowd.npcs) if (Math.hypot(q.x - p.x, q.z - p.z) < 25) { q.x = 600; q.z = 600; } });   // the crowd keeps out of the frame
    __step(10); X.hideToast(); G.commands.run('look', 'script'); __step(4);
    const root = document.getElementById('look');
    if (!root || root.hidden) throw new Error('r23_look: look did not open the character builder');
    if (!root.querySelector('[data-act="choose:conny"]')) throw new Error('r23_look: no Characters tab (is the characters lab on?)');
    // the caption over the builder's screen, at the top between its plates (each about a fifth of the width)
    document.getElementById('tx').style.zIndex = 10000; Object.assign(document.querySelector('#tx .cap').style, { top: '12%', bottom: 'auto', left: '20%', right: '20%', lineHeight: 1.1 });
    const click = act => { const b = root.querySelector(`[data-act="${act}"]`); if (b && !b.disabled) b.click(); };
    // a hat and a top have two options each (none or a cap, a t-shirt or a jacket), so Your look puts on one of each, then shorts (hair hides under the cap)
    // You again before Your look, so its button saves the look to play as yourself, not as Kaparen
    const steps = { 16: 'choose:conny', 38: 'choose:lillebror', 60: 'choose:kaparen', 82: 'choose:you', 88: 'tab:look', 94: 'part:hat', 100: 'pick:1', 108: 'part:top', 114: 'pick:1', 122: 'part:bottom', 128: 'pick:1' };
    // straight on its front: the box person has eyes and a mouth (#2092), so it reads as facing you
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (steps[i]) click(steps[i]); if (i === 16) X.mark('characters', i);
      X.caps(i, [[6, 82, '<small>In the lab: a character builder</small>Play as Conny,<br>EPA-lillebror or Kaparen'], [90, 146, '<small>In the lab</small>Or build your own look']]); }; } },

  // carjacking (#1776, #1777): a car in traffic, stopped beside you; E opens its door, throws its driver out and climbs in. The car is
  // held still through the climb (the animation stops if it moves), then pulls away. The camera stands ahead of the car on the door's side
  { name: 'r14_carjack', n: 90, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(46);
    __step(60); X.hideToast();
    const c = G.cars.filter(o => o.mode === 'ai' && !X.inBuilding(o.x, o.z, 4)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (!c) throw new Error('r14_carjack: no car in traffic');
    let hold = true; X.pre.push(() => { if (hold) c.v = 0; });
    const lx = -Math.cos(c.h), lz = -Math.sin(c.h), fx = Math.sin(c.h), fz = -Math.cos(c.h);   // the car's left (its driver's door) and its front
    p.x = c.x + lx * 2.2 - fx * 0.3; p.z = c.z + lz * 2.2 - fz * 0.3; __step(4); X.hideToast();
    const cx = c.x + lx * 4.5 + fx * 4, cz = c.z + lz * 4.5 + fz * 4;
    X.setCam(cam => { cam.position.set(cx, G.hAt(cx, cz) + 1.4, cz); cam.lookAt(X.lerp(c.x + lx * 1.5, c.x, X.ss(X.k * 2 - 1)), G.hAt(c.x, c.z) + 1.0, X.lerp(c.z + lz * 1.5, c.z, X.ss(X.k * 2 - 1))); });
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (i === 14) { G.action(); X.mark('carjack', i); }
      if (i === 15) X.hideToast();
      if (i === 50) { hold = false; X.pts = X.route(c.x, c.z, c.h, 200); X.autopilot(X.pts, { max: 9 }); }   // the door is shut by 40
      X.caps(i, [[24, 84, '<small>New</small>Any car is yours. Its driver disagrees']]); }; } },

  // people jumping clear of a car coming at them (#1930): the carjack's own car, taken the same way off the same street, driven
  // on down the road at town speed (9 m/s, which they clear) at three people crossing it. They're held where they stand, facing
  // the car (angry people wait where they are while you're in a car), and let go once it is close enough for them to see it, so
  // the crowd's own rule makes each one freeze, then leap to the side of its path they're on. The camera stands in the road beyond them
  { name: 'r14b_dodge', n: 60, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(40);
    __step(60); X.hideToast();
    const c = G.cars.filter(o => o.mode === 'ai' && !X.inBuilding(o.x, o.z, 4)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (!c) throw new Error('r14b_dodge: no car in traffic');
    let hold = true; X.pre.push(() => { if (hold) c.v = 0; });
    p.x = c.x - Math.cos(c.h) * 2.2 - Math.sin(c.h) * 0.3; p.z = c.z - Math.sin(c.h) * 2.2 + Math.cos(c.h) * 0.3; __step(4);
    G.action(); __step(45); hold = false; X.hideToast();
    if (!G.game.inCar || G.game.pcar !== c) throw new Error('r14b_dodge: the carjack did not put you in the car');
    const pts = X.route(c.x, c.z, c.h, 260); X.clearTraffic(pts);
    X.pre.push(() => G.wanted.clear());   // the theft's star brings a police car up behind it, into the frame: kept out of this shot
    // a straight stretch 50 m or more down the road, so the car is at speed when it gets there
    const len = pts.reduce((s, q, i) => i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0);
    let s0 = -1;
    for (let s = 50; s < len - 30 && s0 < 0; s += 2) { const a = X.along(pts, s - 30).h, b = X.along(pts, s + 15).h;
      if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) < 0.06) s0 = s; }
    if (s0 < 0) throw new Error('r14b_dodge: no straight stretch down the road');
    const mid = X.along(pts, s0), fx = Math.sin(mid.h), fz = -Math.cos(mid.h), rx = -fz, rz = fx;   // the car's way there, and its right
    // three people crossing, spread across its path (m along, m right of its line): each leaps to the side of the car's path they're
    // on as it reaches them, so the group splits both ways
    const AT = [[0, -0.8], [1.4, 0.35], [-0.9, 1.1]];
    const crowd = G.crowd.npcs.filter(n => !n.down && !(n.mad > 0)).sort((a, b) => Math.hypot(a.x - mid.x, a.z - mid.z) - Math.hypot(b.x - mid.x, b.z - mid.z)).slice(0, 3);
    if (crowd.length < 3) throw new Error('r14b_dodge: not three people in the crowd');
    const spot = crowd.map((n, j) => ({ n, x: mid.x + fx * AT[j][0] + rx * AT[j][1], z: mid.z + fz * AT[j][0] + rz * AT[j][1], held: true }));
    X.pre.push(() => { for (const o of spot) { if (!o.held) continue;
      const ahead = (o.x - c.x) * Math.sin(c.h) - (o.z - c.z) * Math.cos(c.h);
      if (ahead < 9.8) { o.held = false; o.n.mad = 0; continue; }   // let go: the crowd sees the car in this same step
      o.n.x = o.x; o.n.z = o.z; o.n.mad = 30; o.n.dodge && (o.n.dodge.s = 0); } });
    X.autopilot(pts, { max: 9 }); X.pts = pts;
    for (let t = 0; t < 600 && Math.hypot(c.x - mid.x, c.z - mid.z) > 19; t++) __step(1);
    if (Math.hypot(c.x - mid.x, c.z - mid.z) > 19) throw new Error('r14b_dodge: the car never got near them');   // else they'd stay held, and nobody leaps
    if (c.v < 7) throw new Error('r14b_dodge: the car is not at speed (' + c.v.toFixed(1) + ' m/s)');
    X.hideToast();
    // the camera: in the road beyond them, off the car's left, looking back up the road at it coming
    const cx = mid.x + fx * 6.5 - rx * 3, cz = mid.z + fz * 6.5 - rz * 3;
    if (X.inBuilding(cx, cz, 1)) throw new Error('r14b_dodge: the camera would stand in a building');
    let lx = mid.x, lz = mid.z;
    X.setCam(cam => { const tx = (mid.x * 3 + c.x) / 4, tz = (mid.z * 3 + c.z) / 4; lx += (tx - lx) * 0.15; lz += (tz - lz) * 0.15;
      X.lens(cam, 40); cam.position.set(cx, G.hAt(cx, cz) + 1.2, cz); cam.lookAt(lx, G.hAt(lx, lz) + 0.9, lz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (crowd.some(q => q.dodge && q.dodge.s > 0 && q.dodge.s <= q.dodge.dashS)) X.mark('leap', i);   // the first of them off their feet
      X.caps(i, [[6, 56, '<small>New</small>People jump clear. Mostly']]); }; } },

  // Plåt-Pelle at work (#1861, #1948, #1954): Skroten at noon, the yard run on until he is at a heap throwing plåt onto it. You stand
  // 25 m off, further than he turns to watch you from, so he keeps working; the camera stands low, 5 m to his side and a little
  // behind, and frames him with the heap
  { name: 'r22_skroten', n: 90, setup: () => { const G = __G, X = __X, p = G.player, o = G.owner; X.start(); X.mode('cine'); X.fov(44);
    for (const line of ['time noon', 'time hold']) G.commands.run(line, 'script');
    const away = () => { const a = o.h + Math.PI; p.x = o.x + Math.sin(a) * 25; p.z = o.z - Math.cos(a) * 25; };
    let t = 0; for (; t < 30 * 90 && !(o.mode === 'work' && o.modeS >= 1); t++) { away(); __step(1); }   // up to 90 s of his day, to a second into a job: turned to the heap, 4 s of it left
    if (o.mode !== 'work') throw new Error('r22_skroten: Plåt-Pelle never got to work (' + o.mode + ')');
    X.hideToast();
    const fx = Math.sin(o.h), fz = -Math.cos(o.h), side = [1, -1].map(k => ({ x: o.x - fz * 5 * k - fx * 1.5, z: o.z + fx * 5 * k - fz * 1.5 })).find(c => !X.inBuilding(c.x, c.z, 0.8));
    if (!side) throw new Error('r22_skroten: no open side to film Plåt-Pelle from');
    X.setCam(cam => { const k = X.ss(X.k), x = o.x + (side.x - o.x) * X.lerp(1, 0.85, k), z = o.z + (side.z - o.z) * X.lerp(1, 0.85, k);   // pushing in
      cam.position.set(x, G.hAt(x, z) + 1.2, z); cam.lookAt(o.x + fx * 1.2, G.hAt(o.x, o.z) + 1.1, o.z + fz * 1.2); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[10, 82, '<small>New</small>Plåt-Pelle works his yard']]); }; } },

  // Plåt-Pelle's paint and parts (#454, #1789, #1796, #1798, #1800, #1825): the game's own `garage` mode puts a Volvo 240 on his lift
  // at noon, and E opens the garage. The shot keeps its screen and its camera. X.mix opens his own colour and turns its wheel 300°
  // from red, the car taking each colour as it goes; then X.dress clicks through every shelf that fits the car, the turntable
  // turning the car to show each part, so the parts that merge before the release come into the shot by themselves
  { name: 'r19_garage', n: 195, setup: () => { const G = __G, X = __X; X.start(); X.fov(50);
    for (const line of ['time noon', 'time hold', 'kr 50000', 'car volvo240', 'enter', 'go verkstan']) G.commands.run(line, 'script');
    __step(10); X.hideToast(); G.action(); __step(4);
    if (document.getElementById('garage').hidden) throw new Error('r19_garage: E did not open the garage on the lift');
    // the caption over the garage's screen, at the top between its plates: the bottom has the car's numbers
    document.getElementById('tx').style.zIndex = 10000; Object.assign(document.querySelector('#tx .cap').style, { top: '15%', bottom: 'auto' });
    // the wheel: four steps to open it and type the red, three frames apart, then 10° of hue a frame for 30 frames (to a magenta)
    // the shelves that show from the turntable's distance, the rest skipped so the whole round fits (r20_hop dresses it the same)
    const mix = X.mix('#d9482b', 30), steps = X.dress(['Guld', 'Hydraulik', 'Rosa neon'], undefined, ['fix', 'paint', 'special', 'decal', 'finish', 'vinyl', 'sticker', 'tint', 'hood', 'rear-bumper', 'diffuser', 'exhaust', 'headlights', 'tail-lights', 'smoke', 'underhood']);
    // Plåt-Pelle's toast is hidden: what he says is on the screen's own plate already
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 10) X.mark('garage', i);
      if (i >= 10 && i < 22 && (i - 10) % 3 === 0) mix.next(); else if (i >= 22 && i < 52) mix.next();
      if (i >= 60 && i % 4 === 0 && steps.next().value === 'pay') X.mark('paid', i);   // a step every 4 frames
      X.caps(i, [[6, 56, '<small>New: any colour</small>Mix your own paint'], [62, 116, '<small>New at Skroten</small>Plåt-Pelle\'s parts'], [124, 190, '<small>Wide arches, wings, rims, neon</small>Build your raggarbil']]); }; } },

  // the hydraulics (#459, #1825) and the neon (#1800): the same Volvo dressed on the lift at noon in December, then 15:00, held,
  // the low sun just before a December sunset, which leaves the body its colour and the neon its glow, and carried to Torget. The camera sits low off the front corner as J hops it, nose and tail
  { name: 'r20_hop', n: 150, query: '&clouds=clear', startMs: Date.UTC(2026, 11, 20, 11), setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(40);
    for (const line of ['time noon', 'time hold', 'kr 50000', 'car volvo240', 'enter', 'go verkstan']) G.commands.run(line, 'script');
    __step(10); X.hideToast(); G.action(); __step(4);
    for (const _ of X.mix('#d9482b', 30)) __step(1);   // the magenta the garage shot mixed
    for (const _ of X.dress(['Guld', 'Hydraulik', 'Rosa neon'], undefined, ['fix', 'paint', 'special', 'decal', 'finish', 'vinyl', 'sticker', 'tint', 'hood', 'rear-bumper', 'diffuser', 'exhaust', 'headlights', 'tail-lights', 'smoke', 'underhood'])) __step(2);   // dressed as r19_garage dresses it
    document.querySelector('#garage [data-act="close"]')?.click(); __step(4);
    for (const line of ['time 15:00', 'time hold', 'go torget']) G.commands.run(line, 'script');
    // the crowd keeps out of the frame
    const car = G.game.pcar; X.pre.push(() => { for (const p of G.crowd.npcs) if (Math.hypot(p.x - car.x, p.z - car.z) < 25) { p.x = 600; p.z = 600; } });
    __step(20); X.hideToast();
    const fx = Math.sin(car.h), fz = -Math.cos(car.h), rx = Math.cos(car.h), rz = Math.sin(car.h);
    const spot = [[5.5, -3], [5.5, 3], [6.5, 0]].map(([f, s]) => ({ x: car.x + fx * f + rx * s, z: car.z + fz * f + rz * s })).find(o => !X.inBuilding(o.x, o.z, 0.5)) || { x: car.x + fx * 6, z: car.z + fz * 6 };
    X.setCam(cam => { const k = X.ss(X.k), x = car.x + (spot.x - car.x) * X.lerp(0.85, 0.7, k), z = car.z + (spot.z - car.z) * X.lerp(0.85, 0.7, k);   // pushing in
      cam.position.set(x, G.hAt(x, z) + 0.55, z); cam.lookAt(car.x, G.hAt(car.x, car.z) + 0.6, car.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      for (const [f, j] of [[38, 0], [62, 1], [92, 2], [112, 3]]) if (i === f) { X.press('KeyJ'); X.mark('hop' + j, i); }
      X.caps(i, [[10, 60, '<small>New</small>Neon under the car'], [72, 142, '<small>And hydraulics</small>Press J']]); }; } },

  // moose (#1833): out of the village by the road, one grazing at the verge as a car goes by. The herd places them itself, round the
  // player, where they can stand; the shot drives out along the main road until one is beside it ahead, then films it from its far side
  { name: 'r16_moose', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(38);
    const pts = X.route(18.1, 32.7, 0, 2400, 1), h0 = Math.atan2(pts[1][0] - pts[0][0], -(pts[1][1] - pts[0][1]));
    X.clearTraffic(pts);
    const car = X.makeCar('volvo', '#7a2530', pts[0][0], pts[0][1], h0); X.getIn(car, true); X.autopilot(pts, { max: 16 }); X.pts = pts;
    // a moose ahead, within 12 m of the road and at least 30 m in front of the car
    const ahead = m => { const fx = Math.sin(car.h), fz = -Math.cos(car.h), d = (m.x - car.x) * fx + (m.z - car.z) * fz; return d > 30 && d < 70 ? d : 0; };
    let m = null;
    for (let t = 0; t < 4000 && !m; t++) { __step(1); m = G.moose.moose.find(o => o.state === 'graze' && ahead(o)); }
    if (!m) throw new Error('r16_moose: no moose by the road');
    X.hideToast();
    const dx = m.x - car.x, dz = m.z - car.z, fx = Math.sin(car.h), fz = -Math.cos(car.h);
    const side = Math.sign(dx * -fz + dz * fx) || 1;   // which side of the road it is on
    // 45° off its head, on whichever side is further from the road, 7 m off: face on, with the road beside or behind it
    const ax = -fz * side, az = fx * side, ux = Math.sin(m.h), uz = -Math.cos(m.h),
      turned = a => [ux * Math.cos(a) - uz * Math.sin(a), ux * Math.sin(a) + uz * Math.cos(a)],
      [rx, rz] = [turned(0.8), turned(-0.8)].sort((p, q) => (q[0] * ax + q[1] * az) - (p[0] * ax + p[1] * az))[0];
    const px = m.x + rx * 7, pz = m.z + rz * 7;
    let lx = m.x, lz = m.z;
    X.setCam(cam => { lx += (m.x - lx) * 0.1; lz += (m.z - lz) * 0.1; const tx = lx + ux * 0.8, tz = lz + uz * 0.8;
      X.lens(cam, 40); cam.position.set(px, G.hAt(px, pz) + 1.2, pz); cam.lookAt(tx, G.hAt(tx, tz) + 1.1, tz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[14, 112, '<small>New</small>Moose. Mind the verge']]); }; } },

  // the big reveal, last of the new things before the cards: the RC toys (#703, in the lab as `rc`) are the first time a player
  // sees Vrigstad from the air. `go ringbanan` stands you beside the plane at its stand on Torget, facing the ring course's first
  // ring; E throws it, and the shot flies it by the stick as a player does on keys (forward climbs, sideways banks). The game's own
  // camera follows the throw; on the beat at REVEAL it cuts to a camera behind the plane that pulls back and up until the
  // village lies under it, the plane a speck in the middle
  { name: 'r25_rc', n: 240, query: '&lab=rc', setup: async () => { const G = __G, X = __X, rc = () => window.__joyride?.state().rc, rings = () => window.__joyride?.state().rings; X.start();
    for (let t = 0; t < 100 && !(rc() && rings()); t++) { __step(1); await new Promise(r => setTimeout(r, 100)); }
    if (!rc() || !rings()) throw new Error('r25_rc: ?lab=rc did not load');   // `go ringbanan` needs the ring course too, which loads on its own
    for (const line of ['time noon', 'time hold', 'go ringbanan']) G.commands.run(line, 'script');
    X.pre.push(() => { for (const q of G.crowd.npcs) if (Math.hypot(q.x - G.player.x, q.z - G.player.z) < 12) { q.x = 600; q.z = 600; } });   // nobody walks into the throw
    __step(10); X.hideToast();
    const REVEAL = 75;   // frames: on the beat (a multiple of 15)
    // the plane's heading, from where it flew, eased, so the camera behind it doesn't jerk as it banks
    let px = null, pz = null, h = G.player.h, cp = null;
    const follow = cam => { const q = rc().plane;
      if (px !== null && Math.hypot(q.x - px, q.z - pz) > 0.05) { const t = Math.atan2(q.x - px, -(q.z - pz)); h += Math.atan2(Math.sin(t - h), Math.cos(t - h)) * 0.06; }
      px = q.x; pz = q.z;
      const k = X.ss(Math.min(1, X.k2)), back = X.lerp(5, 140, k), up = X.lerp(1.5, 95, k), x = q.x - Math.sin(h) * back, z = q.z + Math.cos(h) * back;
      const tp = { x, y: Math.max(q.y + up, G.hAt(x, z) + 3), z };
      if (!cp) cp = tp; else for (const a of ['x', 'y', 'z']) cp[a] += (tp[a] - cp[a]) * 0.25;
      X.lens(cam, 55); cam.position.set(cp.x, cp.y, cp.z); cam.lookAt(q.x + Math.sin(h) * X.lerp(4, 60, k), q.y - X.lerp(0, 25, k), q.z - Math.cos(h) * X.lerp(4, 60, k)); };
    window.__frame = (i, n) => { X.k = i / (n - 1); X.k2 = Math.max(0, (i - REVEAL) / (n - 30 - REVEAL)); X.hideToast();
      if (i === 10) { G.action(); X.mark('throw', i); }
      if (i === 11 && rc().steering == null) throw new Error('r25_rc: E did not throw the plane');
      if (i === REVEAL) { X.mode('cine'); X.setCam(follow); X.mark('reveal', i); }
      G.joy.y = i < 16 ? 0 : i < 120 ? 0.55 : 0.1;   // climb hard off the throw, then hold the height
      G.joy.x = i < 130 ? 0 : 0.25;                  // then a slow bank round the village
      X.caps(i, [[14, 66, '<small>Vrigstad, 1,400 people</small>Seen from the road. Until now'], [112, 176, '<small>From an RC plane</small>Vrigstad has never looked so small'], [186, 236, '<small>In the lab: RC toys</small>A plane with guns, a helicopter<br>and ten rings over Torget']]); }; } },

  // EPA-gänget (#704, in the lab as `crews`): `go crews` stands you in the car park behind Hemköp, looking at their gang EPA and them
  // hanging behind its boot. Then `crews angry` turns them on you, as shooting their car would: their gunner climbs onto the bed and
  // the bass box fires on the beat (#2137). God mode keeps you standing for the take. The camera stands to the side, so the EPA, the
  // gang and you are all in the frame
  { name: 'r24_crews', n: 150, query: '&lab=crews', setup: async () => { const G = __G, X = __X, p = G.player, crew = () => window.__joyride?.state().crews?.[0]; X.start(); X.mode('cine');
    for (let t = 0; t < 100 && !crew()?.car; t++) { __step(1); await new Promise(r => setTimeout(r, 100)); }
    if (!crew()?.car) throw new Error('r24_crews: ?lab=crews did not load');
    for (const line of ['time noon', 'time hold', 'god on', 'go crews']) G.commands.run(line, 'script');
    X.pre.push(() => { for (const q of G.crowd.npcs) if (Math.hypot(q.x - p.x, q.z - p.z) < 30) { q.x = 600; q.z = 600; } });
    __step(10); X.hideToast();
    if (crew().mode !== 'HANG') throw new Error('r24_crews: EPA-gänget are not hanging at their spot (' + crew().mode + ')');
    const c = crew().car, mx = (c.x + p.x) / 2, mz = (c.z + p.z) / 2, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1;
    const sx = mx + dz / d * (d * 0.55 + 4), sz = mz - dx / d * (d * 0.55 + 4);   // off to the car park's open side of the line from their car to you (the other side is Hemköp's wall)
    X.setCam(cam => { const k = X.k, x = X.lerp(sx, mx + (sx - mx) * 0.85, k), z = X.lerp(sz, mz + (sz - mz) * 0.85, k); X.lens(cam, 40); cam.position.set(x, G.hAt(x, z) + 1.6, z); cam.lookAt(mx, G.hAt(mx, mz) + 1.1, mz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (i === 62) G.commands.run('crews angry', 'script');
      if (crew().fired > 0) X.mark('blast', i);
      X.caps(i, [[8, 58, '<small>In the lab: EPA-gänget</small>They hang out behind Hemköp'], [76, 144, '<small>Their bass box</small>Doubles as a cannon']]); }; } },

  // Knallen and Dragen (#1119, in the lab as `knallen`): the pedlar under his pack on his round of the village by day, his old
  // bandmate a step behind. The lab's code loads behind its flag, so the setup waits for it, then looks through the day ten minutes
  // at a time for a walk that lasts, runs the clock again, and films the two walking up to a camera on the verge ahead of them. Draugr, his
  // night, stays for players to find
  { name: 'r21_knallen', n: 120, query: '&lab=knallen', setup: async () => { const G = __G, X = __X, kn = () => window.__joyride?.state().knallen; X.start(); X.mode('cine'); X.fov(40);
    for (let t = 0; t < 100 && !kn(); t++) { __step(1); await new Promise(r => setTimeout(r, 100)); }
    if (!kn()) throw new Error('r21_knallen: ?lab=knallen did not load');
    // his day is planned on the clock, so the search holds it, and the take runs it again: held, the two stand frozen mid-step.
    // A walk counts once he is still on it ten minutes on, so it doesn't end at a stop during the take
    const at = m => { G.commands.run(`time ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, 'script'); __step(3); return kn().activity === 'walk'; };
    G.commands.run('time hold', 'script');
    let found = -1;
    for (let m = 8 * 60; m <= 17 * 60 && found < 0; m += 10) if (at(m) && at(m + 10)) found = m;
    if (found < 0 || !at(found + 2)) throw new Error('r21_knallen: Knallen is never out walking today');
    G.commands.run('time run', 'script');
    G.commands.run('go knallen', 'script'); __step(2);
    // his heading, from where he walked: a second and a half at a time, until he has gone half a metre
    const a = { ...kn().knallen }; let b = a;
    for (let t = 0; t < 8 && Math.hypot(b.x - a.x, b.z - a.z) < 0.5; t++) { __step(45); b = { ...kn().knallen }; }
    const h = Math.atan2(b.x - a.x, -(b.z - a.z)), fx = Math.sin(h), fz = -Math.cos(h);
    G.player.x = b.x - fx * 30; G.player.z = b.z - fz * 30;   // you, out of the frame behind them
    X.pre.push(() => { for (const p of G.crowd.npcs) if (Math.hypot(p.x - b.x, p.z - b.z) < 20) { p.x = 600; p.z = 600; } });
    __step(2); X.hideToast();
    // a camera that stands on the verge ahead of them, a step to one side, so they walk up to it and the village moves behind
    // them: it only turns to keep Knallen in the frame, and looks back past him to Dragen
    const ax = b.x + fx * 9 - fz * 1.8, az = b.z + fz * 9 + fx * 1.8;
    let lx = b.x, lz = b.z;
    X.setCam(cam => { const k = kn().knallen; lx += (k.x - lx) * 0.2; lz += (k.z - lz) * 0.2;
      X.lens(cam, 40); cam.position.set(ax, G.hAt(ax, az) + 1.3, az); cam.lookAt(lx - fx * 1.2, G.hAt(lx, lz) + 1.2, lz - fz * 1.2); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[14, 112, '<small>Also in the lab</small>Knallen and Dragen walk the village']]); }; } },

  // and the rest: a card for each, held three beats so it can be read (45 frames), the last a bar (60), over the chase seen from
  // above, dimmed. The new sounds are named here, since the rig records none of the game's own sound
  { name: 'r11_also', n: 285, setup: () => { const X = __X; X.chase('volvo', '#7a2530', 260, [12, 20, 28], 30); X.mode('cine'); X.fov(52); X.setCam(X.rigDrone(18, 14, 6, 9));
    const lines = ['<p>Also new</p><h2>Every engine its own sound</h2>', '<p>Also new</p><h2>Footsteps, woods, lake and wind</h2>', '<p>Also new</p><h2>Waypoints that clear</h2>', '<p>Also new</p><h2>Respray your tractor</h2>', '<p>Also new</p><h2>The police radio speaks Småländska</h2>', '<p>And</p><h2>Over 20 fixes and speed-ups</h2>'];
    const HOLD = 45;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.fade(0.55); const j = Math.min(lines.length - 1, Math.floor(i / HOLD)), from = j * HOLD, to = j === lines.length - 1 ? n - 1 : from + HOLD - 1;
      X.card(lines[j], X.io(i - from, 0, to - from, 5)); if (i === from) X.mark('card' + j, i); }; } },

  { name: 'r09_title', n: 150, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.74); __step(200);
    window.__frame = (i, n) => { X.fade(i < 12 ? X.lerp(1, 0.74, i / 12) : i > n - 24 ? X.lerp(0.74, 1, (i - (n - 24)) / 20) : 0.74);
      X.card('<h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div><p>${VERSION} · out now</p><div class="url">vrigstad-joyride.se/play/</div>', X.io(i, 10, n - 4, 10)); };`) },

  // the last word: the Discord, over the same dimmed scene as the title card, in Vrigstad's own spelling
  { name: 'r13_discord', n: 105, setup: new Function(`const X = __X; X.mode('cine'); X.fov(50); X.fade(0.8); __step(200);
    window.__frame = (i, n) => { X.fade(i < 10 ? X.lerp(1, 0.8, i / 10) : i > n - 20 ? X.lerp(0.8, 1, (i - (n - 20)) / 16) : 0.8);   // up out of the title's fade, and back down at the end
      X.card('<p>Welkåm to Vrigstad!</p><h2>Join the Discord</h2><p>for more updates</p><div class="url">${DISCORD}</div>', X.io(i, 4, n - 6, 8)); };`) },

  // after the credits: a beat of black, then Torget on a December night, your Volvo parked, and a second Volvo's lights coming up the road
  // to pull in beside it. Only a hint at multiplayer (#411) in the next release: no other player's name or menu is shown. The second car is
  // in the mode the game gives another player's car ('remote', which the traffic leaves alone and lights as driven), moved by hand as
  // 14a_roof_surf moves its car, so the shot needs no multiplayer code
  { name: 'r18_stinger', n: 210, query: '&clouds=clear&lights=on', startMs: Date.UTC(2026, 11, 20, 21), setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(42);
    G.commands.run('time hold', 'script');   // 22:00 on a December night, held: dark (a July night is a light twilight)
    const pts = X.route(18.1, 32.7, 0, 600, 1), S = 46, SIDE = 1.7; X.clearTraffic(pts);
    // a straight stretch out of the square, so the friend's lights come straight up the road: the one whose heading turns least over the approach
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const turn = s0 => { let m = 0; for (let s = s0; s <= s0 + S + 10; s += 2) m = Math.max(m, Math.abs(wrap(X.along(pts, s).h - X.along(pts, s0).h))); return m; };
    let s0 = 80; for (let s = 80; s < 500; s += 4) if (turn(s) < turn(s0)) s0 = s;
    const at = (s, side) => { const o = X.along(pts, s0 + s); return { x: o.x + Math.cos(o.h) * side, z: o.z + Math.sin(o.h) * side, h: o.h }; };
    const me = at(S, -SIDE), mine = X.makeCar('volvo', '#7a2530', me.x, me.z, me.h); X.getIn(mine, true);
    // the crowd keeps out of the frame: anyone who walks near the cars or the camera is sent far off
    X.pre.push(() => { for (const p of G.crowd.npcs) if (Math.hypot(p.x - me.x, p.z - me.z) < 40) { p.x = 600; p.z = 600; } });
    const f0 = at(0, SIDE), friend = X.makeCar('volvo', '#27406b', f0.x, f0.z, f0.h); friend.mode = 'remote';
    __step(20); X.hideToast(); X.fade(1);
    // still, low, ahead of the cars and off the friend's side, looking back between the two lanes, so the friend's lights are seen the whole way up
    const fx = Math.sin(me.h), fz = -Math.cos(me.h), rx = Math.cos(me.h), rz = Math.sin(me.h), mid = at(S - 14, 0);
    const cx = me.x + fx * 9 + rx * (2 * SIDE + 3.2), cz = me.z + fz * 9 + rz * (2 * SIDE + 3.2);
    X.setCam(cam => { cam.position.set(cx, G.hAt(cx, cz) + 0.9, cz); cam.lookAt(mid.x, G.hAt(mid.x, mid.z) + 1.1, mid.z); });
    const ARRIVE = [40, 132];   // frames: the friend sets off out of the dark and stops beside you
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      const k = Math.min(1, Math.max(0, (i - ARRIVE[0]) / (ARRIVE[1] - ARRIVE[0]))), e = 1 - (1 - k) * (1 - k);   // eases to a stop
      const q = at(S * e, SIDE); friend.x = q.x; friend.z = q.z; friend.h = q.h; friend.v = k < 1 ? 2 * S * (1 - k) / ((ARRIVE[1] - ARRIVE[0]) / 30) : 0; friend.brk = k > 0.6 && k < 1; G.placeCar(friend);
      if (i === ARRIVE[1]) X.mark('arrive', i);
      X.fade(i < 30 ? 1 : i < 42 ? X.lerp(1, 0, (i - 30) / 12) : i < 150 ? 0 : i < 162 ? X.lerp(0, 1, (i - 150) / 12) : 1);
      X.card('<p>Vrigstad Joyride will return</p><h2>Bring a friend</h2><p>v0.2.0</p>', X.io(i, 166, n - 4, 8)); }; } },
];

// The cut, in the order the shots play (125 s)
const CUT = ['01_open', '02_aerial', 'r01_version', 'r02_bike_gate', 'r03_bike_jump', 'r04_trees', 'r05_drift', 'r14_carjack', 'r14b_dodge', 'r22_skroten', 'r19_garage', 'r20_hop', 'r06_roof', 'r16_moose', 'r07_cats', 'r07b_loaf', 'r07c_coats', 'r08_potato', 'r10_map', 'r12_menu', 'r23_look', 'r24_crews', 'r21_knallen', 'r25_rc', 'r11_also', '15_gripen', 'r09_title', 'r13_discord', 'r18_stinger'];
const ALL = [...teaser.all, ...NEW];
module.exports = CUT.map(name => { const s = ALL.find(o => o.name === name); if (!s) throw new Error('no shot ' + name); return { ...s, head: 0, len: s.n }; });
module.exports.spare = [];
module.exports.version = VERSION;
module.exports.out = 'release-' + VERSION;
module.exports.still = false;
module.exports.gif = [['r02_bike_gate', 0.6, 2.6], ['r03_bike_jump', 1.4, 3.4], ['r04_trees', 1.2, 3.2], ['r05_drift', 0.8, 2.6], ['r14_carjack', 0.4, 2.2], ['r20_hop', 1.1, 3.3], ['r06_roof', 1.2, 3.4], ['r16_moose', 0.6, 2.4],
  ['r07_cats', 0.5, 2.3], ['r07c_coats', 0.4, 2.4], ['r08_potato', 1, 3], ['r10_map', 0.4, 2], ['r12_menu', 0.4, 2], ['r23_look', 0.4, 2.6], ['r24_crews', 2.6, 4.6], ['r25_rc', 4, 6.5], ['15_gripen', 1.1, 2.9]];
