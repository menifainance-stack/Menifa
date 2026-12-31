// Submits the real lead form in a browser (webhooks mocked) and checks the origin sent with the lead.
// Run: node tools/test_lead_origin.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOB = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const cases = [
  // name, page, query, referrer, user agent, WebView brand, expected referrer, expected utm_source
  ['direct', '/lp/mihzur/', '', '', MOB, false, 'לא ידוע (כניסה ישירה)'],
  ['google search', '/lp/mihzur/', '', 'https://www.google.co.il/', MOB, false, 'גוגל, חיפוש'],
  ['google ad', '/lp/mihzur/', '?gclid=x1', 'https://www.google.com/', MOB, false, 'גוגל, מודעה'],
  ['instagram referrer', '/lp/ihud/', '?fbclid=x', 'https://l.instagram.com/', MOB, false, 'אינסטגרם'],
  ['instagram app', '/lp/ihud-b/', '?fbclid=x', '', IOS + ' Instagram 350.0', false, 'אינסטגרם (מתוך האפליקציה)'],
  ['tiktok app', '/lp/mihzur/', '', '', MOB + ' musical_ly_2023 BytedanceWebview', false, 'טיקטוק (מתוך האפליקציה)'],
  ['fbclid only', '/lp/mihzur/', '?fbclid=x', '', MOB, false, 'פייסבוק או אינסטגרם'],
  ['chatgpt', '/lp/mihzur/', '', 'https://chatgpt.com/', MOB, false, 'ChatGPT'],
  ['lookalike host', '/lp/mihzur/', '', 'https://notgoogle.com/', MOB, false, 'אתר אחר: notgoogle.com'],
  ['news site', '/lp/mihzur/', '', 'https://hm-news.co.il/a', MOB, false, 'אתר אחר: hm-news.co.il'],
  ['faked UA inside an app (lead of 27.12.2026)', '/lp/mihzur/', '', '', MOB, true, 'אפליקציה לא מזוהה'],
  ['campaign tags kept', '/lp/ihud/', '?utm_source=meta&utm_campaign=C1', 'https://m.facebook.com/', MOB, false, 'פייסבוק', 'meta'],
];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const browser = await chromium.launch();
for (const [name, page, query, referer, userAgent, webview, expected, utm] of cases) {
  const ctx = await browser.newContext({ userAgent, viewport: { width: 390, height: 844 } });
  const errors = []; let body = null;
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname.startsWith('hook.')) { body = new URLSearchParams(route.request().postData()); return route.fulfill({ status: 200, body: 'Accepted', headers: { 'access-control-allow-origin': '*' } }); }
    if (u.hostname !== 'menifa.org') return route.abort();
    let f = path.join(root, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html';
    return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' }) : route.fulfill({ status: 404 });
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(([r, wv]) => {
    Object.defineProperty(document, 'referrer', { get: () => r });
    Object.defineProperty(navigator, 'userAgentData', { get: () => ({ brands: wv ? [{ brand: 'Android WebView', version: '133' }] : [] }) });
  }, [referer, webview]);
  await p.goto('https://menifa.org' + page + query, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => {
    const f = document.querySelector('form[data-lead]');
    f.querySelector('[name=name]').value = 'בדיקה'; f.querySelector('[name=phone]').value = '0527318846'; f.querySelector('[name=consent]').checked = true;
    f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  });
  await p.waitForFunction(() => document.querySelector('.form-ok.show'), null, { timeout: 5000 });
  assert.ok(body, name + ': nothing sent');
  assert.equal(body.get('referrer'), expected, name);
  assert.equal(body.get('utm_source'), utm || null, name);
  for (const k of ['name', 'phone', 'consent', 'page', 'source', 'ts', 'event_id', 'fbp', 'fbc', 'answers', 'landing']) assert.ok(body.has(k), name + ': missing ' + k);
  assert.deepEqual(errors, [], name);
  console.log('ok', name, '->', body.get('referrer'));
  await ctx.close();
}
await browser.close();
