// fallow-ignore-file duplicate-export -- shots.js and this file are the same shape on purpose: cut.js and encode.js load one or the other and read the same names
// Shot list for the release trailer of v0.1.0 (pnpm run release-trailer): what is new since v0.1.0-beta.4, for the release notes
// and the Discord post. It works as shots.js does: each setup runs in a freshly loaded game page and defines window.__frame(i, n),
// called before every rendered frame, and frame counts are multiples of 15 so cuts land on the beat (120 BPM at 30 fps).
// A setup is sent to the page as its source, so it can't use anything from this file: each one is self-contained.
// It reuses four of the teaser's shots (the opening card, the aerial, the drift and Gripen!) by name.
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

  // tyre smoke (#1497): the teaser's drift (14e_drift), with its own caption; the game's own drift puts the smoke out
  { ...teaser.all.find(o => o.name === '14e_drift'), name: 'r05_drift', caps: [[30, 84, '<small>New</small>Tyre smoke']] },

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
  // cat stalks, and holds it still once it crouches, so the pounce lands on it. The camera lies low beyond the feather, on the side
  // away from you, so the cat creeps and pounces towards it
  { name: 'r07_cats', n: 135, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(38);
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
    // low beyond the feather, away from the cat, turned 40° to one side; you stand near the line from the cat to the feather, so
    // which side the flick has swung it to decides it
    const fx = w.toy.x - k.x, fz = w.toy.z - k.z, L = Math.hypot(fx, fz) || 1, ux = fx / L, uz = fz / L, side = ((p.x - w.toy.x) * uz - (p.z - w.toy.z) * ux) > 0 ? -1 : 1;
    const a = 0.7 * side, rx = ux * Math.cos(a) - uz * Math.sin(a), rz = ux * Math.sin(a) + uz * Math.cos(a);
    const cx = w.toy.x + rx * 1.4, cz = w.toy.z + rz * 1.4;
    let lx = (k.x + w.toy.x) / 2, lz = (k.z + w.toy.z) / 2;
    X.setCam(cam => { const m = G.colony.wand ? G.colony.wand.toy : k; lx += ((k.x + m.x) / 2 - lx) * 0.1; lz += ((k.z + m.z) / 2 - lz) * 0.1;
      cam.position.set(cx, G.hAt(cx, cz) + 0.32, cz); cam.lookAt(lx, G.hAt(lx, lz) + 0.16, lz); });
    let crouched = false;
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast();
      if (k.pounce) crouched = true; else if (crouched) { crouched = false; X.mark('pounce', i); }   // it leaves the ground
      X.caps(i, [[12, 126, '<small>New: a cat wand</small>Play with your cat']]); }; } },

  // and the loaf (#1908): your cat, sat long enough to settle onto its belly with its paws tucked under, on the grass where the wand
  // shot plays. The camera, at the cat's height, comes slowly round it, looking out over Torget
  { name: 'r07b_loaf', n: 90, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(34);
    for (const line of ['go torget', 'time noon', 'time hold', 'adopt cat']) G.commands.run(line, 'script');
    const kiosk = G.places.list.find(q => q.kind === 'kiosk');
    X.pre.push(() => { for (const q of G.crowd.npcs) if (Math.hypot(q.x - p.x, q.z - p.z) < 25) { q.x = 600; q.z = 600; } });   // the crowd keeps out of the frame
    const k = G.colony.cats.find(c => c.owned);
    if (!k) throw new Error('r07b_loaf: adopt cat gave you no cat');
    for (let t = 0; t < 300 && k.state !== 'sit'; t++) __step(1);
    __step(30 * 9); X.hideToast();   // 6 s sitting before it loafs, and the settling
    if (k.state !== 'sit') throw new Error('r07b_loaf: your cat got up (' + k.state + ')');
    X.pre.push(() => { p.mesh.visible = false; });   // you, a metre off, would stand in the frame: hidden, as the game hides you in a car
    // square to the line from the cat to you, so you stay out of the frame, on the side nearer the kiosk, so it looks out over Torget;
    // it comes round away from you
    const aP = Math.atan2(p.x - k.x, -(p.z - k.z)), off = s => Math.hypot(k.x + Math.sin(aP + s * 1.6) - kiosk.x, k.z - Math.cos(aP + s * 1.6) - kiosk.z),
      side = off(1) < off(-1) ? 1 : -1, a0 = aP + side * 1.6;
    X.setCam(cam => { const e = X.ss(X.k), a = a0 + side * 0.4 * e, r = X.lerp(1.5, 1.2, e), x = k.x + Math.sin(a) * r, z = k.z - Math.cos(a) * r;
      cam.position.set(x, G.hAt(x, z) + 0.3, z); cam.lookAt(k.x, G.hAt(k.x, k.z) + 0.12, k.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[10, 82, '<small>Cats move like cats</small>Sit, loaf, pounce']]); }; } },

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
      X.caps(i, [[10, 54, '<small>New</small>One menu, with tabs'], [62, 114, '<small>In the lab tab</small>A night heist, three new characters']]); }; } },

  // carjacking (#1776, #1777): a car in traffic, stopped beside you; E opens its door, throws its driver out and climbs in. The car is
  // held still through the climb (the animation stops if it moves), then pulls away. The camera stands ahead of the car on the door's side
  { name: 'r14_carjack', n: 120, setup: () => { const G = __G, X = __X, p = G.player; X.start(); X.mode('cine'); X.fov(46);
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
      if (i === 70) { hold = false; X.pts = X.route(c.x, c.z, c.h, 200); X.autopilot(X.pts, { max: 9 }); }
      X.caps(i, [[24, 112, '<small>New</small>Any car is yours. Its driver disagrees']]); }; } },

  // Plåt-Pelle and Bulten in their new look (#1861): Skroten at noon, you 3 m south of Pelle (the side his PR's own link looks from), so
  // he turns to watch you, and Bulten comes to greet you. The camera stands low, 2.6 m to your side, and frames the two: Pelle
  // looking your way, his dog at your feet
  { name: 'r22_skroten', n: 90, setup: () => { const G = __G, X = __X, p = G.player, o = G.owner, d = G.dog; X.start(); X.mode('cine'); X.fov(44);
    for (const line of ['time noon', 'time hold']) G.commands.run(line, 'script');
    const SIDE = 1;   // the camera's side of you: west of the line from Pelle to you, where the yard is open
    p.x = o.x - 0.4; p.z = o.z + 3.2;
    __step(30 * 2); X.hideToast();   // Pelle turns to you, and Bulten comes over
    const ux = (p.x - o.x) / Math.hypot(p.x - o.x, p.z - o.z), uz = (p.z - o.z) / Math.hypot(p.x - o.x, p.z - o.z), rx = -uz * SIDE, rz = ux * SIDE;
    let mx = o.x, mz = o.z, my = 1;
    X.setCam(cam => { const e = X.ss(X.k), back = X.lerp(0.6, 0.2, e), cx = p.x + ux * back + rx * 2.6, cz = p.z + uz * back + rz * 2.6;
      const near = Math.hypot(d.x - p.x, d.z - p.z) < 4, tx = near ? o.x * 0.6 + d.x * 0.4 : o.x, tz = near ? o.z * 0.6 + d.z * 0.4 : o.z, ty = near ? 0.8 : 1.2;
      mx += (tx - mx) * 0.08; mz += (tz - mz) * 0.08; my += (ty - my) * 0.08;
      cam.position.set(cx, G.hAt(cx, cz) + 1.05, cz); cam.lookAt(mx, G.hAt(mx, mz) + my, mz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[10, 82, '<small>A new look for</small>Plåt-Pelle and Bulten']]); }; } },

  // Plåt-Pelle's paint and parts (#454, #1789, #1796, #1798, #1800, #1825): the game's own `garage` mode puts a Volvo 240 on his lift
  // at noon, and E opens the garage. The shot keeps its screen and its camera. X.mix opens his own colour and turns its wheel 300°
  // from red, the car taking each colour as it goes; then X.dress clicks through every shelf that fits the car, the turntable
  // turning the car to show each part, so the parts that merge before the release come into the shot by themselves
  { name: 'r19_garage', n: 180, setup: () => { const G = __G, X = __X; X.start(); X.fov(50);
    for (const line of ['time noon', 'time hold', 'kr 50000', 'car volvo240', 'enter', 'go verkstan']) G.commands.run(line, 'script');
    __step(10); X.hideToast(); G.action(); __step(4);
    if (document.getElementById('garage').hidden) throw new Error('r19_garage: E did not open the garage on the lift');
    // the caption over the garage's screen, at the top between its plates: the bottom has the car's numbers
    document.getElementById('tx').style.zIndex = 10000; Object.assign(document.querySelector('#tx .cap').style, { top: '15%', bottom: 'auto' });
    // the wheel: four steps to open it and type the red, three frames apart, then 10° of hue a frame for 30 frames (to a magenta)
    const mix = X.mix('#d9482b', 30), steps = X.dress(['Guld', 'Hydraulik', 'Rosa neon']);
    // Plåt-Pelle's toast is hidden: what he says is on the screen's own plate already
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); if (i === 10) X.mark('garage', i);
      if (i >= 10 && i < 22 && (i - 10) % 3 === 0) mix.next(); else if (i >= 22 && i < 52) mix.next();
      if (i >= 60 && i % 5 === 0) steps.next();   // a shelf every 5 frames: the spoiler, roof and finish shelves (#1813, #1817) fill what was spare
      X.caps(i, [[6, 56, '<small>New: any colour</small>Mix your own paint'], [62, 116, '<small>New at Skroten</small>Plåt-Pelle\'s parts'], [124, 175, '<small>Wings, rims, hydraulics, neon</small>Build your raggarbil']]); }; } },

  // the hydraulics (#459, #1825) and the neon (#1800): the same Volvo dressed on the lift at noon in December, then 15:00, held,
  // the low sun just before a December sunset, which leaves the body its colour and the neon its glow, and carried to Torget. The camera sits low off the front corner as J hops it, nose and tail
  { name: 'r20_hop', n: 150, query: '&clouds=clear', startMs: Date.UTC(2026, 11, 20, 11), setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(40);
    for (const line of ['time noon', 'time hold', 'kr 50000', 'car volvo240', 'enter', 'go verkstan']) G.commands.run(line, 'script');
    __step(10); X.hideToast(); G.action(); __step(4);
    for (const _ of X.mix('#d9482b', 30)) __step(1);   // the magenta the garage shot mixed
    for (const _ of X.dress(['Guld', 'Hydraulik', 'Rosa neon'])) __step(2);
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
    const side = Math.sign(dx * -fz + dz * fx) || 1, cx = m.x - fz * side * 4.5 + fx * 5, cz = m.z + fx * side * 4.5 + fz * 5;   // just past the moose, on its far side from the road
    // on the moose as it walks, aimed low so it stands above the caption
    X.setCam(cam => { cam.position.set(cx, G.hAt(cx, cz) + 1.2, cz); cam.lookAt(m.x, G.hAt(m.x, m.z) + 0.9, m.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[14, 112, '<small>New</small>Moose. Mind the verge']]); }; } },

  // Knallen and Dragen (#1119, in the lab as `knallen`): the pedlar under his pack on his round of the village by day, his old
  // bandmate a step behind. The lab's code loads behind its flag, so the setup waits for it, then moves the clock on by half hours
  // until he is out walking, and films the two walking towards a camera that stands ahead of them, off to one side. Draugr, his
  // night, stays for players to find
  { name: 'r21_knallen', n: 120, query: '&lab=knallen', setup: async () => { const G = __G, X = __X, kn = () => window.__joyride?.state().knallen; X.start(); X.mode('cine'); X.fov(40);
    for (let t = 0; t < 100 && !kn(); t++) { __step(1); await new Promise(r => setTimeout(r, 100)); }
    if (!kn()) throw new Error('r21_knallen: ?lab=knallen did not load (it is PR 1856)');
    G.commands.run('time hold', 'script');
    for (let m = 8 * 60; m <= 17 * 60 && kn().activity !== 'walk'; m += 30) { G.commands.run(`time ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, 'script'); __step(3); }
    if (kn().activity !== 'walk') throw new Error('r21_knallen: Knallen is never out walking today');
    G.commands.run('go knallen', 'script'); __step(2);
    // his heading, from where he walked: a second and a half at a time, until he has gone half a metre
    const a = { ...kn().knallen }; let b = a;
    for (let t = 0; t < 8 && Math.hypot(b.x - a.x, b.z - a.z) < 0.5; t++) { __step(45); b = { ...kn().knallen }; }
    const h = Math.atan2(b.x - a.x, -(b.z - a.z)), fx = Math.sin(h), fz = -Math.cos(h);
    G.player.x = b.x - fx * 30; G.player.z = b.z - fz * 30;   // you, out of the frame behind them
    X.pre.push(() => { for (const p of G.crowd.npcs) if (Math.hypot(p.x - b.x, p.z - b.z) < 20) { p.x = 600; p.z = 600; } });
    __step(2); X.hideToast();
    // a camera that walks backwards ahead of them, a little to one side, at their pace: it eases after Knallen and the way he walks,
    // so it follows him round a corner, and looks back past him to Dragen
    let lx = b.x, lz = b.z, hx = fx, hz = fz, px = b.x, pz = b.z;
    X.setCam(cam => { const k = kn().knallen, dx = k.x - px, dz = k.z - pz, d = Math.hypot(dx, dz); px = k.x; pz = k.z;
      if (d > 1e-3) { hx += (dx / d - hx) * 0.05; hz += (dz / d - hz) * 0.05; const l = Math.hypot(hx, hz); hx /= l; hz /= l; }
      lx += (k.x - lx) * 0.2; lz += (k.z - lz) * 0.2;
      const r = X.lerp(4.6, 3.8, X.ss(X.k)), cx = lx + hx * r - hz * 1.6, cz = lz + hz * r + hx * 1.6;
      cam.position.set(cx, G.hAt(cx, cz) + 1.35, cz); cam.lookAt(lx - hx * 1.4, G.hAt(lx, lz) + 1.3, lz - hz * 1.4); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.hideToast(); X.caps(i, [[14, 112, '<small>Also in the lab</small>Knallen and Dragen walk the village']]); }; } },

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

// A shot of something still in a lab of an open PR plays only when this checkout has that lab: Knallen's round is PR 1856, and
// without it the shot's setup would throw and end the whole render
const hasLab = id => require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'src', 'lab', 'flags.ts'), 'utf8').includes(`id: '${id}'`);
// The cut, in the order the shots play (101 s with Knallen's round, 97 s without)
const CUT = ['01_open', '02_aerial', 'r01_version', 'r02_bike_gate', 'r03_bike_jump', 'r04_trees', 'r05_drift', 'r14_carjack', 'r22_skroten', 'r19_garage', 'r20_hop', 'r06_roof', 'r16_moose', 'r07_cats', 'r07b_loaf', 'r08_potato', 'r10_map', 'r12_menu', ...(hasLab('knallen') ? ['r21_knallen'] : []), 'r11_also', '15_gripen', 'r09_title', 'r13_discord', 'r18_stinger'];
const ALL = [...teaser.all, ...NEW];
module.exports = CUT.map(name => { const s = ALL.find(o => o.name === name); if (!s) throw new Error('no shot ' + name); return { ...s, head: 0, len: s.n }; });
module.exports.spare = [];
module.exports.version = VERSION;
module.exports.out = 'release-' + VERSION;
module.exports.still = false;
module.exports.gif = [['r02_bike_gate', 0.6, 2.6], ['r03_bike_jump', 1.4, 3.4], ['r04_trees', 1.2, 3.2], ['r05_drift', 0.8, 2.6], ['r14_carjack', 0.4, 2.2], ['r20_hop', 1.1, 3.3], ['r06_roof', 1.2, 3.4], ['r16_moose', 0.6, 2.4],
  ['r07_cats', 0.5, 2.3], ['r08_potato', 1, 3], ['r10_map', 0.4, 2], ['r12_menu', 0.4, 2], ['15_gripen', 1.1, 2.9]];
