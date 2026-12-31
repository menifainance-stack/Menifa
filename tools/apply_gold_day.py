#!/usr/bin/env python3
"""Put the "זהב ביום" design on every page that uses assets/site.css.

Run it on a branch, on top of a fresh main:  python3 tools/apply_gold_day.py
It is safe to run again: a page that already has the design is skipped.
Page text, links, form fields, calculators, SEO tags and structured data stay as they are.
Styles live in assets/gold-day.css, motion in assets/gold-day.js.
"""
import json
import re
import subprocess
import sys

FONT = "https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600;700;800&display=swap"
F = 'class="gd-f"'  # the gold-filled part of an icon


def ic(x):
    return f'<svg viewBox="0 0 48 48" aria-hidden="true">{x}</svg>'


ICONS = {
    "mihzur": ic(f'<path {F} d="M17 26V20L24 14L31 20V31H17Z"/><path d="M8 21A17 17 0 0 1 38 14M40 27A17 17 0 0 1 10 34M38 6V14H30M10 42V34H18M22 31V25H26V31"/>'),
    "first": ic(f'<circle {F} cx="16" cy="18" r="9"/><circle cx="16" cy="18" r="3"/><path d="M22 25 40 42M33 35 38 30M28 30 32 26"/>'),
    "ihud": ic(f'<rect {F} x="13" y="30" width="22" height="11" rx="2"/><path d="M6 8H16V16H6ZM19 5H29V13H19ZM32 8H42V16H32ZM11 20 18 27M24 17V26M37 20 30 27M19 35.500H29"/>'),
    "compare": ic(f'<path d="M24 7V41M14 41H34M8 14H40"/><path {F} d="M3 28 10 14 17 28Q10 35 3 28ZM31 28 38 14 45 28Q38 35 31 28Z"/>'),
    "refuse": ic(f'<path {F} d="M24 5 40 11V23Q40 36 24 43Q8 36 8 23V11Z"/><path d="M16 24 22 30 33 18"/>'),
    "second": ic(f'<path {F} d="M4 41V23L14 14 24 23V41Z"/><path d="M24 41H44V17L34 8 24 17M11 41V32H17V41M31 22H37V28H31Z"/>'),
    "kablan": ic(f'<path {F} d="M24 41V20H42V41Z"/><path d="M8 41V6M4 41H16M4 12H36L8 6M30 12V20M29 26H31M35 26H37M29 32H31M35 32H37M8 12 14 41"/>'),
    "build": ic(f'<path {F} d="M6 41V34H20V41ZM20 41V34H34V41ZM13 34V27H27V34Z"/><path d="M34 41H42V34H34M27 34H36V27H27M24 27 34 9M30 6 40 12"/>'),
    "fan": ic(f'<path d="M24 40 5 14M24 40 14 8M24 40V5M24 40 34 8M24 40 43 14"/><circle {F} cx="24" cy="40" r="4"/>'),
    "calc": ic(f'<rect x="9" y="4" width="30" height="40" rx="5"/><rect {F} x="15" y="10" width="18" height="9" rx="2"/><path d="M16 27H17M24 27H25M32 27H33M16 35H17M24 35H25M32 35H33"/>'),
    "city": ic(f'<path {F} d="M24 44Q9 28 9 18A15 15 0 0 1 39 18Q39 28 24 44Z"/><path d="M17 24V17L24 11 31 17V24Z"/>'),
    "article": ic(f'<path d="M10 5H31L39 13V43H10Z"/><path {F} d="M31 5V13H39Z"/><path d="M16 21H33M16 28H33M16 35H26"/>'),
    "chart": ic(f'<path d="M6 42H43"/><path {F} d="M10 42V29H17V42ZM21 42V21H28V42ZM32 42V13H39V42Z"/><path d="M9 20 22 11 28 14 39 5"/>'),
    "talk": ic(f'<path {F} d="M6 8H34V28H18L10 35V28H6Z"/><path d="M38 17H43V35H39V41L32 35H22M13 15H27M13 21H22"/>'),
    "faq": ic(f'<circle {F} cx="24" cy="24" r="19"/><path d="M18 19A6 6 0 1 1 25 25Q24 26 24 29M24 34.500V35"/>'),
    "doc": ic(f'<path d="M9 5H33V29M9 5V43H24M15 13H27M15 20H27M15 27H21"/><circle {F} cx="34" cy="35" r="8"/><path d="M30 35 33 38 38 32"/>'),
}

