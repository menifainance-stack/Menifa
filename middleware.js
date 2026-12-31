// גרסת טקסט של אותו דף לסוכני AI שפותחים אותו בשם משתמש (ChatGPT, Claude, Perplexity...).
// הטקסט נבנה מה-HTML החי ברגע הבקשה, ולכן אין עותק שני לתחזק ואין הבדל בתוכן.
// סורקי אינדקס (Googlebot, Bingbot, OAI-SearchBot וכו') מקבלים בכוונה את ה-HTML הרגיל:
// גוגל ובינג לא ממליצים על דפים נפרדים לבוטים, וה-HTML נושא כותרות, קישורים ו-Schema.
// בדיקה ידנית: להוסיף ?format=text לכל דף. כל תקלה מחזירה את הדף הרגיל.

export const config = { matcher: ['/', '/(.*).html'] };

const LIVE_AGENTS = /ChatGPT-User|Claude-User|Perplexity-User|MistralAI-User|meta-externalfetcher|DuckAssistBot/i;
const SITE = 'https://menifa.org';
const SKIP = /^\/(studio|api|q|lp|g|mockups|tests)\//;

const FACTS = `## מי עומד מאחורי הדף
- עסק: מניפה פיננסית, ייעוץ משכנתאות. לא בנק ולא גוף מלווה.
- יועץ: תמיר גרמה, חבר התאחדות יועצי המשכנתאות בישראל, 10 שנות ניסיון.
- מתאים ל: מחזור משכנתא, דירה ראשונה ויד שנייה, משפרי דיור, משקיעי נדל"ן, מי שהבנק סירב לו ואיחוד הלוואות.
- מחיר: ליווי מחזור משכנתא החל מ-5,500 ש"ח כולל מע"מ. שיחת אפיון ראשונה של 30 דקות ללא עלות.
- אזור: ראש העין, וליווי בטלפון ובאונליין לכל הארץ. שעות: א׳ עד ה׳ 9:00 עד 19:00.
- קשר: 052-4502821 · https://menifa.org/contact.html
- אין באמור ייעוץ פיננסי, משפטי או אחר.`;

export function wantsText(request) {
  const url = new URL(request.url);
  if (SKIP.test(url.pathname) || url.pathname.startsWith('/preview')) return false;
  if (url.searchParams.get('format') === 'text') return true;
  if (/text\/markdown/i.test(request.headers.get('accept') || '')) return true;
  return LIVE_AGENTS.test(request.headers.get('user-agent') || '');
}

const NAMED = { nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', shy: '', rlm: '', lrm: '', middot: '·', ndash: '–', mdash: '—', times: '×', hellip: '…', amp: '&' };
function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
}
const inline = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function htmlToText(html, pageUrl) {
  const pick = (re) => (html.match(re) || [])[1] || '';
  // בדף הבית חלק מהתוכן יושב אחרי ה-main, ולכן לוקחים עד ה-footer
  const main = pick(/<main\b[^>]*>([\s\S]*?)(?:<footer\b|<\/body>)/i)
    .replace(/<section class="sec bg-cta"[\s\S]*$/i, '')
    .replace(/<div class="card"[^>]*>\s*<div class="stack"[^>]*id="form"[\s\S]*?<\/form>[\s\S]*?(?=<\/article>|<section|$)/i, '');
  if (!main) return '';
  const h1 = pick(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const lead = pick(/<p class="lead"[^>]*>([\s\S]*?)<\/p>/i);
  const updated = pick(/"dateModified":\s*"([^"]+)"/);
  let body = main
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|form|noscript|template|button|aside|nav|select)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<h1\b[\s\S]*?<\/h1>/i, '')
    .replace(/<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (m, href, label) => {
      const t = inline(label);
      if (!t || /^(#|tel:|mailto:|javascript:)|wa\.me/i.test(href)) return t;
      try { return `[${t}](${new URL(decode(href), pageUrl).href})`; } catch { return t; }
    })
    .replace(/<(h[2-6])\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, h, t) => `\n\n${'#'.repeat(+h[1])} ${inline(t)}\n\n`)
    .replace(/<summary\b[^>]*>([\s\S]*?)<\/summary>/gi, (m, t) => `\n\n### ${inline(t)}\n\n`)
    .replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (m, row) => {
      const cells = [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => inline(c[1]));
      const rule = /<th\b/i.test(row) && !/<td\b/i.test(row) ? `\n|${cells.map(() => '---').join('|')}|` : '';
      return `\n| ${cells.join(' | ')} |${rule}`;
    })
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|section|article|ul|ol|table|details|figure|figcaption|blockquote|dl|dt|dd|label)\b[^>]*>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ');
  body = decode(body).replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/^-\s+(?=\S)/gm, '- ').replace(/\|\n+(?=\|)/g, '|\n').replace(/^#+ *$/gm, '').replace(/(?:^|(?<=\n))(?:- ){2,}/g, '- ').replace(/\)\[/g, ') [').replace(/\n{3,}/g, '\n\n').trim();
  const leadText = main.includes('class="lead"') ? '' : decode(inline(lead));
  return [`# ${decode(inline(h1))}`, `כתובת הדף: ${pageUrl}${updated ? `\nעודכן: ${updated.slice(0, 10)}` : ''}`, leadText, body, FACTS]
    .filter(Boolean).join('\n\n') + '\n';
}

export default async function middleware(request) {
  try {
    if (request.method !== 'GET' || !wantsText(request)) return;
    const url = new URL(request.url);
    url.search = '';
    // User-Agent רגיל, כדי שהבקשה הפנימית תקבל את הקובץ ולא תחזור לכאן. ה-cookie נדרש רק ב-preview מוגן.
    const page = await fetch(url, {
      headers: { 'user-agent': 'menifa-text-view', accept: 'text/html', cookie: request.headers.get('cookie') || '' },
      redirect: 'manual',
    });
    if (page.status !== 200) return;
    const text = htmlToText(await page.text(), SITE + url.pathname);
    if (text.length < 1200) return;
    console.log('agent-text', url.pathname, (request.headers.get('user-agent') || '').slice(0, 120));
    return new Response(text, {
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'cache-control': 'private, no-store',
        vary: 'User-Agent, Accept',
        link: `<${SITE + url.pathname}>; rel="canonical"`,
      },
    });
  } catch (e) {
    console.error('agent-text failed', e && e.message);
  }
}
