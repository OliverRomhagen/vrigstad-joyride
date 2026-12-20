// Joins the rendered shots and the soundtrack into media/teaser.mp4 (H.264 + AAC, 1920x1080, 30 fps), and the README's
// media/teaser.gif. Neither is committed (.gitignore): they go up to the media bucket with the commands printed at the end
// (server/media/wrangler.jsonc).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ffmpeg = require('ffmpeg-static');
const shots = require('./shots');
const WORK = path.join(__dirname, '.work'), OUT = process.env.TRAILER_OUT || path.join(__dirname, '..', '..', 'media');   // TRAILER_OUT: write somewhere else, to leave media/ alone

const all = path.join(WORK, 'all');
fs.rmSync(all, { recursive: true, force: true }); fs.mkdirSync(all, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
let k = 0;
for (const s of shots) for (let i = s.head; i < s.n; i++) {
  const src = path.join(WORK, 'frames', s.name, String(i).padStart(4, '0') + '.jpg');
  if (!fs.existsSync(src)) throw new Error('missing frame ' + src + ' (run capture.js first)');
  fs.copyFileSync(src, path.join(all, String(k++).padStart(5, '0') + '.jpg'));
}
const out = path.join(OUT, 'teaser.mp4');
execFileSync(ffmpeg, ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(all, '%05d.jpg'), '-i', path.join(WORK, 'audio.wav'),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
fs.rmSync(all, { recursive: true, force: true });
// short silent preview for the README (GitHub does not play repo videos inline): a few highlights, 640 px wide
const gif = path.join(OUT, 'teaser.gif'), start = {}; { let f = 0; for (const s of shots) { start[s.name] = f / 30; f += s.len; } }
const cuts = [['02_aerial', 2.1, 3.9], ['13a_dance_bridge', 0.3, 2.1], ['13b_kiss', 0.3, 2], ['04_steal', 0.7, 2.7], ['14a_roof_surf', 1, 3], ['14c_lift', 1, 2.8], ['14b_bales', 1.2, 3], ['13c_triss_win', 1.8, 3.8], ['15_gripen', 1.1, 2.9]]
  .map(([name, a, b]) => [start[name] + a, start[name] + b]);   // seconds into each shot, so the cuts follow the shot order
execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', out, '-filter_complex',
  `select='${cuts.map(([a, b]) => `between(t,${a},${b})`).join('+')}',setpts=N/30/TB,fps=12,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`,
  '-an', gif], { stdio: 'inherit' });
console.log(gif, (fs.statSync(gif).size / 1e6).toFixed(1) + ' MB');
console.log(out, k, 'frames', (k / 30).toFixed(1) + 's', (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
// the still the wiki's player shows until someone plays the teaser, which is fetched only then: committed, it's small
execFileSync(ffmpeg, ['-v', 'error', '-y', '-ss', '0.5', '-i', out, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4',
  path.join(OUT, 'teaser-still.jpg')], { stdio: 'inherit' });
console.log('Upload them, from the repo root:');
console.log('  pnpm dlx wrangler@4.171.1 r2 object put vrigstad-joyride-media/teaser.mp4 --file media/teaser.mp4 --content-type video/mp4 --remote');
console.log('  pnpm dlx wrangler@4.171.1 r2 object put vrigstad-joyride-media/teaser.gif --file media/teaser.gif --content-type image/gif --remote');