# first match wins; keys are looked for in the page's path
RULES = [
    ("^about", "fan"),
    ("mihzur|מחזור|למחזר|מיחזור", "mihzur"), ("ihud|איחוד", "ihud"), ("masurvei|sirov|סירוב|מסורב|ashrai|אשראי", "refuse"),
    ("hashvaat|השוואת|תמהיל|tamhil", "compare"), ("yad-shniya|יד-שני|משפר", "second"), ("kablan|קבלן", "kablan"), ("bneiya|בנייה|בניה", "build"),
    ("machshevon|calculators|מחשבון", "calc"), ("yoetz-mashkantaot-|mechir-dira|ערים|עיר-", "city"), ("rishona|ראשונה|מחיר-מטרה", "first"),
    ("contact|online", "talk"), ("faq", "faq"), ("ishur|lifnei|tik|privacy|terms|cookies|accessibility|מסמכ|אישור", "doc"),
    ("ריבית|מדד|פריים|נתונים|דוח|ribit|madad", "chart"),
]


def icon_for(path):
    for pat, key in RULES:
        if re.search(pat, path):
            return ICONS[key]
    return ICONS["article"]


def once(pattern, repl, s, what, path, flags=re.S):
    s, n = re.subn(pattern, lambda m: repl(m) if callable(repl) else repl, s, count=1, flags=flags)
    if n != 1:
        raise SystemExit(f"{path}: could not find {what}")
    return s


def cut(s, start, end, path, include_end=True):
    i = s.index(start)
    j = s.index(end, i) + (len(end) if include_end else 0)
    return s[:i], s[i:j], s[j:]


def common(s, path):
    up = re.search(r'href="([./]*)assets/site\.css"', s).group(1)
    s = once(r"<html([^>]*)>", lambda m: '<html' + re.sub(r'\s(?:data-palette|class)="[^"]*"', "", m.group(1)) + ' data-palette="goldday" class="fx-refined light gd">', s, "<html>", path)
    s = s.replace('setAttribute("data-palette","privatebank")', 'setAttribute("data-palette","goldday")')
    s = re.sub(r'(<meta name="theme-color" content=")[^"]*', r"\g<1>#15120c", s)
    s = re.sub(r"https://fonts\.googleapis\.com/css2\?[^\"']*", FONT, s)
    s = re.sub(r"<style data-fonts>.*?</style>", "", s, flags=re.S)
    s = re.sub(r'<link[^>]*as="font"[^>]*>', "", s)
    # some pages carry only local copies of the old fonts
    fonts = "" if FONT in s else (f'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preload" as="style" href="{FONT}" onload="this.onload=null;this.rel=\'stylesheet\'">'
                                  f'<noscript><link rel="stylesheet" href="{FONT}"></noscript>')
    # after the page's own <style>, so the design wins there too
    s = s.replace("</head>", f'{fonts}<link rel="stylesheet" href="{up}assets/gold-day.css"></head>', 1)
    s = once(r'(<script[^>]*src="[./]*assets/site\.js"[^>]*></script>)', lambda m: m.group(1) + f'<script src="{up}assets/gold-day.js" defer></script>', s, "site.js", path)
    # the rates strip and the header leave the first section, so the header can stick to the top
    m = re.search(r'(?:<div class="ticker.*?</div></div>\s*)?<header class="site-head">.*?</header>', s, re.S)
    head = m.group(0)
    s = s[: m.start()] + s[m.end():]
    s = once(r'<section class="sec bg-hero', lambda m: head + "\n" + m.group(0), s, "first section", path)
    # white logo that cannot be seen on a white medallion
    s = s.replace("assets/logos/albar.png", "assets/logos/albar-dark.png")
    if "bg-hero page-hero" in s:
        pic = f'<span class="gd-coin pic" aria-hidden="true"><img src="{up}assets/gold/tamir-cut.webp" alt="" width="900" height="1034"></span>'
        coin = pic if path in ("yoetz-mashkantaot.html", "contact.html") else f'<span class="gd-coin" aria-hidden="true">{icon_for(path)}</span>'
        i = s.index("bg-hero page-hero")
        j = s.index('<div class="wrap"', i)
        s = s[:j] + coin + s[j:]
        # "topic: the rest" headlines get a bold topic
        s = re.sub(r"<h1>([^<:]{3,40}:)\s", r"<h1><b>\1</b> ", s, count=1)
    return s


