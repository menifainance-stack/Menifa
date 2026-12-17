#!/usr/bin/env python3
"""בונה את דפי "יועץ משכנתאות ב[עיר]" מתוך tools/city_pages.json.

התבנית היא yoetz-mashkantaot-rosh-haayin.html (כותרת, טיקר, תפריט, טופס, פוטר).
הסקריפט מחליף רק את ה-head הייחודי, את הכותרת ואת גוף המאמר, ולכן כל שינוי
עיצובי או עדכון טיקר באתר נכנס גם לדפי הערים בהרצה הבאה.

עדכון נתונים (פעם ברבעון, אחרי פרסום הלמ"ס): לעדכן price/rent/period
ואת sources ב-JSON, להריץ את הסקריפט, ואז tools/regen_seo.py.
"""
import json, re, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "yoetz-mashkantaot-rosh-haayin.html"
DATA = json.loads((ROOT / "tools/city_pages.json").read_text(encoding="utf-8"))
BASE = "https://menifa.org/"
YEARS = 25
PERIOD = {"q3": "ברבעון השלישי של 2026", "q3k": "ברבעון השלישי של 2026",
          "h1": "במחצית הראשונה של 2026"}


def ils(n):
    return f"{int(round(n)):,} ₪"


def mil(n):
    return f"{n / 1e6:.2f}".rstrip("0").rstrip(".") + " מיליון ₪"


def payment(loan, rate=DATA["rate"], years=YEARS):
    r = rate / 100 / 12
    n = years * 12
    return loan * r / (1 - (1 + r) ** -n)


def r10(x):
    return round(x / 10) * 10


def r1000(x):
    return round(x / 1000) * 1000


def jsonld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + "</script>"


def src(x):
    return f'<a href="{x[1]}" rel="noopener" target="_blank">{x[0]}</a>' if x[1] else x[0]


def strip_tags(s):
    return re.sub(r"<[^>]+>", "", s)


BY_SLUG = {c["slug"]: c for c in DATA["cities"]}


