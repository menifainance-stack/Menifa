#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gsc_export_performance.py — מושך מ-Google Search Console את נתוני הביצועים
(קליקים, חשיפות, CTR, מיקום ממוצע) של 7 ו-28 הימים האחרונים, לפי שאילתה
ולפי דף, ושומר ב-docs/seo/gsc/.

כך המשימות הקבועות של Claude מקבלות נתון אמיתי על המיקום בגוגל
בלי גישה ישירה ל-Search Console.

הרשאה: GSC_OAUTH_CLIENT_ID + GSC_OAUTH_CLIENT_SECRET + GSC_OAUTH_REFRESH_TOKEN
(scope webmasters.readonly), ואם חסרים, GSC_SERVICE_ACCOUNT_JSON. בלי הרשאה מדלג ויוצא ב-0.
"""

import csv
import datetime as dt
import json
import os
import sys
import urllib.parse
import urllib.request

_TOOLS = os.path.dirname(os.path.abspath(__file__))
if _TOOLS not in sys.path:
    sys.path.insert(0, _TOOLS)
from gsc_submit_sitemap import get_token, find_property, call, API  # noqa: E402

OUT = os.path.join(os.path.dirname(_TOOLS), "docs", "seo", "gsc")
# הריפו ציבורי: לפי דף + סיכומים נשמרים בריפו; פירוט לפי שאילתה (מידע
# תחרותי) נכתב רק לתיקייה זמנית ועולה כ-artifact פרטי של הריצה.
PRIVATE_OUT = os.environ.get("GSC_PRIVATE_OUT", "/tmp/gsc-private")


def query(token, prop, start, end, dim, limit=250):
    url = f"{API}/sites/{urllib.parse.quote(prop, safe='')}/searchAnalytics/query"
    body = json.dumps({"startDate": start, "endDate": end, "dimensions": [dim],
                       "rowLimit": limit}).encode()
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode()).get("rows", [])


def export_social(token, end):
    """נכסי פלטפורמה (אינסטגרם, טיקטוק, יוטיוב, X) שתמיר חיבר ב-Search Console.
    ה-API מחזיר אותם עם הקידומת sc-creator-profile: (תמיכה מ-09/12/2026).
    לפי פוסט + סיכום נשמרים בריפו (הפוסטים ציבוריים ממילא); לפי שאילתה רק לתיקייה הפרטית."""
    _, data = call("GET", f"{API}/sites", token)
    props = [s["siteUrl"] for s in data.get("siteEntry", [])
             if s["siteUrl"].startswith("sc-creator-profile:")]
    if not props:
        print("אין עדיין נכסי רשתות חברתיות ב-Search Console — מדלג.")
        return
    out = os.path.join(OUT, "social")
    os.makedirs(out, exist_ok=True)
    start = end - dt.timedelta(days=27)
    summary = {"end": end.isoformat(), "start": start.isoformat(), "profiles": {}}
    for prop in props:
        slug = prop.split(":", 1)[1].replace("/", "_").replace(".", "-")
        try:
            for dim in ("page", "query"):
                rows = query(token, prop, start.isoformat(), end.isoformat(), dim)
                folder = out if dim == "page" else PRIVATE_OUT
                os.makedirs(folder, exist_ok=True)
                path = os.path.join(folder, f"{slug}-28d-{dim}.csv")
                with open(path, "w", newline="", encoding="utf-8") as f:
                    w = csv.writer(f)
                    w.writerow([dim, "clicks", "impressions", "ctr", "position"])
                    for r in rows:
                        w.writerow([r["keys"][0], r["clicks"], r["impressions"],
                                    round(r["ctr"], 4), round(r["position"], 1)])
                if dim == "page":
                    summary["profiles"][prop] = {
                        "posts": len(rows),
                        "clicks": sum(r["clicks"] for r in rows),
                        "impressions": sum(r["impressions"] for r in rows)}
                print(f"✓ {path}: {len(rows)} שורות")
        except Exception as err:  # נכס שהאימות שלו פג לא יפיל את כל הריצה
            print(f"⚠ {prop}: {err}")
    with open(os.path.join(out, "summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)


def main():
    token = get_token()
    if not token:
        print("אין הרשאת Search Console (OAuth או GSC_SERVICE_ACCOUNT_JSON) — מדלג על ייצוא.")
        return 0
    prop = find_property(token)
    os.makedirs(OUT, exist_ok=True)
    end = dt.date.today() - dt.timedelta(days=3)  # הנתונים בגוגל מתעכבים כ-2–3 ימים
    summary = {"property": prop, "end": end.isoformat(), "periods": {}}
    for days in (7, 28):
        start = end - dt.timedelta(days=days - 1)
        for dim in ("query", "page"):
            rows = query(token, prop, start.isoformat(), end.isoformat(), dim)
            folder = PRIVATE_OUT if dim == "query" else OUT
            os.makedirs(folder, exist_ok=True)
            path = os.path.join(folder, f"latest-{days}d-{dim}.csv")
            with open(path, "w", newline="", encoding="utf-8") as f:
                w = csv.writer(f)
                w.writerow([dim, "clicks", "impressions", "ctr", "position"])
                for r in rows:
                    w.writerow([r["keys"][0], r["clicks"], r["impressions"],
                                round(r["ctr"], 4), round(r["position"], 1)])
            if dim == "query":
                summary["periods"][f"{days}d"] = {
                    "start": start.isoformat(),
                    "clicks": sum(r["clicks"] for r in rows),
                    "impressions": sum(r["impressions"] for r in rows),
                    "queries": len(rows)}
            print(f"✓ {path}: {len(rows)} שורות")
    with open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    hist = os.path.join(OUT, "history.csv")
    new = not os.path.exists(hist)
    with open(hist, "a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["end_date", "clicks_7d", "impressions_7d", "queries_7d"])
        p = summary["periods"]["7d"]
        w.writerow([end.isoformat(), p["clicks"], p["impressions"], p["queries"]])
    export_social(token, end)
    return 0


if __name__ == "__main__":
    sys.exit(main())