ORDER = [("מחזור משכנתא", "mihzur", None), ("דירה ראשונה", "first", None), ("איחוד הלוואות", "ihud", None), ("השוואת הצעות", "compare", None), ("פגישת אבחון", None, None),
         ("מסורבי בנקים", "refuse", None), ("משכנתא ליד שנייה", "second", "יד שנייה"), ("משכנתא מקבלן", "kablan", "דירה מקבלן"), ("בנייה עצמית", "build", None)]
SEAL = ('<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="gd-ring" d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1-148 0"/></defs><circle cx="100" cy="100" r="97" fill="#15120c"/>'
        '<circle cx="100" cy="100" r="91" fill="none" stroke="#f3c04b" stroke-width="1.5"/><g class="gd-spin"><text fill="#f3c04b" font-size="17.5" font-weight="600" direction="rtl"><textPath href="#gd-ring" startOffset="50%" text-anchor="middle" textLength="450">ללא התחייבות · בצד שלכם, לא של הבנק ·</textPath></text></g>'
        '<text x="100" y="104" text-anchor="middle" fill="#fff" font-size="50" font-weight="800">30</text><text x="100" y="128" text-anchor="middle" fill="#fff" font-size="19">דקות שיחה</text></svg>')
WAVE = ('<svg class="gd-wave" viewBox="0 0 1440 820" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M1440 0H930C1090 26 1150 110 1440 118Z"/>'
        '<path class="w2" d="M0 250C70 330 150 520 330 660C420 730 520 765 640 820H0Z"/><path d="M0 820V790C360 830 700 770 960 742C1160 720 1300 745 1440 700V820Z"/></svg>')
MED = '<div class="gd-med"><img src="assets/gold/tamir-cut.webp" alt="{}" width="900" height="1034"{}></div>'


