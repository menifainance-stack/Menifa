// Clicks the site's WhatsApp links in a browser (nothing leaves the machine) and checks the origin line in the message.
// Run: node tools/test_wa_origin.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOB = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0 Mobile Safari/537.36';
const FLOAT = '[data-wa-float]', CTA = 'a[data-wa]', TOPIC = '.wa-topics a', LP = '[data-wa-schedule]', PLAIN = 'a[href="https://wa.me/972524502821"]:not([data-wa]):not([data-msg]):not([data-f]):not([data-wa-float]):not([data-wa-schedule])';
const G = 'https://www.google.com/', IG = 'https://l.instagram.com/', TAGS = '?utm_source=instagram&utm_medium=bio&utm_campaign=profile&fbclid=IwAR1';
const cases = [
  // page, query, referrer, link, expected last line (null = no origin line)
  ['/', '', G, FLOAT, 'מקור: גוגל, חיפוש'],
  ['/', '', G, CTA, 'מקור: גוגל, חיפוש'],
  ['/', '', G, TOPIC, 'מקור: גוגל, חיפוש'],
  ['/', '', '', FLOAT, null], ['/', '', '', CTA, null],
  ['/', TAGS, IG, FLOAT, 'מקור: instagram/bio/profile/fbclid:IwAR1'], ['/', TAGS, IG, CTA, 'מקור: instagram/bio/profile'],
  ['/', '?fbclid=IwAR1', IG, FLOAT, 'מקור: אינסטגרם'],
  ['/contact.html', '?gclid=abc123', G, FLOAT, 'מקור: גוגל, מודעה'],
  ['/lp/mihzur/', '?fbclid=IwAR1', '', LP, 'מקור: פייסבוק או אינסטגרם'],
  ['/lp/mihzur/', TAGS, IG, LP, 'מקור: instagram/bio/profile/fbclid:IwAR1'],
  ['/lp/mihzur/', '', '', LP, null],
  ['PLAIN', '', G, PLAIN, 'מקור: גוגל, חיפוש'],
  ['PLAIN', '', '', PLAIN, null],
];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
const plainPage = '/' + path.relative(root, walk(root).find((f) => { const h = fs.readFileSync(f, 'utf8'); return h.includes('<a href="https://wa.me/972524502821" rel="noopener">') && h.includes('assets/site.js'); }));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const browser = await chromium.launch();
for (const [pg, query, referer, sel, expected] of cases) {
  const url = pg === 'PLAIN' ? plainPage : pg, name = [url, query, referer, sel.slice(0, 20)].join(' ');
  const ctx = await browser.newContext({ userAgent: MOB, viewport: { width: 390, height: 844 } });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'menifa.org') return route.abort();
    let f = path.join(root, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html';
    return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' }) : route.fulfill({ status: 404 });
  });
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((r) => {
    Object.defineProperty(document, 'referrer', { get: () => r });
    Object.defineProperty(navigator, 'userAgentData', { get: () => ({ brands: [] }) });
  }, referer);
  await p.goto('https://menifa.org' + encodeURI(url) + query, { waitUntil: 'load' });
  await p.waitForSelector(sel, { state: 'attached', timeout: 5000 });
  const hrefs = await p.evaluate((s) => {
    window.addEventListener('click', (e) => e.preventDefault());
    const a = document.querySelector(s), out = [];
    for (let i = 0; i < 2; i++) { (a.firstElementChild || a).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); out.push(a.href); }
    return out;
  }, sel);
  assert.equal(hrefs[0], hrefs[1], name + ': second click changed the message');
  assert.ok(hrefs[0].startsWith('https://wa.me/972524502821'), name);
  const text = new URL(hrefs[0]).searchParams.get('text') || '';
  if (expected) { assert.equal(text.split('\n').pop(), expected, name); assert.ok(text.split('\n').length > 1, name); }
  assert.equal(text.split('מקור: ').length - 1, expected ? 1 : 0, name + ': ' + text);
  assert.deepEqual(errors, [], name);
  console.log('ok', name, '->', JSON.stringify(text));
  await ctx.close();
}
await browser.close();
