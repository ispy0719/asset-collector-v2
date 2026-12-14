import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const DIST = path.resolve('dist');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(DIST, url === '/' ? 'index.html' : url);
  if (!existsSync(f) || statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' });
  createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(4174, '127.0.0.1', r));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--hide-scrollbars'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 500));
const m = await p.evaluate(() => {
  const g = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height), bottom: Math.round(r.bottom) }; };
  const panels = [...document.querySelectorAll('.panel')].map(e => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; });
  return { hero: g('.hero'), panels, note: g('.foot-note'), dock: g('.dock'), page: g('.page') };
});
console.log(JSON.stringify(m, null, 1));
await b.close(); server.close();
