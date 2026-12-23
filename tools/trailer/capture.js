// Renders shots to .work/frames/<shot>/0000.jpg and records per-frame game events in .work/meta.json.
// Usage: node capture.js [shot-name-prefix ...]   (no arguments renders the cut; a name can also pick a spare shot)
// CUT=release renders the release trailer's cut (release-shots.js) instead of the teaser's (cut.js).
const fs = require('fs');
const path = require('path');
const { open, modelsReady, buildCaptureCopy, WORK } = require('./rig');
const shots = require('./cut');

(async () => {
  const want = process.argv.slice(2), metaFile = path.join(WORK, 'meta.json');
  fs.mkdirSync(WORK, { recursive: true });
  const file = await buildCaptureCopy(); // once: every shot opens the same build
  const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : {};
  for (const s of want.length ? [...shots, ...shots.spare] : shots) {
    if (want.length && !want.some(w => s.name.startsWith(w))) continue;
    const dir = path.join(WORK, 'frames', s.name);
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const t0 = Date.now(), { browser, page } = await open({ file, query: s.query, startMs: s.startMs }), ev = {};
    await page.evaluate(s.setup);
    await modelsReady(page);
    for (let i = 0; i < s.n; i++) {
      const st = await page.evaluate((i, n, caps) => { window.__frame(i, n); if (caps) window.__X.caps(i, caps); window.__step(1);   // caps: a reused shot's own captions
        return { busted: !document.getElementById('title-card').hidden, stars: window.__G.wanted.stars, toast: document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent, marks: window.__X.marks }; }, i, s.n, s.caps || null);
      if (st.busted && ev.busted == null) ev.busted = i;
      if (st.stars > 0) ev.wanted = i; else if (ev.wanted != null && ev.cleared == null && !st.busted) ev.cleared = i;
      for (const [k, f] of Object.entries(st.marks)) if (ev[k] == null) ev[k] = f;   // X.mark: a jump, a tree going down
      if (st.toast && st.toast !== ev.lastToast) { (ev.toasts = ev.toasts || []).push([i, st.toast]); } ev.lastToast = st.toast;
      await page.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 93, optimizeForSpeed: true });
    }
    await browser.close();
    delete ev.lastToast; meta[s.name] = ev;
    console.log(s.name, s.n, 'frames', ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(ev));
  }
  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
