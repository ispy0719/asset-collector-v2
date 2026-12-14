import { mkdirSync, createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DIST = path.resolve('dist');
const PORT = 4173;
const OUT = path.resolve('D:/Users/maoru/Codex/zcpdxm/asset-collector/out/mockups');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(DIST, url === '/' ? 'index.html' : url);
  if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});

await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const SHOTS = [
  { file: 'reactflow-flow-main.png', query: '/', height: 760 },
  { file: 'reactflow-flow-expanded.png', query: '/?open=1&static=1', height: 844 },
  { file: 'reactflow-flow-add.png', query: '/?sheet=1', height: 844 },
  { file: 'reactflow-flow-many.png', query: '/?many=1', height: 844, fullPage: false },
];

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--hide-scrollbars', '--font-render-hinting=none', '--force-color-profile=srgb'],
});

const page = await browser.newPage();

for (const shot of SHOTS) {
  await page.setViewport({ width: 390, height: shot.height, deviceScaleFactor: 3, isMobile: false });
  await page.goto(`http://127.0.0.1:${PORT}${shot.query}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 1400));

  const metrics = await page.evaluate(() => {
    const de = document.documentElement;
    const limit = 390;
    const overflow = [];
    document.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > limit + 0.5 || r.left < -0.5)) {
        overflow.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className : '',
          left: Math.round(r.left * 10) / 10,
          right: Math.round(r.right * 10) / 10,
        });
      }
    });
    return {
      scrollW: de.scrollWidth,
      clientW: de.clientWidth,
      pageH: Math.round(document.querySelector('.page').getBoundingClientRect().height),
      scrollH: Math.max(de.scrollHeight, document.body.scrollHeight),
      overflow: overflow.slice(0, 6),
    };
  });

  await page.screenshot({ path: path.join(OUT, shot.file), fullPage: shot.fullPage !== false });

  console.log(
    JSON.stringify({
      file: shot.file,
      scrollW: metrics.scrollW,
      pageH: metrics.pageH,
      screens: Math.round((metrics.scrollH / 844) * 100) / 100,
      overflow: metrics.overflow,
    }),
  );
}

await browser.close();
server.close();
