// Capture rig: drives a build of the game, opened with ?capture, in headless Chrome on a virtual clock,
// so every frame is rendered deterministically at 30 fps regardless of how fast the machine is.
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..', '..');
const WORK = path.join(__dirname, '.work');
// every shot starts at 10:00 on 15 July in Vrigstad (08:00 UTC), as the smoke tests do (tests/e2e/render-helpers.js): a summer morning
const START_MS = Date.UTC(2026, 6, 15, 8);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Builds the site from this checkout (the game is its route at play/, #1268) and serves it on this computer, as a
// SvelteKit page needs a server, not file://. Returns the game's address. Opened with ?capture, it puts its internals on
// window.__G and calls window.__cam before each frame (src/game/capture-hook.ts).
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg' };
async function buildCaptureCopy() {
  const dist = path.join(WORK, 'site'); // its own copy, so a capture never overwrites the dist/ someone is testing
  require('child_process').execFileSync('pnpm', ['--filter', './site', 'build'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, SITE_OUT: dist } });
  const server = require('http').createServer((req, res) => {
    let file;
    try { file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { res.writeHead(400).end(); return; }
    if (file !== dist && !file.startsWith(dist + path.sep)) { res.writeHead(403).end(); return; } // the separator keeps out a sibling such as dist-old/
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  server.unref(); // it serves until the capture's process ends
  return `http://127.0.0.1:${server.address().port}/play/`;
}

/** Opens a hooked game page: `file` if given (a past release's page on disk, or the address buildCaptureCopy gave), else a fresh build of this checkout. `query` adds URL parameters, such as '&seed=7'; `startMs`
 * the date and time it starts at (ms since 1970, UTC), a summer morning unless given. */
async function open({ width = 1280, height = 720, scale = 1.5, file = null, query = '', startMs = START_MS } = {}) {
  file = file || await buildCaptureCopy();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=${width},${height}`] });
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: scale });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.evaluateOnNewDocument(startMs => {
    // virtual clock: the game only advances when __step is called
    let vt = 1000, cbs = [];
    window.requestAnimationFrame = cb => { cbs.push(cb); return cbs.length; };
    performance.now = () => vt;
    // the date too, on the same clock: the game keeps Swedish time (#1677), so without this a shot is lit by the hour it is rendered at
    const RealDate = Date;
    class RigDate extends RealDate { constructor(...args) { if (args.length) super(...args); else super(startMs + vt - 1000); } static now() { return startMs + vt - 1000; } }
    globalThis.Date = RigDate;
    window.__pre = null;
    // __speed: game time per rendered frame, as a share of the frame's 1/30 s, so a shot can go to slow motion (0.25) or hold
    // still (0) for a moment and back; the game draws between its fixed steps, so a share of a step still moves smoothly
    window.__speed = 1;
    window.__step = (n = 1) => { for (let i = 0; i < n; i++) { const s = window.__speed; vt += 1000 / 30 * s; if (window.__pre) window.__pre(s / 30); const l = cbs; cbs = []; for (const c of l) c(vt); } };
  }, startMs);
  // an error while the game boots (a renamed internal, say) fails now instead of after the timeout;
  // listen before goto, since most boot errors are thrown while the page loads
  let onError;
  const failed = new Promise((_, reject) => { onError = reject; page.on('pageerror', onError); });
  failed.catch(() => {});
  try { await page.goto((/^https?:/.test(file) ? file : 'file://' + file) + '?capture' + query);
    await Promise.race([page.waitForFunction('window.__G && window.__G.player && document.fonts.status === "loaded"', { timeout: 60000, polling: 100 }), failed]); }
  catch (e) { await browser.close(); throw e; }
  finally { page.off('pageerror', onError); }
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'inpage.js'), 'utf8'));
  await page.evaluate(() => document.fonts.ready);
  return { browser, page };
}

// Detailed car models load in the background (src/game/render/vehicle-visuals.ts) while the virtual clock stands still, so a shot
// waits until no car is still loading one, then renders a frame to show them; otherwise it can catch the box cars they replace.
// A car made in a shot's setup stays idle until VehicleVisuals' next refresh (every 0.35 s), so step past one first.
const REFRESH_STEPS = 11;
async function modelsReady(page, timeout = 30000) {
  await page.evaluate(n => __step(n), REFRESH_STEPS);
  await page.waitForFunction(() => { const V = __G.vehicleVisuals; if (!V || !V.state) return true;
    return __G.cars.every(c => { const s = V.state(c); return !s || s.status !== 'loading'; }); }, { timeout, polling: 100 });
  await page.evaluate(() => __step(1));
}

module.exports = { open, modelsReady, buildCaptureCopy, WORK, ROOT };
