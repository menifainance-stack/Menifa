// Submits the real lead form in a browser (all webhooks mocked) and checks which phone numbers are sent.
// Run: node tools/test_lead_phone.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const cases = [
  ['0524502821', true], ['052-4502821', true], ['052 450 2821', true], ['+972524502821', true], ['972-52-450-2821', true],
  ['+972 (0)52-4502821', true], ['00972524502821', true], ['524502821', true], ['055-5555556', true],
  ['050-0000000', false], ['+972500000000', false], ['0555555555', false], ['050-1234567', false],
  ['972', false], ['+9721', false], ['03-9001234', false], ['12345', false], ['', false]
];
const browser = await chromium.launch();
for (const url of ['/lp/mihzur/', '/contact.html']) {
  for (const [phone, ok] of cases) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const sent = [];
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === 'hook.us2.make.com') {
        sent.push(new URLSearchParams(r.request().postData() || ''));
        return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: 'Accepted' });
      }
      if (u.hostname !== 'menifa.test') return r.abort();
      let f = path.join(root, decodeURIComponent(u.pathname));
      if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ status: 200, contentType: types[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await page.goto('http://menifa.test' + url, { waitUntil: 'domcontentloaded' });
    await page.evaluate((v) => {
      const f = document.querySelector('form[data-lead]');
      f.querySelector('[name=name]').value = 'בדיקה';
      f.querySelector('[name=phone]').value = v;
      f.querySelector('[name=consent]').checked = true;
      f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, phone);
    await page.waitForTimeout(250);
    assert.equal(sent.length > 0, ok, `${url} ${phone}`);
    if (ok) assert.equal(sent[0].get('phone'), phone, 'the phone is sent as typed');
    else assert.match(await page.locator('form[data-lead] .form-err').first().textContent(), /נייד תקין/);
    await ctx.close();
  }
  console.log('ok', url, cases.length);
}
await browser.close();
