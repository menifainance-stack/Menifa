#!/usr/bin/env python3
"""מהירות בנייד: מריץ PageSpeed Insights (mobile) על הדפים החשובים.

רץ מ-GitHub Actions (מסביבת Claude הקריאה ל-API נחסמת). כותב
docs/seo/psi/latest.json ושורה לכל דף ב-docs/seo/psi/history.csv.
עם הסוד PSI_API_KEY המדידה היא דרך ה-API של גוגל. בלעדיו גוגל מחזירה 429,
ולכן מריצים Lighthouse מקומית (אותו מנוע מדידה, בלי נתוני גולשים אמיתיים).
כשל של דף בודד לא עוצר את הריצה.
"""
import csv, json, os, subprocess, sys, time, urllib.parse, urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/seo/psi"
PAGES = [
    "https://menifa.org/",
    "https://menifa.org/kama-ole-yoetz-mashkantaot.html",
    "https://menifa.org/calculators.html",
    "https://menifa.org/blog/" + urllib.parse.quote("הלוואת-גישור-לקניית-דירה.html"),
    "https://menifa.org/blog/" + urllib.parse.quote("ריבית-משכנתא-היום.html"),
    "https://menifa.org/yoetz-mashkantaot-tel-aviv.html",
    # השוואה: דף הבית של מידרג (אושר 21.12.2026, סעיף 8 ברשימת הפעולות)
    "https://www.midrag.co.il/",
]
METRICS = {"lcp": "largest-contentful-paint", "fcp": "first-contentful-paint",
           "tbt": "total-blocking-time", "cls": "cumulative-layout-shift", "si": "speed-index"}


def fetch_api(url):
    q = {"url": url, "strategy": "mobile", "category": "performance", "key": os.environ["PSI_API_KEY"]}
    api = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?" + urllib.parse.urlencode(q)
    with urllib.request.urlopen(api, timeout=180) as r:
        return json.load(r)


def fetch_local(url):
    out = subprocess.run(
        ["npx", "--yes", "lighthouse@13.9.1", url, "--only-categories=performance", "--form-factor=mobile",
         "--output=json", "--quiet", "--chrome-flags=--headless --no-sandbox"],
        capture_output=True, text=True, timeout=180, check=True).stdout
    lh = json.loads(out)
    if lh.get("runtimeError"):
        raise RuntimeError(lh["runtimeError"].get("message"))
    return {"lighthouseResult": lh}


def run(url):
    d = (fetch_api if os.environ.get("PSI_API_KEY") else fetch_local)(url)
    lh = d["lighthouseResult"]
    a = lh["audits"]
    row = {"page": urllib.parse.unquote(url), "score": round(lh["categories"]["performance"]["score"] * 100)}
    for k, aid in METRICS.items():
        row[k] = round(a[aid]["numericValue"], 3 if k == "cls" else 0)
    # Lighthouse 13 הסיר את details.type=="opportunity"; החיסכון המשוער נמצא ב-metricSavings.
    opps = [(max((v.get("metricSavings") or {}).values(), default=0), k) for k, v in a.items()]
    opps = [o for o in opps if o[0] >= 150]
    row["top_opportunities"] = [k for _, k in sorted(opps, reverse=True)[:3]]
    field = d.get("loadingExperience", {}).get("overall_category")
    row["field"] = field or ""
    return row


def measure(url):
    """דף הבית נמדד ראשון על מכונה קרה, ולכן הציון שלו קופץ: 3 ריצות, שומרים את האמצעית."""
    if url != PAGES[0]:
        return run(url)
    rows = sorted((run(url) for _ in range(3)), key=lambda r: r["score"])
    return {**rows[1], "runs": [r["score"] for r in rows]}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    for u in PAGES:
        for attempt in range(3):
            try:
                rows.append(measure(u))
                print("OK", rows[-1])
                break
            except Exception as e:  # noqa
                print("FAIL", u, attempt + 1, e, file=sys.stderr)
                if "429" not in str(e):
                    break
                time.sleep(20 * (attempt + 1))
        time.sleep(3)
    if not rows:
        return
    today = date.today().isoformat()
    (OUT / "latest.json").write_text(json.dumps({"date": today, "strategy": "mobile",
                                                "source": "psi" if os.environ.get("PSI_API_KEY") else "lighthouse",
                                                "pages": rows},
                                                ensure_ascii=False, indent=1), encoding="utf-8")
    hist = OUT / "history.csv"
    new = not hist.exists()
    with hist.open("a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["date", "page", "score", "lcp_ms", "fcp_ms", "tbt_ms", "cls", "si_ms", "field"])
        for r in rows:
            w.writerow([today, r["page"], r["score"], r["lcp"], r["fcp"], r["tbt"], r["cls"], r["si"], r["field"]])


if __name__ == "__main__":
    main()
