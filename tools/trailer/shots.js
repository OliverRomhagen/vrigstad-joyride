// Shot list for the teaser. Each setup runs inside a freshly loaded game page and defines window.__frame(i, n),
// which is called before every rendered frame. Frame counts are multiples of 15 so cuts land on the beat (120 BPM at 30 fps).
// A shot can also carry caps, [[from, to, html], …]: captions capture.js draws over it, so another cut can reuse it with its own.
const card = html => new Function(`const X = __X; X.mode('cine'); X.fade(1); window.__frame = (i, n) => X.card(${JSON.stringify(html)}, X.io(i, 1, n - 1, 3));`);
const HERO = "'volvo', '#7a2530'";   // the dark red Volvo 240 used in every shot

const ALL = [
  { name: '01_open', n: 75, setup: () => { const X = __X; X.mode('cine'); X.fade(1);
    window.__frame = (i, n) => X.card('<p>Småland, Sweden</p><h3>57.3555° N · 14.4756° E</h3>', X.io(i, 8, n - 6, 12)); } },

  { name: '02_aerial', n: 165, setup: () => { const X = __X; X.start(); X.mode('cine'); X.wideShadows(); X.sunAt = { x: -40, z: 0 }; X.fov(46);
    X.setCam(cam => { const t = X.ss(X.k * 0.9 + 0.05); cam.position.set(X.lerp(-560, -300, t), X.lerp(190, 105, t), X.lerp(600, 350, t)); cam.lookAt(X.lerp(-60, -20, t), 6, X.lerp(40, -10, t)); });
    __step(60);
    window.__frame = (i, n) => { X.k = i / (n - 1); X.fade(1 - X.ss(i / 24));
      X.caps(i, [[22, 82, '<small>Vrigstad</small>Population 1,400'], [94, 158, 'Nothing ever happens here']]); }; } },

  { name: '03_torget', n: 105, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(48);
    let car = null, bd = 1e9; for (const c of G.cars) { const d = Math.hypot(c.x - G.player.x, c.z - G.player.z); if (c.mode === 'parked' && d < bd) { bd = d; car = c; } }
    for (const o of G.cars.slice()) if (o !== car && Math.hypot(o.x - car.x, o.z - car.z) < 5) G.removeCar(o);   // two Volvos overlap at the spawn point
    car = X.recolor(car, 'volvo', '#7a2530'); G.placeCar(car);
    const mx = (car.x + G.player.x) / 2, mz = (car.z + G.player.z) / 2, a0 = Math.atan2(G.player.x - car.x, G.player.z - car.z) + 1.9;
    X.setCam(cam => { const a = a0 + 0.42 * X.k, r = 15 - 3.5 * X.k, x = mx + Math.sin(a) * r, z = mz + Math.cos(a) * r; cam.position.set(x, G.hAt(x, z) + 2.1, z); cam.lookAt(mx, G.hAt(mx, mz) + 1.3, mz); });
    __step(10);
    window.__frame = (i, n) => { X.k = i / (n - 1); G.view.camYaw = Math.atan2(car.x - G.player.x, -(car.z - G.player.z)); G.joy.y = i > 24 ? 0.55 : 0;
      X.caps(i, [[12, 98, 'Until someone borrows a Volvo 240']]); }; } },

  // real gameplay: take an occupied car on a main road; the driver's line and the wanted star are the game's own
  { name: '04_steal', n: 120, setup: () => { const G = __G, X = __X; X.start(); __step(40);
    let c = null, bd = 1e9; for (const o of G.cars) { const d = Math.hypot(o.x + 20, o.z - 10); if (o.mode === 'ai' && G.R[o.ri].c <= 1 && d < bd) { bd = d; c = o; } }
    c = X.recolor(c, 'volvo', '#7a2530'); c.v = 0; let held = true; X.pre.push(() => { if (held) c.v = 0; });
    __step(2); G.player.x = c.x - Math.cos(c.h) * 2.3; G.player.z = c.z - Math.sin(c.h) * 2.3; G.player.h = c.h + Math.PI / 2;
    G.view.camYaw = Math.atan2(Math.cos(c.h), -Math.sin(c.h)) - 0.55; G.view.camPitch = 0.3; __step(12);
    window.__frame = (i, n) => { if (i === 22) { held = false; G.action(); }
      if (i === 34) X.autopilot(X.route(G.game.pcar.x, G.game.pcar.z, G.game.pcar.h, 900, 1)); }; } },

  { name: '05_chase_front', n: 60, setup: new Function(`const X = __X; X.chase(${HERO}, 230, [9, 15, 22], 33); X.mode('cine'); X.fov(60); X.setCam(X.rigFront(6.5, 1.9, 0.8, 8, 0.9));
    window.__frame = (i, n) => { X.k = i / (n - 1); };`) },

  { name: '06_card', n: 30, setup: card('<h2>881 buildings</h2>') },

  // the game's own camera and HUD, with the view dragged round to look back at the police
  { name: '07_chase_hud', n: 75, setup: new Function(`const X = __X; X.chase(${HERO}, 330, [9, 15, 22], 33);
    window.__frame = (i, n) => { X.k = i / (n - 1); __G.view.lookOff = 2.62 - 0.25 * X.k; __G.view.lookIdle = 0; };`) },

  { name: '08_card', n: 30, setup: card('<h2>Every real street</h2>') },

  { name: '09_chase_drone', n: 75, setup: new Function(`const X = __X; X.chase(${HERO}, 420, [9, 15, 22], 33); X.mode('cine'); X.fov(50); X.setCam(X.rigDrone(20, 13, 8, 10));
    window.__frame = (i, n) => { X.k = i / (n - 1); };`) },

  { name: '10_card', n: 30, setup: card('<h2>Zero permission</h2>') },

  { name: '11_chase_side', n: 60, setup: new Function(`const X = __X; X.chase(${HERO}, 520, [8, 14, 20], 33); X.mode('cine'); X.fov(62); X.setCam(X.rigSide(5.5, 3.5, 0.75));
    window.__frame = (i, n) => { X.k = i / (n - 1); };`) },

  { name: '12_epa', n: 120, setup: () => { const X = __X; X.chase('epa', '#c8372d', 620, [10, 16, 22]); X.fov(56); X.setCam(X.rigFront(7.5, 2.4, 1.15, 6, 1.0));
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[14, 108, '<small>Getaway car: EPA-traktor</small>Top speed 30 km/h']]); }; } },

  // eight losing tickets off camera, so the ninth gets the worst of the kiosk's lines
  { name: '13_triss', n: 135, setup: () => { const G = __G, X = __X; X.start(); const k = G.places.list.find(p => p.kind === 'kiosk');
    G.player.x = k.x + 0.2; G.player.z = k.z + 0.5; G.player.h = 0; G.view.camYaw = 0.5; G.view.camPitch = 0.27; X.capLeft(); __step(4);
    for (let j = 0; j < 8; j++) { X.buyTriss(); __step(30); } __step(110); X.hideToast();
    window.__frame = (i, n) => { if (i === 10) X.buyTriss(); X.caps(i, [[52, 128, '<small>Odds of winning on a trisslott</small>0.1 %']]); }; } },

  // funny: Jönköpingsvägen's bridge over the stream, the emote command, then the police
  { name: '13a_dance_bridge', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(42);
    const bx = -34, bz = -8, cx = -26, cz = 15, west = X.route(bx, bz, -Math.PI / 2, 120, 1);
    X.clearTraffic(west); G.player.x = bx; G.player.z = bz; G.player.h = Math.atan2(cx - bx, -(cz - bz)); G.view.camYaw = G.player.h; __step(30); X.hideToast();
    G.commands.run('emote dance', 'script');
    const py = () => G.player.mesh.position.y;
    X.setCam(cam => { const k = X.k, x = cx - 2 * k, z = cz - 1.5 * k; cam.position.set(x, py() + 4.2, z); cam.lookAt(bx - 3 - 2 * k, py() + 1.2, bz - 1); });
    // they brake to stop 8 m short of the dancer, as a patrol car pulling up
    X.pre.push(() => { for (const c of G.wanted.police) c.v = Math.min(c.v, Math.max(0, (Math.hypot(G.player.x - c.x, G.player.z - c.z) - 8) * 1.4)); });
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (i === 24) { G.wanted.addStar(); G.wanted.addStar(); }   // the cars spawn on the next step: stage them then
      if (i === 26) { X.hideToast(); G.wanted.police.forEach((c, j) => { c.x = bx - 36 - j * 12; c.z = -9.5 - j * 0.4; c.h = Math.PI / 2; c.v = 12; G.placeCar(c); }); }
      X.caps(i, [[8, 54, '<small>Plan A</small>Dance on a bridge'], [66, 112, '<small>Plan B</small>Keep dancing']]); }; } },

  // funny: the kiss emote at a passer-by, who stares back, then a patrol car pulls up
  { name: '13b_kiss', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(42); __step(20);
    const p = G.player, n = G.crowd.npcs.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const a = Math.atan2(n.x - p.x, -(n.z - p.z)), dx = Math.sin(a), dz = -Math.cos(a);   // from the hero to the passer-by
    n.x = p.x + dx * 2.4; n.z = p.z + dz * 2.4; const hold = { x: n.x, z: n.z }; p.h = a; G.view.camYaw = a; __step(4); X.hideToast();
    X.pre.push(() => { n.x = hold.x; n.z = hold.z; n.idle = 99; n.speed = 0; n.gawk = 9; n.h = a + Math.PI; });
    // over the passer-by's shoulder at the hero; the patrol car comes from beyond the hero
    X.setCam(cam => { const k = X.k, x = hold.x + dx * (5.2 - 0.8 * k) - dz * 2.0, z = hold.z + dz * (5.2 - 0.8 * k) + dx * 2.0; cam.position.set(x, G.hAt(x, z) + 1.8, z); cam.lookAt(p.x, G.hAt(p.x, p.z) + 1.3, p.z); });
    window.__frame = (i, k) => { X.k = i / (k - 1);
      if (i === 8) G.commands.run('emote kiss', 'script');
      if (i === 30) { G.wanted.addStar(); G.wanted.addStar(); }
      if (i === 32) { X.hideToast(); G.wanted.police.forEach((c, j) => { c.x = p.x - dx * (34 + j * 11); c.z = p.z - dz * (34 + j * 11); c.h = a; c.v = 10; G.placeCar(c); }); }
      X.caps(i, [[6, 54, '<small>Plan C</small>Blow a kiss'], [72, 114, '<small>The police</small>Not amused']]); };
    X.pre.push(() => { for (const c of G.wanted.police) c.v = Math.min(c.v, Math.max(0, (Math.hypot(p.x - c.x, p.z - c.z) - 9) * 1.4)); }); } },

  // a pinned ticket sequence (?seed=27392 in tools/trailer: four losers, then 10 000 riksdaler), so the ninth-ticket gag has its other end
  { name: '13c_triss_win', n: 135, query: '&seed=27392', setup: () => { const G = __G, X = __X; X.start(); X.fov(46); const k = G.places.list.find(p => p.kind === 'kiosk');
    G.player.x = k.x + 0.2; G.player.z = k.z + 0.5; G.player.h = 0; G.view.camYaw = 0.5; G.view.camPitch = 0.27; X.capLeft(); __step(4);
    for (let j = 0; j < 4; j++) { X.buyTriss(); __step(30); } __step(110); X.hideToast();
    window.__frame = (i, n) => { if (i === 10) X.buyTriss(); X.caps(i, [[6, 42, '<small>Odds of winning on a trisslott</small>0.1 %'], [62, 128, '<small>Ticket number five</small>10 000 riksdaler']]); }; } },

  // the one-minute wait is cut down to a few seconds for the trailer
  { name: '14_safe', n: 150, setup: () => { const G = __G, X = __X; X.start(); const p = G.places.list.find(o => o.kind === 'safe' && o.name === 'Gästgivaregatan');
    // the marker sits 1.4 m outside the door: the nearest wall point gives the outward direction, then start further out
    let qx = 0, qz = 0, bd = 1e9; for (const b of G.D.b) for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) { const dx = b.p[i] - b.p[j], dz = b.p[i + 1] - b.p[j + 1], L = dx * dx + dz * dz;
      const t = L ? Math.min(1, Math.max(0, ((p.x - b.p[j]) * dx + (p.z - b.p[j + 1]) * dz) / L)) : 0, cx = b.p[j] + dx * t, cz = b.p[j + 1] + dz * t, d = Math.hypot(p.x - cx, p.z - cz); if (d < bd) { bd = d; qx = cx; qz = cz; } }
    const nx = (p.x - qx) / bd, nz = (p.z - qz) / bd; G.player.x = p.x + nx * 6 + nz * 1.5; G.player.z = p.z + nz * 6 - nx * 1.5; G.view.camPitch = 0.3;
    G.wanted.addStar(); G.wanted.addStar(); __step(2); X.hideToast();
    G.wanted.police.forEach((c, i) => { c.x = p.x + 430 + i * 20; c.z = p.z + 300; c.v = 0; });
    let arrived = -1, inAt = -1;
    window.__frame = (i, n) => { const d = Math.hypot(p.x - G.player.x, p.z - G.player.z);
      if (inAt < 0) { if (d > 1.2) { G.view.camYaw = Math.atan2(p.x - G.player.x, -(p.z - G.player.z)); G.joy.y = 1; } else { G.joy.y = 0; if (arrived < 0) arrived = i; if (i - arrived >= 14) { G.action(); G.wanted.hideLeft = 2.4; inAt = i; } } }
      X.caps(i, inAt >= 0 ? [[inAt + 8, inAt + 62, 'Lie low']] : []); }; } },

  // cinematic: jump onto a Volvo's roof and ride it. The car is driven along the chase route by the shot (a parked car, moved by hand),
  // since the player can't be on foot at speed; the game's own standing-on-cars rules carry the hero
  { name: '14a_roof_surf', n: 120, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(52);
    const pts = X.route(18.1, 32.7, 0, 1800, 1); X.clearTraffic(pts);
    const o = X.along(pts, 24), car = X.makeCar('volvo', '#7a2530', o.x, o.z, o.h); let s = 24, v = 0, wob = 0, sway = 0;
    const p = G.player; p.x = car.x - Math.cos(car.h) * 1.22; p.z = car.z - Math.sin(car.h) * 1.22; p.h = car.h; G.view.camYaw = car.h; __step(12); X.hideToast();
    G.wanted.addStar(); G.wanted.addStar(); G.wanted.addStar(); __step(2); X.hideToast();   // the police spawn now, so frame 0 can place them
    X.pre.push(dt => { if (v > 0 || s > 4) { s += (v + wob) * dt; const q = X.along(pts, s); car.x = q.x + Math.cos(q.h) * sway; car.z = q.z + Math.sin(q.h) * sway; const dh = Math.atan2(Math.sin(q.h - car.h), Math.cos(q.h - car.h)); car.h += Math.max(-0.05, Math.min(0.05, dh)); car.v = v + wob; G.placeCar(car); } });   // turn at a limited rate: the road's corners would cut the camera
    // ahead of the car and to its side, looking back, so the police behind are in the frame with the car
    // the camera eases toward its spot each frame, so a turn or a speed change is followed a beat late, as a chase camera is
    let cp = null, cl = null;
    X.setCam(cam => { const h = car.h, fx = Math.sin(h), fz = -Math.cos(h), k = X.k, x = car.x + fx * (6 - 2 * k) - fz * 4, z = car.z + fz * (6 - 2 * k) + fx * 4;
      // in front of the car, looking back at it and the police behind
      const fxp = car.x + fx * (10 - 2 * k) - fz * 1.5, fzp = car.z + fz * (10 - 2 * k) + fx * 1.5;
      const tp = { x: fxp, y: G.hAt(fxp, fzp) + 2.2, z: fzp }, tl = { x: car.x - fx * 8, y: G.hAt(car.x, car.z) + 1.5, z: car.z - fz * 8 };
      if (!cp) { cp = tp; cl = tl; } else { const a = 0.12; for (const o of [cp, cl]) { const t = o === cp ? tp : tl; o.x += (t.x - o.x) * a; o.y += (t.y - o.y) * a; o.z += (t.z - o.z) * a; } }
      cam.position.set(cp.x, cp.y, cp.z); cam.lookAt(cl.x, cl.y, cl.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (i === 2) G.game.jumpQ = true;
      if (i > 14) v = Math.min(12, v + 0.5);
      if (i > 14) { wob = 1.2 * Math.sin(i / 7); sway = 0.5 * Math.sin(i / 11); }   // a driver's speed and lane drift, not a metronome
      if (i > 14) p.h = car.h;
      if (i === 0) { G.wanted.police.forEach((c, j) => { const q = X.along(pts, Math.max(0, s - 12 - j * 8)); c.x = q.x; c.z = q.z; c.h = q.h; c.v = 0; G.placeCar(c); }); }
      if (i === 42) { X.hideToast(); G.wanted.police.forEach(c => { c.v = 11; }); }
      X.caps(i, [[10, 58, '<small>Plan D</small>Take the roof'], [72, 114, '<small>Plan E</small>There is no plan E']]); }; } },

  // cinematic: the player's own car drifts through a left bend. The game's drift rule (src/game/cars.ts drive) does it: brake plus steering above 7.5 m/s
  // sets c.drift; the shot holds both for a moment through the bend, then lets the autopilot catch the slide. A straight class-2 road (no class-1 road bends gently)
  { name: '14e_drift', n: 90, setup: () => { const G = __G, X = __X, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)); X.start(); X.mode('cine'); X.fov(55);
    const pts = X.route(-218, -32, Math.PI - 0.15, 400, 2); X.clearTraffic(pts);
    const o = X.along(pts, 76), car = X.makeCar('volvo', '#7a2530', o.x, o.z, o.h); X.getIn(car, true); car.v = 13; car.vh = car.h; X.autopilot(pts, { max: 14 }); X.pts = pts;
    __step(12); X.hideToast(); let from = -1;
    X.pre.push(() => { if (from >= 0 && from < 20) { G.keys.brake = true; G.joy.x = -0.4; } });
    let sv = car.vh;   // beside the line of travel, looking at the car itself, so the nose swinging round shows
    X.setCam(cam => { sv += wrapA(car.vh - sv) * 0.12; const fx = Math.sin(sv), fz = -Math.cos(sv), x = car.x - fz * 7.5 + fx * 3, z = car.z + fx * 7.5 + fz * 3;
      cam.position.set(x, G.hAt(x, z) + 1.0, z); cam.lookAt(car.x, G.hAt(car.x, car.z) + 0.9, car.z); });
    window.__frame = (i, n) => { X.k = i / (n - 1); if (from < 0 && X.autoS() >= 100) { from = 0; X.mark('drift', i); } else if (from >= 0) from++; }; } },   // the mark is for the release trailer's cut, which reuses this shot

  // cinematic: the chase car goes straight through a silage-bale pyramid (the Rapier lab knocks the bales about once it has loaded)
  { name: '14b_bales', n: 90, setup: async () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(50);
    const cx = 502.8, cz = -775.2, nx = 0.72, nz = -0.70, D = 100, sx = cx - nx * D, sz = cz - nz * D, h0 = Math.atan2(nx, -nz);
    G.player.x = sx; G.player.z = sz; __step(30); for (let t = 0; t < 100 && !G.rapier; t++) await new Promise(r => setTimeout(r, 200));
    const pts = [[sx, sz], [cx + nx * 40, cz + nz * 40]], car = X.makeCar('volvo', '#7a2530', sx, sz, h0); X.getIn(car, true); X.autopilot(pts, { max: 21 }); X.pts = pts;
    const dist = () => Math.hypot(car.x - cx, car.z - cz);
    for (let t = 0; t < 400 && car.v < 9; t++) __step(1);   // up to speed first: police behind a standing car would bust it; capped, as the rig's other waits, so a blocked car can't hang the capture
    G.wanted.addStar(); G.wanted.addStar(); G.wanted.addStar(); __step(2); X.hideToast(); X.stagePolice(pts, [14, 22, 30]);
    for (let t = 0; t < 400 && dist() > 34; t++) __step(1);
    X.hideToast();
    const lx = cx - nz * 13 - nx * 6, lz = cz + nx * 13 - nz * 6;   // beside the pyramid, a little before it
    X.setCam(cam => { const k = X.k, tx = X.lerp(car.x, cx, X.ss(k * 1.4)), tz = X.lerp(car.z, cz, X.ss(k * 1.4)); cam.position.set(lx, G.hAt(lx, lz) + 1.3, lz); cam.lookAt(tx, G.hAt(tx, tz) + 1.4, tz); });
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[36, 84, '<small>Field note</small>Silage bales: not a barrier']]); }; } },

  // cinematic: onto Plåt-Pelle's lift (`go verkstan`), a special paint from his garage screen (the game's own, clicked through its buttons), and out again
  { name: '14c_lift', n: 150, setup: () => { const G = __G, X = __X; X.start(); X.mode('cine'); X.fov(52); G.wallet.kr = 2000;
    const car = X.makeCar('volvo', '#7a2530', 0, 0, 0); X.getIn(car, true); G.commands.run('go verkstan', 'script'); __step(4);
    const bay = { x: car.x, z: car.z }, fx = Math.sin(car.h), fz = -Math.cos(car.h);   // the lift's middle, and the way in from the door
    car.x = bay.x - fx * 4.5; car.z = bay.z - fz * 4.5; G.placeCar(car); X.autopilot([[bay.x - fx * 4.5, bay.z - fz * 4.5], [bay.x + fx * 4, bay.z + fz * 4]], { max: 3.5, look: 4 }); __step(2); X.hideToast();
    const click = sel => { const b = document.querySelector('#garage ' + sel); if (b) b.click(); };
    const doorCam = cam => { const k = X.k, x = bay.x - fx * 11 - fz * 3, z = bay.z - fz * 11 + fx * 3; cam.position.set(x, G.hAt(x, z) + 1.2, z); cam.lookAt(bay.x, G.hAt(bay.x, bay.z) + 0.9, bay.z); };
    X.setCam(doorCam);
    let stopAt = -1, open = -1;
    window.__frame = (i, n) => { X.k = i / (n - 1);
      if (stopAt < 0 && Math.hypot(car.x - bay.x, car.z - bay.z) < 1.3) { X.autopilot(null); G.keys.brake = true; stopAt = i; }   // brake to a stop on the ring
      if (stopAt >= 0 && i === stopAt + 8) { G.keys.brake = false; X.setCam(null); G.action(); open = i; }
      if (open >= 0 && i === open + 10) click('[data-act^="tab:"][data-id="paint"]');
      if (open >= 0 && i === open + 16) click('[data-act^="shelf:"][data-id="special"]');
      if (open >= 0 && i === open + 22) click('[data-act="pick:0"]');
      if (open >= 0 && i === open + 42) click('.g-pay');
      if (open >= 0 && i === open + 60) { click('[data-act="close"]'); car.h += Math.PI; car.vh = car.h; G.placeCar(car); X.setCam(doorCam); X.autopilot([[bay.x, bay.z], [bay.x - fx * 40, bay.z - fz * 40]], { max: 7, look: 5 }); }
      X.caps(i, [[44, 98, '<small>Plåt-Pelle’s lift</small>Fresh paint, no questions'], [108, 146, '<small>Same Volvo</small>New colour']]); }; } },

  // cinematic: the chase with the clock held in the dusk-to-dawn blend (`time night`, since `time dusk` is still golden daylight and lights no lamp), so the street lamps and the cars' headlights are lit
  { name: '14d_dusk', n: 90, setup: () => { const G = __G, X = __X; G.commands.run('time night', 'script'); G.commands.run('time hold', 'script');
    X.chase('volvo', '#7a2530', 230, [10, 17, 24], 33); X.mode('cine'); X.fov(56); X.setCam(X.rigFront(7, 2.2, 1.0, 6, 0.9));
    __step(330);   // the lamps strike a few seconds apart and take 8 s to warm up
    window.__frame = (i, n) => { X.k = i / (n - 1); X.caps(i, [[10, 80, '<small>Dusk in Vrigstad</small>The lamps come on']]); }; } },

  // stop the car and let the police box it in; the bust is the game's own
  { name: '15_gripen', n: 105, setup: new Function(`const G = __G, X = __X; X.chase(${HERO}, 180, [16, 24, 32]); X.autopilot(null); G.keys.brake = true;
    for (let j = 0; j < 400; j++) { __step(1); const c = G.game.pcar; if (Math.abs(c.v) < 0.5 && G.wanted.police.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 8.5)) break; }
    G.keys.brake = false; X.hideToast();
    window.__frame = (i, n) => {};`) },

  { name: '16_title', n: 150, setup: () => { const X = __X; X.mode('cine'); X.fov(50); X.fade(0.74); __step(200);
    window.__frame = (i, n) => { X.fade(i < 12 ? X.lerp(1, 0.74, i / 12) : i > n - 24 ? X.lerp(0.74, 1, (i - (n - 24)) / 20) : 0.74);
      X.card('<h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div><p>Play it free in your browser</p><div class="url">vrigstad-joyride.se/play/</div>', X.io(i, 10, n - 4, 10)); }; } }
];

