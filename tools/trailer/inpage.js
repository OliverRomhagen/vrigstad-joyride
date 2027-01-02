// Runs inside the game page: helpers for scripted shots (overlays, autopilot, staging, camera rigs).
(() => {
  const G = window.__G;
  // headless Chrome grants and then drops the mouse lock; the game answers a dropped lock by pausing, which would freeze the shot
  Element.prototype.requestPointerLock = () => {};
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // k: a shot's progress, 0 to 1; its camera already runs while the setup steps frames, before __frame sets it
  const X = window.__X = { k: 0 };

  // ----- overlay layer: letterbox bars, fades, captions, title cards -----
  const css = document.createElement('style');
  css.textContent = `
  #tx { position: absolute; inset: 0; pointer-events: none; z-index: 50; font-family: "Saira Variable", "Arial Narrow", sans-serif; color: #f4f1e6; }
  #tx .bar { position: absolute; left: 0; right: 0; height: 9.5%; background: #000; }
  #tx .bar.t { top: 0; } #tx .bar.b { bottom: 0; }
  #tx .fade { position: absolute; inset: 0; background: #0b0f0e; opacity: 0; }
  #tx .cap { position: absolute; left: 0; right: 0; bottom: 19%; text-align: center; font-weight: 700; font-size: 46px; letter-spacing: .06em; text-transform: uppercase;
    text-shadow: 0 2px 0 rgba(0,0,0,.55), 0 0 24px rgba(0,0,0,.6); opacity: 0; }
  #tx .cap small { display: block; font: 500 19px "Barlow", sans-serif; letter-spacing: .22em; color: #f2c230; margin-bottom: 6px; }
  #tx .say { position: absolute; left: 12%; right: 12%; bottom: 15%; text-align: center; opacity: 0; text-shadow: 0 2px 0 rgba(0,0,0,.6), 0 0 18px rgba(0,0,0,.7); }
  #tx .say b { display: block; font: 500 16px "Barlow", sans-serif; letter-spacing: .26em; text-transform: uppercase; color: #f2c230; margin-bottom: 8px; }
  #tx .say q { display: block; quotes: none; font: 600 38px "Barlow", sans-serif; line-height: 1.18; }
  #tx .say i { display: block; margin-top: 8px; font: 400 21px "Barlow", sans-serif; font-style: italic; color: rgba(244,241,230,.72); }
  #tx .tag { position: absolute; left: 4%; top: calc(9.5% + 22px); font: 600 18px "Barlow", sans-serif; letter-spacing: .24em; text-transform: uppercase; opacity: 0;
    text-shadow: 0 1px 0 rgba(0,0,0,.6), 0 0 14px rgba(0,0,0,.6); border-left: 4px solid #f2c230; padding: 2px 0 2px 14px; }
  #tx .tag small { display: block; font: 500 13px "Barlow", sans-serif; letter-spacing: .3em; color: #f2c230; margin-bottom: 3px; }
  #tx .card { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; opacity: 0; }
  #tx .card h1 { margin: 0; font-weight: 700; font-size: 150px; line-height: .86; letter-spacing: .01em; text-transform: uppercase; }
  #tx .card h1 span { color: #f2c230; display: block; }
  #tx .card h2 { margin: 0; font-weight: 700; font-size: 96px; letter-spacing: .05em; text-transform: uppercase; }
  #tx .card h3 { margin: 14px 0 0; font-weight: 600; font-size: 54px; letter-spacing: .08em; }
  #tx .card p { margin: 18px 0 0; font: 500 22px "Barlow", sans-serif; letter-spacing: .24em; text-transform: uppercase; color: #f2c230; }
  #tx .card .rule { width: 120px; height: 5px; background: #f2c230; margin: 26px auto 0; }
  #tx .card .url { margin-top: 22px; font: 500 20px "Barlow", sans-serif; letter-spacing: .06em; color: rgba(244,241,230,.75); }
  body.cine #ui, body.cine #prompt, body.cine #toast, body.cine #hide, body.cine #intro { display: none !important; }
  /* the pause menu (and the settings panel in it) never belongs in a capture, cine or not */
  #pause { display: none !important; }
  /* keep the game's HUD inside the letterbox */
  #ui { padding-block: calc(9.5vh + 12px) !important; }
  #prompt { bottom: calc(9.5vh + 14px) !important; }
  #toast { top: 25% !important; }
  #hide { top: 14% !important; }
  #title-card { z-index: 40; }
  #toast, #stars b { transition: none !important; animation: none !important; }
  `;
  document.head.appendChild(css);
  const tx = document.createElement('div'); tx.id = 'tx';
  tx.innerHTML = '<div class="fade"></div><div class="cap"></div><div class="say"></div><div class="tag"></div><div class="card"></div><div class="bar t"></div><div class="bar b"></div>';
  document.getElementById('stage').appendChild(tx);
  const q = s => tx.querySelector(s);
  X.fade = v => { q('.fade').style.opacity = v; };
  X.cap = (html, op) => { const c = q('.cap'); if (html != null) c.innerHTML = html; c.style.opacity = op == null ? 1 : op; };
  X.capLeft = () => { const c = q('.cap'); c.style.left = '7%'; c.style.right = 'auto'; c.style.textAlign = 'left'; c.style.bottom = '24%'; };
  X.card = (html, op) => { const c = q('.card'); if (html != null) c.innerHTML = html; c.style.opacity = op == null ? 1 : op; };
  // a spoken line as a subtitle: who says it, the line in the game's own Swedish, and its English below
  X.say = (who, sv, en, op) => { const c = q('.say'); c.innerHTML = '<b>' + who + '</b><q>”' + sv + '”</q><i>' + en + '</i>'; c.style.opacity = op == null ? 1 : op; };
  X.sayOff = () => { q('.say').style.opacity = 0; };
  // a small label in the top left, under the letterbox bar: what the shot shows, `kicker` above it ('New', 'In the lab')
  X.tag = (kicker, html, op) => { const c = q('.tag'); c.innerHTML = '<small>' + kicker + '</small>' + html; c.style.opacity = op == null ? 1 : op; };
  // a key pressed or let go as a player's is: a keydown or keyup on the page, which the game's input reads
  X.key = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  // sends anyone in the crowd within r m of o far off, every step, so passers-by keep out of a close shot
  X.keepClear = (o, r, but = null) => X.pre.push(() => { for (const n of G.crowd.npcs) if (n !== but && !n.fighter && Math.hypot(n.x - o.x, n.z - o.z) < r) { n.x = 600; n.z = 600; } });
  // game time per frame as a share of real time: 1 plays, 0.25 is slow motion, 0 holds the picture still
  X.slow = v => { window.__speed = v; };
  X.mode = m => { document.body.classList.toggle('cine', m === 'cine'); };
  X.bars = on => { for (const b of tx.querySelectorAll('.bar')) b.style.display = on ? '' : 'none'; };
  X.ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  X.lerp = (a, b, t) => a + (b - a) * t;
  X.io = (i, a, b, f = 6) => clamp(Math.min((i - a) / f, (b - i) / f), 0, 1);
  X.caps = (i, list) => { let on = false; for (const [a, b, html] of list) if (i >= a && i <= b) { X.cap(html, X.io(i, a, b, 5)); on = true; } if (!on) X.cap(null, 0); };

  X.start = () => { document.getElementById('go').click(); document.getElementById('toast').hidden = true; };
  X.hideToast = () => { document.getElementById('toast').hidden = true; };
  // at the kiosk: E buys a trisslott; since the kiosk got a menu, E opens it and Trisslott is picked from it.
  // The shot buys more tickets than the starting money pays for, so each one is paid for first.
  X.buyTriss = () => { if (G.wallet.kr < G.TRISS_KR) G.wallet.kr += G.TRISS_KR; G.action(); const b = document.querySelector('#kmenu [data-k="triss"]'); if (b) b.click(); };

  // ----- route along the street network, always taking the straightest continuation -----
  X.route = (x, z, heading, length, maxClass = 2) => {
    const R = G.R; let best = null, bd = 1e9;
    for (const ri of G.driveable) { if (R[ri].c > maxClass) continue; R[ri].p.forEach((p, vi) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = { ri, vi }; } }); }
    let { ri, vi } = best; const pts = [R[ri].p[vi]]; let h = heading, total = 0; const seen = new Set();
    for (let guard = 0; guard < 4000 && total < length; guard++) {
      const here = R[ri].p[vi], l = G.nodes.get(G.nodeKey(here)) || []; let opt = null, od = 1e9;
      for (let i = 0; i < l.length; i += 2) { const r2 = l[i], v2 = l[i + 1], len = R[r2].p.length;
        if (R[r2].c > maxClass) continue;
        for (const dir of [1, -1]) { const nv = v2 + dir; if (nv < 0 || nv >= len) continue; const np = R[r2].p[nv];
          const key = r2 + ':' + Math.min(v2, nv); if (seen.has(key)) continue;
          const d = Math.abs(wrap(Math.atan2(np[0] - here[0], -(np[1] - here[1])) - h)) + R[r2].c * 0.25;
          if (d < od) { od = d; opt = { ri: r2, vi: nv, key, np }; } } }
      if (!opt || od > 2.4) break;
      seen.add(opt.key); h = Math.atan2(opt.np[0] - here[0], -(opt.np[1] - here[1])); total += Math.hypot(opt.np[0] - here[0], opt.np[1] - here[1]);
      ri = opt.ri; vi = opt.vi; pts.push(opt.np);
    }
    return pts;
  };
  // a flat [x, z, …] list (the world data's lines) as the [[x, z], …] points the autopilot and along() take
  X.pairs = flat => { const out = []; for (let i = 0; i + 1 < flat.length; i += 2) out.push([flat[i], flat[i + 1]]); return out; };
  // the rest of a polyline from distance s on, so the autopilot can start part way along it
  X.from = (pts, s) => { const o = X.along(pts, s), out = [[o.x, o.z]]; let acc = 0;
    for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc > s) out.push(pts[i]); }
    return out; };
  // ----- open ground: the buildings' outlines (D.b, flat [x, z, …], closed), so a camera or a path keeps out of walls -----
  const boxOf = b => { if (!b.box) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } b.box = [x0, z0, x1, z1]; } return b.box; };
  const inPoly = (p, x, z) => { let inside = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside; } return inside; };
  const cross = (ax, az, bx, bz, cx, cz, dx, dz) => { const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (!d) return false;
    const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; return t > 0 && t < 1 && u > 0 && u < 1; };
  /** whether (x, z) is inside a building, or within `pad` m of one's box */
  X.inBuilding = (x, z, pad = 0) => G.D.b.some(b => { const [x0, z0, x1, z1] = boxOf(b); return x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad && (pad > 0 || inPoly(b.p, x, z)); });
  /** whether the straight line from a to b crosses no building's wall, but the one b stands on or in (a roof you're on) */
  X.clearLine = (ax, az, bx, bz) => G.D.b.every(b => { const [x0, z0, x1, z1] = boxOf(b);
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1 || inPoly(b.p, bx, bz)) return true;
    for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) if (cross(ax, az, bx, bz, b.p[j], b.p[j + 1], b.p[i], b.p[i + 1])) return false; return true; });
  /** a spot r0 to r1 m from (x, z), clear of buildings by `pad` m, with a clear line to (x, z); tried from angle a0 (rad, 0 north) outwards both ways. Null if none */
  X.openSpot = (x, z, r0, r1, a0 = 0, pad = 2) => { for (let k = 0; k <= 36; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 18);
    for (let r = r0; r <= r1; r += 2) { const cx = x + Math.sin(a) * r, cz = z - Math.cos(a) * r; if (!X.inBuilding(cx, cz, pad) && X.clearLine(cx, cz, x, z)) return { x: cx, z: cz, a }; } } return null; };
  // the frame a moment happens in a shot (a jump, a tree going down), the first time only: capture.js keeps it in meta.json for the score
  X.marks = {};
  X.mark = (key, i) => { if (X.marks[key] == null) X.marks[key] = i; };
  // point at distance s along a polyline
  X.along = (pts, s) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === pts.length - 1) { const t = clamp(s / (L || 1), 0, 1); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[0] - a[0], -(b[1] - a[1])) }; } s -= L; } };

  // ----- autopilot: steers the player's car along a route through the game's normal input path -----
  let auto = null;
  X.autopilot = (pts, opts = {}) => { auto = pts ? Object.assign({ pts, s: 0, throttle: 1, look: 13 }, opts) : null; if (!pts) { G.joy.x = G.joy.y = 0; G.keys.brake = false; } };
  X.autoS = () => auto ? auto.s : 0;
  function nearestS(pts, x, z, from) { let acc = 0, best = from, bd = 1e9;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
      if (acc + L >= from - 5 && acc <= from + 60) { const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (L * L), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < bd) { bd = d; best = acc + L * t; } }
      acc += L; }
    return best; }
  X.pre = [];
  window.__pre = dt => {
    if (auto && G.game.inCar) { const c = G.game.pcar; auto.s = nearestS(auto.pts, c.x, c.z, auto.s);
      const look = auto.look + Math.abs(c.v) * 0.35, t = X.along(auto.pts, auto.s + look), far = X.along(auto.pts, auto.s + look * 2.6);
      const diff = wrap(Math.atan2(t.x - c.x, -(t.z - c.z)) - c.h), bend = Math.abs(wrap(far.h - c.h));
      G.joy.x = clamp(diff * 2.4, -1, 1);
      const want = Math.min(auto.max || 1e9, c.T.max * clamp(1.05 - bend * 0.75, 0.42, 1));
      G.joy.y = c.v > want ? 0 : auto.throttle; G.keys.brake = c.v > want + 4; }
    for (const f of X.pre) f(dt);
  };

  // ----- staging -----
  // a car of a given type and paint colour (the game picks colours at random, so keep trying)
  // hex must be one of the type's colours (T.cols in src/game/sim/vehicle-spec.ts). Every version caches car geometry per type and colour (carGeo),
  // so the car's own box mesh tells its colour: the car's mesh, or the fallback inside its group once cars got models.
  // A Volvo's model is picked at random (one in five is an Impala), so the hero asks for the 240 the captions name.
  X.makeCar = (type, hex, x, z, h) => { const want = G.carGeo(type, hex), model = type === 'volvo' ? 'volvo240' : undefined;
    const box = c => c.body || (c.mesh.geometry ? c.mesh : c.mesh.children.find(o => o.geometry));
    for (let t = 0; t < 80; t++) { const c = G.addCar(type, x, z, h, 'parked', model); if (box(c).geometry === want) return c; G.removeCar(c); }
    return G.addCar(type, x, z, h, 'parked', model); };
  // a car's model is attached in its colour, so swap the car for a new one in the same place, keeping its place in traffic
  X.recolor = (c, type, hex) => { const n = X.makeCar(type, hex, c.x, c.z, c.h);
    for (const k of ['mode', 'ri', 'a', 'dir', 't', 'v', 'first']) if (k in c) n[k] = c[k];
    G.removeCar(c); return n; };
  // a key pressed as a player's is: a keydown and keyup on the page, which the game's input and the open panel read
  X.press = code => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true })); };
  // Plåt-Pelle's garage, open on the lift: steps through its tabs and every shelf on them that fits the car, picking an option on each
  // (one named in `prefer`, else the shelf's last), then pays. It reads the shelves off the garage's own buttons, so a part shelf
  // added later is fitted too, with no change here. A generator: each step clicks once, and the screen draws itself again on the
  // next frame, so step frames between calls to next(). The paint shelves are skipped, so the car keeps the paint it was made in
  X.dress = function* (prefer = [], tabs = ['paint', 'body', 'special'], skip = ['fix', 'paint', 'special', 'decal']) {
    const root = document.getElementById('garage'), click = sel => { const b = root.querySelector(sel); if (b && !b.disabled) b.click(); return !!b; };
    for (const tab of tabs) {
      if (!click(`[data-act^="tab:"][data-id="${tab}"]`)) continue;
      yield 'tab';
      const shelves = [...root.querySelectorAll('[data-act^="shelf:"]')].map(b => b.dataset.id).filter(s => !skip.includes(s));
      for (const shelf of shelves) {
        click(`[data-act^="shelf:"][data-id="${shelf}"]`); yield 'shelf';
        const picks = [...root.querySelectorAll('[data-act^="pick:"]:not(:disabled)')];
        const pick = picks.find(b => prefer.includes(b.querySelector('.g-ttl')?.textContent)) || picks[picks.length - 1];
        if (pick && pick.getAttribute('aria-pressed') !== 'true') { pick.click(); yield 'pick'; } } }
    click('[data-act="pay"]'); yield 'pay';
  };
  // the garage's own colour (#1798), open on the lift: picks Egen färg, last on the special paint shelf, which opens the colour
  // wheel; types `hex` into its field, then turns the hue `steps` times by 10°, as Shift and → on the wheel do. The wheel is
  // driven by its keys, since a pointer made up by a script can't take the capture its drag needs. A generator, as X.dress is:
  // step frames between calls to next(), so the screen draws each step
  X.mix = function* (hex, steps) {
    const root = document.getElementById('garage'), click = sel => { const b = root.querySelector(sel); if (b && !b.disabled) b.click(); return !!b; };
    click('[data-act^="tab:"][data-id="paint"]'); yield 'tab';
    click('[data-act^="shelf:"][data-id="special"]'); yield 'shelf';
    const own = [...root.querySelectorAll('[data-act^="pick:"]')].find(b => b.querySelector('.g-ttl')?.textContent === 'Egen färg');
    if (!own) throw new Error('X.mix: no Egen färg on the special paint shelf');
    own.click(); yield 'pick';
    const field = root.querySelector('.cp-hex'), wheel = root.querySelector('.cp-wheel');
    if (!field || !wheel) throw new Error('X.mix: Egen färg opened no colour wheel');
    wheel.scrollIntoView({ block: 'center' });   // the garage scrolls it only to the plate's edge, where the frame cuts it in half
    field.value = hex; field.dispatchEvent(new Event('input', { bubbles: true })); yield 'hex';
    for (let i = 0; i < steps; i++) { wheel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', shiftKey: true, bubbles: true })); yield 'hue'; }
  };
  X.getIn = (car, silent) => { G.player.x = car.x - Math.cos(car.h) * 2.2; G.player.z = car.z - Math.sin(car.h) * 2.2; if (silent) car.keeper = 'player'; G.action(); };
  X.clearTraffic = pts => { for (const c of G.cars.slice()) { if (c.mode !== 'ai' && c.mode !== 'parked') continue;
    let near = false; for (let i = 1; i < pts.length && !near; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? clamp(((c.x - a[0]) * dx + (c.z - a[1]) * dz) / L, 0, 1) : 0; if (Math.hypot(c.x - a[0] - dx * t, c.z - a[1] - dz * t) < (c.mode === 'ai' ? 30 : 4.5)) near = true; }
    if (near) G.removeCar(c); } };
  X.stagePolice = (pts, dists) => { const c = G.game.pcar; G.wanted.police.forEach((p, i) => { const o = X.along(pts, Math.max(0, X.autoS() - dists[i])), side = (i % 2 ? -1 : 1) * 1.5;
    p.x = o.x + Math.cos(o.h) * side; p.z = o.z + Math.sin(o.h) * side; p.h = o.h; p.v = Math.min(c.v, p.T.max); G.placeCar(p); }); };
  // full chase: hero car on a main-road route out of Torget with three police cars on its tail
  X.chase = (type, hex, warm, dists, vmax = 0) => {
    X.start(); const pts = X.route(18.1, 32.7, 0, 1800, 1), h0 = Math.atan2(pts[1][0] - pts[0][0], -(pts[1][1] - pts[0][1]));
    X.clearTraffic(pts);
    const car = X.makeCar(type, hex, pts[0][0], pts[0][1], h0); X.getIn(car, true); X.autopilot(pts, vmax ? { max: vmax } : {}); X.pts = pts;
    // oncoming traffic would end the take in a pile-up, so clear what is directly ahead
    X.pre.push(() => { for (const c of G.cars.slice()) if (c.mode === 'ai') { const d = Math.hypot(c.x - car.x, c.z - car.z); if (d < 70 && (d < 12 || Math.abs(wrap(Math.atan2(c.x - car.x, -(c.z - car.z)) - car.h)) < 0.5)) G.removeCar(c); } });
    __step(warm); G.wanted.addStar(); G.wanted.addStar(); G.wanted.addStar(); __step(2); X.hideToast(); X.stagePolice(pts, dists); __step(10); X.hideToast();
    return car; };

  // ----- cameras -----
  X.setCam = fn => { window.__cam = fn ? (cam, T) => { fn(cam, T); const s = X.sunAt || T; G.sun.target.position.set(s.x, G.hAt(s.x, s.z), s.z); G.sun.position.copy(G.sun.target.position).addScaledVector(G.SUN_DIR, 400); } : null; };
  X.fov = f => { G.camera.fov = f; G.camera.updateProjectionMatrix(); };
  // the game's camera puts its own angle back every frame (the view that widens with speed), so X.fov only holds until the next
  // frame: a shot that needs its lens sets it with X.lens from its X.setCam, which runs after the game's camera
  X.lens = (cam, f) => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
  X.wideShadows = () => { const s = G.sun.shadow; Object.assign(s.camera, { left: -900, right: 900, top: 900, bottom: -900, near: 10, far: 1800 }); s.camera.updateProjectionMatrix(); s.bias = -0.003; };
  let sh = null; const head = T => { sh = sh == null ? T.h : sh + wrap(T.h - sh) * 0.12; return sh; };
  // low, ahead of the hero, looking back at the pursuit
  X.rigFront = (ahead = 9, side = 2.5, up = 1.1, back = 6, drift = 0, lift = 1.1) => (cam, T) => { const h = head(T), fx = Math.sin(h), fz = -Math.cos(h), s = side + drift * (X.k || 0);
    const x = T.x + fx * ahead - fz * s, z = T.z + fz * ahead + fx * s; cam.position.set(x, G.hAt(x, z) + up, z); cam.lookAt(T.x - fx * back, G.hAt(T.x, T.z) + lift, T.z - fz * back); };
  // high and ahead, looking back down the road
  X.rigDrone = (ahead = 20, up = 15, side = 7, back = 9) => (cam, T) => { const h = head(T), fx = Math.sin(h), fz = -Math.cos(h), k = X.k || 0;
    const x = T.x + fx * (ahead - 5 * k) - fz * side, z = T.z + fz * (ahead - 5 * k) + fx * side; cam.position.set(x, G.hAt(T.x, T.z) + up - 4 * k, z); cam.lookAt(T.x - fx * back, G.hAt(T.x, T.z) + 1, T.z - fz * back); };
  // wheel height, alongside
  X.rigSide = (side = 7, fwd = 2, up = 0.9) => (cam, T) => { const h = head(T), fx = Math.sin(h), fz = -Math.cos(h), k = X.k || 0;
    const x = T.x - fz * side + fx * (fwd + 5 * k), z = T.z + fx * side + fz * (fwd + 5 * k); cam.position.set(x, G.hAt(x, z) + up, z); cam.lookAt(T.x - fx * 7, G.hAt(T.x, T.z) + 1.0, T.z - fz * 7); };
})();
