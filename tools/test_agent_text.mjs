// בודק את גרסת הטקסט לסוכני AI (middleware.js) על כל הדפים שב-sitemap: node tools/test_agent_text.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const copy = join(mkdtempSync(join(tmpdir(), 'mw-')), 'middleware.mjs');
writeFileSync(copy, readFileSync(join(root, 'middleware.js')));
const { default: middleware, wantsText, htmlToText } = await import(pathToFileURL(copy));

let failed = 0;
const check = (ok, name) => { if (!ok) { failed++; console.error('FAIL', name); } };
const req = (path, headers = {}) => new Request('https://menifa.org' + path, { headers });
const ua = (s) => ({ 'user-agent': s });

for (const s of ['ChatGPT-User/1.0', 'Claude-User/1.0', 'Perplexity-User/1.0']) check(wantsText(req('/', ua(s))), s);
for (const s of ['Googlebot/2.1', 'bingbot/2.0', 'OAI-SearchBot/1.4', 'GPTBot/1.4', 'PerplexityBot/1.0', 'Mozilla/5.0 Chrome/131 Safari/537.36'])
  check(!wantsText(req('/', { ...ua(s), accept: 'text/html,*/*' })), s + ' must get HTML');
check(wantsText(req('/', { accept: 'text/markdown' })), 'Accept: text/markdown');
check(!wantsText(req('/studio/x.html', ua('ChatGPT-User'))), 'studio is excluded');

const paths = [...readFileSync(join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/menifa\.org([^<]*)<\/loc>/g)]
  .map((m) => m[1]).filter((p) => p === '/' || p.endsWith('.html'));
// דפים שהם כמעט רק טופס: הסוכן מקבל את ה-HTML הרגיל
const FORM_ONLY = new Set(['/contact.html', '/bdikat-tik.html']);
let small = 0;
for (const p of paths) {
  const html = readFileSync(join(root, p === '/' ? 'index.html' : decodeURIComponent(p)), 'utf8');
  const text = htmlToText(html, 'https://menifa.org' + p);
  if (FORM_ONLY.has(p)) continue;
  check(text.length >= 1200, `${decodeURIComponent(p)}: text too short (${text.length})`);
  check(!/<\/?(div|p|a|span|table|td|li)\b/i.test(text), `${p}: leftover HTML`);
  check(!/^# \s*$/m.test(text), `${p}: no H1`);
  if (text.length < html.length / 3) small++;
}

const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response(readFileSync(join(root, 'faq.html')), { status: 200 });
const res = await middleware(req('/faq.html', ua('ChatGPT-User/1.0')));
check(res && res.headers.get('content-type').startsWith('text/markdown'), 'agent gets markdown');
check((await middleware(req('/faq.html', ua('Chrome')))) === undefined, 'human passes through');
globalThis.fetch = async () => { throw new Error('down'); };
check((await middleware(req('/faq.html', ua('ChatGPT-User/1.0')))) === undefined, 'failure falls back to HTML');
globalThis.fetch = realFetch;

console.log(`${paths.length} pages checked, ${small} at least 3x lighter than the HTML, ${failed} failures`);
process.exit(failed ? 1 : 0);