// The cut, in the order the shots play (57 s). The rest of ALL (the cards, the drone, the side and HUD chases, the lie-low, the dusk) are spare:
// they stay in the file but are not rendered or joined, and so audio.js and encode.js never see them.
// TRIM: frames cut off a shot's head. A shot still renders from frame 0, since its state builds up; `len` is what the cut uses, and event frames in meta.json count from 0.
const CUT = ['01_open', '02_aerial', '13a_dance_bridge', '13b_kiss', '03_torget', '04_steal', '05_chase_front', '14a_roof_surf', '14c_lift', '14e_drift', '14b_bales',
  '12_epa', '13c_triss_win', '15_gripen', '16_title'];
const TRIM = { '14c_lift': 15 };   // the slow roll in to the lift
module.exports = CUT.map(name => { const s = ALL.find(o => o.name === name), head = TRIM[name] || 0; return { ...s, head, len: s.n - head }; });
module.exports.spare = ALL.filter(s => !CUT.includes(s.name));
module.exports.all = ALL;   // release-shots.js reuses some of the teaser's shots
module.exports.out = 'teaser';
module.exports.still = true;   // the wiki's player shows a still of the teaser
// the README gif: a few highlights, as seconds into each shot
module.exports.gif = [['02_aerial', 2.1, 3.9], ['13a_dance_bridge', 0.3, 2.1], ['13b_kiss', 0.3, 2], ['04_steal', 0.7, 2.7], ['14a_roof_surf', 1, 3], ['14c_lift', 1, 2.8],
  ['14b_bales', 1.2, 3], ['13c_triss_win', 1.8, 3.8], ['15_gripen', 1.1, 2.9]];