def build(c, tpl):
    name, inn, price, rent = c["name"], c["in"], c["price"], c["rent"]
    slug = f"yoetz-mashkantaot-{c['slug']}.html"
    url = BASE + slug
    period = PERIOD[c["period"]]
    src_price = DATA["sources"][c["period"]]
    src_rent = DATA["sources"]["rent"]
    nat = DATA["national_avg"]

    rows = []
    for label, ltv in (("דירה ראשונה (דירה יחידה)", 0.75), ("משפר דיור (דירה חליפית)", 0.70), ("דירה להשקעה", 0.50)):
        loan = r1000(price * ltv)
        rows.append((label, int(ltv * 100), loan, r1000(price - loan), r10(payment(loan))))
    pay1 = rows[0][4]
    income = r1000(pay1 * 3)
    diff = pay1 - rent

    compare = ""
    if c["period"] != "h1":
        pct = round((price / nat - 1) * 100)
        side = "מעל הממוצע" if pct > 0 else "מתחת לממוצע"
        compare = f", כ-{abs(pct)}% {side} הארצי ({mil(nat)} באותו רבעון)"

    title = f"יועץ משכנתאות {inn} | תמיר גרמה, מניפה פיננסית"
    desc = (f"יועץ משכנתאות {inn}: דירה ממוצעת עולה כ-{mil(price)}. כמה הון עצמי צריך, "
            f"כמה החזר חודשי, ומה מול שכר הדירה. ליווי מרחוק, שיחת אפיון ללא עלות.")
    lead = (f"ליווי משכנתא לתושבי {name}: דירה ראשונה, יד שנייה, דירה מקבלן, מחזור ואיחוד הלוואות. "
            f"כל התהליך בטלפון, בזום ובוואטסאפ, ושיחת אפיון ללא עלות.")

    faqs = [
        (f"כמה הון עצמי צריך לדירה במחיר ממוצע {inn}?",
         f"לדירה במחיר הממוצע {inn} ({mil(price)} {period}), רוכש דירה ראשונה צריך הון עצמי של כ-{ils(rows[0][3])}, "
         f"כי המימון מוגבל ל-75%. משפר דיור צריך כ-{ils(rows[1][3])} ומשקיע כ-{ils(rows[2][3])}. "
         f"לזה מוסיפים עלויות עסקה: עורך דין, שמאי, מס רכישה אם יש, ותיווך."),
        (f"מה משתלם יותר {inn}, לשכור או לקנות?",
         f"שכר הדירה הממוצע {inn} ברבעון השלישי של 2026 היה {ils(rent)} בחודש (הלמ\"ס). החזר משכנתא של 75% על דירה במחיר הממוצע "
         f"יוצא כ-{ils(pay1)} בחודש ל-{YEARS} שנה, להמחשה. ההשוואה לא כוללת את ההון העצמי ואת עלויות העסקה, ולכן מחשבים אותה על המספרים שלכם."),
        (f"צריך יועץ משכנתאות שיושב {inn}?",
         f"לא. את המשכנתא מעמיד הבנק, והיועץ עובד מול כל הבנקים. תמיר מלווה לקוחות מכל הארץ, רובם מרחוק, וכשצריך חתימה בסניף מתאמים סניף קרוב אליכם {inn}."),
        tuple(c["faq"]),
    ]

    near = "".join(f'<li><a href="yoetz-mashkantaot-{n}.html">יועץ משכנתאות {BY_SLUG[n]["in"]}</a></li>' for n in c["near"])
    near += '<li><a href="yoetz-mashkantaot-rosh-haayin.html">יועץ משכנתאות בראש העין והסביבה</a></li>'
    near += '<li><a href="yoetz-mashkantaot-online.html">ליווי משכנתא אונליין מכל הארץ</a></li>'

    table = "".join(f"<tr><td>{l}</td><td>{p}%</td><td>{ils(loan)}</td><td>{ils(eq)}</td><td>{ils(pm)}</td></tr>"
                    for l, p, loan, eq, pm in rows)

    body = f"""<article class="prose"><p><strong>תשובה קצרה:</strong> תמיר גרמה, יועץ משכנתאות וחבר התאחדות יועצי המשכנתאות בישראל, מלווה לקוחות {inn} מרחוק, מהבדיקה הראשונה ועד החתימה בבנק. המחיר הממוצע של דירה {inn} היה {ils(price)} {period}{compare}. בעמוד הזה תמצאו כמה הון עצמי וכמה החזר חודשי זה אומר {inn}, ומה זה לעומת שכר הדירה בעיר.</p>
<h2>{c["focus_h"]}</h2>
<p>{c["focus"]}</p>
<h2>כמה עולה משכנתא לדירה במחיר ממוצע {inn}?</h2>
<p>החישוב הבא מניח דירה במחיר הממוצע {inn} ({ils(price)}), את שיעור המימון המקסימלי לפי הוראה 329 של בנק ישראל, ריבית של {DATA["rate"]}% ותקופה של {YEARS} שנה.</p>
<div class="table-wrap"><table><thead><tr><th>סוג הרוכש</th><th>מימון מקסימלי</th><th>משכנתא</th><th>הון עצמי</th><th>החזר חודשי משוער</th></tr></thead><tbody>{table}</tbody></table></div>
<p style="font-size:.9rem;color:var(--ink-soft)">להמחשה בלבד. הריבית היא {DATA["rate_label"]}. ההחזר בפועל תלוי בתמהיל, במסלולים, בהצמדה למדד ובפרופיל שלכם. ההון העצמי לא כולל עלויות עסקה ומס רכישה.</p>
<h2>שכירות או משכנתא {inn}?</h2>
<p>שכר הדירה הממוצע {inn} ברבעון השלישי של 2026 היה {ils(rent)} בחודש. ההחזר על משכנתא של 75% לדירה ממוצעת יוצא כ-{ils(pay1)}, {"כלומר כ-" + ils(diff) + " יותר משכר הדירה" if diff > 0 else "כלומר פחות משכר הדירה הממוצע"}. כדי שהחזר כזה יהיה כשליש מההכנסה נטו, משק הבית צריך הכנסה פנויה של כ-{ils(income)} בחודש. הבנק בודק את יחס ההחזר מול ההכנסה הפנויה, והוראה 329 מגבילה אותו ל-50%. את החישוב על המספרים שלכם עושים ב<a href="calculators.html">מחשבונים</a> או בשיחה.</p>
<h2>איך עובדים עם תמיר {inn}?</h2>
<ol>
<li><strong>שיחת אפיון ללא עלות</strong>: 30 דקות בטלפון. עוברים על ההכנסות, ההון העצמי והיעד.</li>
<li><strong>תיק מסודר</strong>: מסמכים, בדיקת יחס החזר ו<a href="ishur-ekroni.html">אישור עקרוני</a> לפני שחותמים.</li>
<li><strong>משא ומתן מול כמה בנקים</strong>: השוואת הצעות לפי עלות כוללת ולא רק לפי ריבית.</li>
<li><strong>חתימה וליווי</strong>: עד שהכסף מגיע למוכר, ופעם בשנה בדיקת עדכון.</li>
</ol>
<p>שאלות על עלות הליווי? כל הפרטים בעמוד <a href="kama-ole-yoetz-mashkantaot.html">כמה עולה יועץ משכנתאות</a>. להבנת התהליך כולו: <a href="madrich-mashkanta.html">המדריך המלא למשכנתא</a>.</p>
<h2>ערים סמוכות</h2>
<ul>{near}</ul>
<p style="font-size:.85rem;color:var(--ink-soft)">מקורות: מחיר ממוצע: {src(src_price)}. שכר דירה: {src(src_rent)}. המחיר הממוצע הוא ממוצע פשוט של העסקאות שדווחו, לא מתוקנן לאיכות, ולכן משקף גם את סוג הדירות שנמכרו. מידע נוסף: <a href="blog/מדד-מחירי-דירות-לפי-ערים-2026.html">מדד מחירי הדירות לפי ערים</a>.</p>
<h2>שאלות נפוצות</h2>
<div class="faq-list">""" + "".join(
        f'<details class="faq-item" id="fq-{i}"><summary>{q}</summary><div class="ans"><p>{a}</p></div></details>'
        for i, (q, a) in enumerate(faqs, 1)) + "</div>\n\n\n\n\n"

    t = tpl
    old_title = re.search(r"<title>(.*?)</title>", t).group(1)
    old_desc = re.search(r'<meta name="description" content="(.*?)">', t).group(1)
    t = t.replace(old_title, title).replace(old_desc, html.escape(desc, quote=True))
    t = t.replace(BASE + "yoetz-mashkantaot-rosh-haayin.html", url)
    # JSON-LD: מחליפים את שלושת הבלוקים
    t = re.sub(r'<script type="application/ld\+json">.*?</script>\s*', "", t, flags=re.S)
    ld = [
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "דף הבית", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": "יועץ משכנתאות", "item": BASE + "yoetz-mashkantaot.html"},
            {"@type": "ListItem", "position": 3, "name": f"יועץ משכנתאות {inn}", "item": url}]},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": strip_tags(a)}} for q, a in faqs]},
        {"@context": "https://schema.org", "@type": "Service", "name": f"יועץ משכנתאות {inn}",
         "serviceType": "ייעוץ משכנתאות", "url": url,
         "areaServed": {"@type": "City", "name": name, "containedInPlace": {"@type": "Country", "name": "ישראל"}},
         "provider": {"@type": "FinancialService", "name": "מניפה פיננסית", "url": BASE,
                      "telephone": "+972-52-4502821",
                      "founder": {"@type": "Person", "name": "תמיר גרמה",
                                  "jobTitle": "יועץ משכנתאות, חבר התאחדות יועצי המשכנתאות בישראל"}}},
    ]
    t = t.replace("</head>", "".join(jsonld(x) for x in ld) + "\n</head>", 1)
    # כותרת עליונה
    t = re.sub(r'<ol class="crumbs".*?</ol>',
               f'<ol class="crumbs" aria-label="פירורי לחם"><li><a href="./">דף הבית</a></li><li><a href="yoetz-mashkantaot.html">יועץ משכנתאות</a></li><li><span aria-current="page">יועץ משכנתאות {inn}</span></li></ol>',
               t, count=1, flags=re.S)
    t = re.sub(r"<h1>.*?</div></div></section>",
               f'<h1>יועץ משכנתאות {inn}</h1><p class="lead" style="margin-top:22px">{lead}</p><div class="page-meta"><span>ייעוץ משכנתאות</span><span>5 דקות קריאה</span><span>עודכן: {DATA["updated"]}</span></div></div></section>',
               t, count=1, flags=re.S)
    t = re.sub(r'<article class="prose">.*?(?=<div class="card" style="margin-top:56px)', lambda m: body, t, count=1, flags=re.S)
    t = t.replace('data-lead="service:yoetz-mashkantaot-rosh-haayin"', f'data-lead="service:yoetz-mashkantaot-{c["slug"]}"')
    t = t.replace("הגעתי מהעמוד: יועץ משכנתאות בראש העין והסביבה", f"הגעתי מהעמוד: יועץ משכנתאות {inn}")
    assert "ראש העין והסביבה</h1>" not in t and t.count("<article") == 1
    (ROOT / slug).write_text(t, encoding="utf-8")
    return slug


def main():
    tpl = TEMPLATE.read_text(encoding="utf-8")
    for c in DATA["cities"]:
        print(build(c, tpl))


if __name__ == "__main__":
    main()