def home(s, path):
    # services: the same data, in the order of the coins
    m = re.search(r"window\.MENIFA_PRODUCTS=(\[.*?\]);</script>", s, re.S)
    by = {p["title"]: p for p in json.loads(m.group(1))}
    products = [by.pop(t) for t, _, _ in ORDER]
    if by:
        raise SystemExit(f"{path}: new service without a coin: {list(by)}")
    s = s[: m.start(1)] + json.dumps(products, ensure_ascii=False) + s[m.end(1):]
    coins = "".join(
        f'<button type="button" class="blade coin gd-seal" aria-pressed="false" aria-label="{t}">{SEAL}</button>' if not k else
        f'<button type="button" class="blade coin" style="--i:{i}" aria-pressed="false" aria-label="{t}"><span class="face">{ICONS[k]}<span class="lbl">{short or t}</span></span></button>'
        for i, (t, k, short) in enumerate(ORDER))

    before, hero, after = cut(s, '<section class="sec bg-hero" style="padding-bottom:72px">', "</main></section>", path)
    h1 = re.search(r'<h1 class="h-hero" id="hero-h1">.*?</h1><script>.*?</script>', hero, re.S).group(0)
    eyebrow = re.search(r'<span class="eyebrow[^>]*>(.*?)</span>', hero, re.S).group(1)
    lead = re.search(r'<p class="lead">(.*?)</p>', hero, re.S).group(1)
    sub, rest = lead.split(". ", 1)
    btns = re.search(r'<div class="rise d4"[^>]*>(.*?)</div>', hero, re.S).group(1)
    fine = re.search(r'<p class="rise d4"[^>]*>(.*?)</p>', hero, re.S).group(1)
    panel = hero[hero.index('<div class="panel panel-in" id="fan-panel"'): hero.rindex("</div></main>")].strip()
    panel = panel.replace(' style="margin-top:56px"', "")
    first = products[4]
    leaf = "".join(f'<i style="--x:{(i * 37) % 100}%;--d:{11 + (i * 7) % 9}s;--w:{-(i * 3.7) % 19:.1f}s;--s:{.5 + (i * 13 % 10) / 10}"></i>' for i in range(20))
    new = f'''<section class="sec bg-hero gd-home">{WAVE}<div class="gd-leaf" aria-hidden="true">{leaf}</div>
<main id="main"><div class="gd-hin">{h1}
<p class="gd-sub">{sub}</p>
<div class="fan coins" id="fan" role="group" aria-label="במה אפשר לעזור">{coins}</div></div>
<div class="gd-low"><div class="gd-plate"><b>{first["title"]}</b><p>{first["lead"]}</p><a href="{first["href"]}">לפרטים המלאים</a></div><div class="btns">{btns}</div><small>{fine}</small></div>
<div class="gd-me">{MED.format("תמיר גרמה, יועץ משכנתאות", ' fetchpriority="high"')}</div></main></section>
<section class="sec gd-more" aria-label="פרטי השירות"><div class="wrap"><div class="sec-head"><span class="eyebrow">{eyebrow}</span><p class="lead">{rest}</p></div>
{panel}</div></section>'''
    s = before + new + after

    # the calculator sits on the silk
    s = s.replace('<section class="sec bg-pin sec-pad" id="calc">', '<section class="sec gd-silk" id="calc">', 1)
    s = once(r'(<span class="result-big" data-out="interest">.*?</span>)', lambda m: m.group(1) + '<span class="gd-share"><i></i><b></b> מההחזר הוא ריבית</span>', s, "result", path)

    # four main services as cards
    s = s.replace('id="services" style="background:var(--em-900)"', 'id="services"', 1)
    s = s.replace('<div style="border-bottom:1px solid var(--line-soft)"><a class="svc"', '<div class="gd-cards"><a class="svc"', 1)
    keys = {"mashkanta-dira-rishona.html": "first", "mihzur-mashkanta.html": "mihzur", "ihud-halvaot-lemashkanta.html": "ihud", "hashvaat-hatzaot-mashkanta.html": "compare"}
    s = re.sub(r'<a class="svc" href="([^"]+)"><span aria-hidden="true"[^>]*></span>', lambda m: f'<a class="svc rv" href="{m.group(1)}"><span class="gd-ico">{ICONS[keys[m.group(1)]]}</span>', s)

    # quote, portrait and process
    before, sec, after = cut(s, '<section class="sec bg-ivory sec-pad"><div class="wrap stack"', "</section>", path)
    quote = re.search(r'<p style="font-family:var\(--f-display\)[^>]*>(.*?)</p>', sec, re.S).group(1)
    quote = re.sub(r"<span[^>]*>(.*?)</span>", r"<b>\1</b>", quote, flags=re.S)
    eb = re.search(r'<span class="eyebrow"[^>]*>(.*?)</span>', sec, re.S).group(1)
    name, role = re.search(r'<div class="stack" style="gap:2px"><b[^>]*>(.*?)</b><span[^>]*>(.*?)</span>', sec, re.S).groups()
    ol = re.search(r'<ol style=.*?</ol>', sec, re.S).group(0)
    ol = re.sub(r"<ol style=\"[^\"]*\"", '<ol class="gd-steps"', ol)
    s = before + f'''<section class="sec sec-pad" id="process"><div class="wrap">{ol}</div></section>

<section class="sec gd-night"><div class="wrap gd-quote">{MED.format("תמיר גרמה, יועץ משכנתאות ומייסד מניפה פיננסית", ' loading="lazy"')}
<div class="rv"><span class="eyebrow">{eb}</span><blockquote style="margin-top:20px">{quote}</blockquote><p class="sig"><b>{name}</b><span>{role}</span></p></div></div></section>''' + after
    s = s.replace('id="blog" style="background:var(--em-900)"', 'id="blog"', 1)
    return s


def main():
    out = subprocess.run(["git", "ls-files", "-z", "*.html"], capture_output=True, text=True, check=True).stdout
    done = skipped = 0
    for path in filter(None, out.split("\0")):
        with open(path, encoding="utf-8", newline="") as f:
            s = f.read()
        if "assets/site.css" not in s:
            continue
        if "assets/gold-day.css" in s:
            skipped += 1
            continue
        if path == "index.html":
            # the home page keeps its own header position rule: rebuild the top first
            m = re.search(r'<div class="ticker.*?</header>', s, re.S)
            head = m.group(0)
            s = s[: m.start()] + s[m.end():]
            s = home(s, path)
            s = s.replace('<section class="sec bg-hero gd-home">', '<section class="sec bg-hero gd-home">' + head, 1)
        s = common(s, path)
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(s)
        done += 1
    print(f"changed {done}, already done {skipped}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
