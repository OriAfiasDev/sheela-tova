// Deterministic frame renderer: serves motion/, opens a page in Chrome, calls window.__render(t) per frame.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn, execSync } from 'node:child_process';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const job = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const outDir = process.argv[3]; fs.mkdirSync(outDir, { recursive: true });
const MIME = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.ttf':'font/ttf', '.json':'application/json', '.png':'image/png', '.mp3':'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(8123);
const exe = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(f => fs.existsSync(f));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--force-color-profile=srgb'] });
const W = job.width || 1920, H = job.height || 1080, FPS = job.fps || 30;
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('console', m => console.log('[page]', m.text())); page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:8123/pages/${job.page}.html?w=${W}&h=${H}${job.query ? '&' + job.query : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page);
const t0 = Date.now();
if (job.frames) {
  for (const t of job.frames) {
    await page.evaluate(t => window.__render(t), t);
    await page.screenshot({ path: path.join(outDir, `f_${String(t).replace('.', '_')}.png`) });
  }
} else {
  const dur = job.duration || await page.evaluate(() => window.__duration);
  let tR = 0, tS = 0; const start = job.start || 0; const n = job.count || Math.round(dur * FPS);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-',
    '-vf', job.finish || 'null', '-c:v', 'libx264', '-preset', 'medium', '-crf', String(job.crf || 17), '-pix_fmt', 'yuv420p', path.join(outDir, job.out || 'video.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    const a0 = Date.now(); await page.evaluate(t => window.__render(t), start + i / FPS); tR += Date.now() - a0;
    const a1 = Date.now(); let buf;
    if (job.capture === 'cdp') { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true }); buf = Buffer.from(r.data, 'base64'); }
    else if (job.capture === 'canvas') { const d = await page.evaluate(() => document.querySelector('#gl canvas, canvas').toDataURL('image/jpeg', 0.92)); buf = Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'); }
    else buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    tS += Date.now() - a1;
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)}s/frame`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  fs.writeFileSync(path.join(outDir, 'split.txt'), `frames=${n} render_ms=${tR} screenshot_ms=${tS}\n`); console.log(`split render=${tR}ms shot=${tS}ms over ${n}`);
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
fs.writeFileSync(path.join(outDir, 'timing.txt'), `seconds=${((Date.now() - t0) / 1000).toFixed(1)}\n`);
await browser.close(); server.close();
