#!/usr/bin/env python3
"""מהירות בנייד: מריץ PageSpeed Insights (mobile) על הדפים החשובים.

רץ מ-GitHub Actions (מסביבת Claude הקריאה ל-API נחסמת). כותב
docs/seo/psi/latest.json ושורה לכל דף ב-docs/seo/psi/history.csv.
מפתח API לא חובה; אם קיים הסוד PSI_API_KEY הוא נשלח (מכסה גבוהה יותר).
כשל של דף בודד לא עוצר את הריצה.
"""
import csv, json, os, sys, time, urllib.parse, urllib.request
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
]
METRICS = {"lcp": "largest-contentful-paint", "fcp": "first-contentful-paint",
           "tbt": "total-blocking-time", "cls": "cumulative-layout-shift", "si": "speed-index"}


def run(url):
    q = {"url": url, "strategy": "mobile", "category": "performance"}
    if os.environ.get("PSI_API_KEY"):
        q["key"] = os.environ["PSI_API_KEY"]
    api = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?" + urllib.parse.urlencode(q)
    with urllib.request.urlopen(api, timeout=180) as r:
        d = json.load(r)
    lh = d["lighthouseResult"]
    a = lh["audits"]
    row = {"page": urllib.parse.unquote(url), "score": round(lh["categories"]["performance"]["score"] * 100)}
    for k, aid in METRICS.items():
        row[k] = round(a[aid]["numericValue"], 3 if k == "cls" else 0)
    opps = [(v.get("numericValue") or 0, k) for k, v in a.items()
            if v.get("details", {}).get("type") == "opportunity" and (v.get("numericValue") or 0) > 150]
    row["top_opportunities"] = [k for _, k in sorted(opps, reverse=True)[:3]]
    field = d.get("loadingExperience", {}).get("overall_category")
    row["field"] = field or ""
    return row


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    for u in PAGES:
        try:
            rows.append(run(u))
            print("OK", rows[-1])
        except Exception as e:  # noqa
            print("FAIL", u, e, file=sys.stderr)
        time.sleep(3)
    if not rows:
        return
    today = date.today().isoformat()
    (OUT / "latest.json").write_text(json.dumps({"date": today, "strategy": "mobile", "pages": rows},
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
