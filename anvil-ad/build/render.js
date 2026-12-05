// Usage:
//   node render.js stills <outdir> t1 t2 ...     -> PNG previews
//   node render.js video <out.mp4> [fps]         -> silent H.264 video + out/cues.json
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.ttf': 'font/ttf', '.js': 'text/javascript' };

function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p)) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  const srv = await serve();
  const PAGE = process.env.PAGE || 'ad.html';
  const OUTDIR = process.env.OUTDIR || 'out';
  const url = `http://127.0.0.1:${srv.address().port}/build/${PAGE}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 1000 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.error('[page error]', e.message));
  await page.goto(url);
  const info = await page.evaluate(() => window.ready);
  fs.writeFileSync(path.join(__dirname, OUTDIR, 'cues.json'), JSON.stringify(info.cues, null, 1));

  if (mode === 'stills') {
    if (process.env.NOCAP) await page.evaluate(() => { window.NO_CAPTION = true; });
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest) {
      const data = await page.evaluate(tt => window.renderFrame(tt, 0.9), parseFloat(t));
      fs.writeFileSync(path.join(out, `t_${parseFloat(t).toFixed(2)}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
    }
  } else {
    const fps = parseInt(rest[0] || '30', 10);
    const n = Math.ceil(info.duration * fps);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const data = await page.evaluate(tt => window.renderFrame(tt, 0.95), i / fps);
      const ok = ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'));
      if (!ok) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  await browser.close();
  srv.close();
})();
