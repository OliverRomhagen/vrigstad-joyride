// Renders media/share-card.jpg (1200x630, the size link previews use): the poster's staged chase (poster.js), framed wide,
// with the title on its left and the map data's credit under it, as on the poster. The front page and the wiki give it as
// the picture a shared link shows (site/src/routes/+layout.svelte).
const path = require('path');
const fs = require('fs');
const { open, modelsReady, ROOT } = require('./rig');

(async () => {
  const { browser, page } = await open({ width: 600, height: 315, scale: 2 });
  await page.evaluate(() => { const X = __X;
    X.chase('volvo', '#7a2530', 236, [8, 13.5, 19], 33); X.mode('cine'); X.bars(false); X.fov(50);
    X.setCam(X.rigFront(8, 5.5, 1.3, 9, 0, 0.4)); __step(6);
    const css = document.createElement('style');
    css.textContent = `
    #gl { filter: saturate(1.18) contrast(1.06); }
    #po { position: absolute; inset: 0; z-index: 60; color: #f4f1e6; font-family: "Saira Variable", "Arial Narrow", sans-serif; text-transform: uppercase; }
    #po .shade { position: absolute; inset: 0 auto 0 0; width: 62%; background: linear-gradient(to right, rgba(11,15,14,.92) 0%, rgba(11,15,14,.8) 55%, rgba(11,15,14,0) 100%); }
    #po .txt { position: absolute; left: 30px; top: 50%; transform: translateY(-50%); }
    #po small { display: block; font: 500 10px "Barlow", sans-serif; letter-spacing: .3em; color: #f2c230; }
    #po h1 { margin: 8px 0 0; font-weight: 700; font-size: 78px; font-stretch: 75%; line-height: .84; letter-spacing: -.03em; }
    #po h1 span { display: block; color: #f2c230; }
    #po .rule { width: 60px; height: 4px; background: #f2c230; margin: 14px 0 0; }
    #po .tag { margin-top: 12px; font-weight: 600; font-size: 17px; letter-spacing: .06em; }
    #po .play { margin-top: 6px; font: 500 10px "Barlow", sans-serif; letter-spacing: .2em; color: rgba(244,241,230,.82); }
    #po .fine { margin-top: 12px; font: 400 8px "Barlow", sans-serif; letter-spacing: .08em; text-transform: none; color: rgba(244,241,230,.55); }`;
    document.head.appendChild(css);
    const po = document.createElement('div'); po.id = 'po';
    po.innerHTML = `<div class="shade"></div><div class="txt"><small>Småland, Sweden · 57.3555° N</small>
      <h1>Vrigstad <span>Joyride</span></h1><div class="rule"></div>
      <div class="tag">Nothing ever happens here</div><div class="play">Free in your browser</div>
      <div class="fine">Map data © OpenStreetMap contributors. Elevation: Mapzen terrain tiles.</div></div>`;
    document.getElementById('stage').appendChild(po);
    __step(1); });
  await modelsReady(page);
  const out = path.join(ROOT, 'media', 'share-card.jpg');
  await page.screenshot({ path: out, type: 'jpeg', quality: 86 });
  await browser.close();
  console.log(out, (fs.statSync(out).size / 1e3).toFixed(0) + ' KB');
})().catch(e => { console.error(e); process.exit(1); });
