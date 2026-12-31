#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Keep the figures inside the site's calculators current.

tools/calc_data.json lists every dated figure, its source, when it goes stale
and where it appears.

  python3 tools/calc_data.py              pages match the registry, nothing overdue
  python3 tools/calc_data.py --live       also compare with Bank of Israel and CBS
  python3 tools/calc_data.py --set avg_fixed=4.80 --published 2027-01-14 --next 2027-02-14
                                          update the registry and every page

--live needs openpyxl for the Bank of Israel workbook. Exit code 1 means there
is something to update or something that could not be checked.
"""

import argparse
import calendar
import csv
import datetime
import io
import json
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTRY = os.path.join(ROOT, "tools", "calc_data.json")
MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי",
          "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"]
# the daily series moves on the day a decision takes effect, the site figure on the day it is announced
BOI_RATE_DAILY = ("https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/BR/1.0/"
                  "MNT_RIB_BOI_D?startPeriod=%s&format=csv")
BOI_RATE_SITE = "https://www.boi.org.il/PublicApi/GetInterest"
BOI_BOOK = "https://www.boi.org.il/boi_files/Pikuah/dy%02d%02d%02d.xlsx"
CBS = ("https://api.cbs.gov.il/index/data/price?id=%d&format=json&download=false"
       "&startPeriod=12-%d&endPeriod=12-%d&PageSize=100")


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8", newline="") as f:
        return f.read()


def write(path, text):
    with open(os.path.join(ROOT, path), "w", encoding="utf-8", newline="") as f:
        f.write(text)


def check_places(values):
    problems = []
    for key, v in values.items():
        for path, pattern in v["places"]:
            found = re.findall(pattern, read(path))
            if not found:
                problems.append("%s: לא נמצא ב-%s, הדף השתנה וצריך לתקן את הרישום" % (key, path))
            for shown in found:
                if shown != v["value"]:
                    problems.append("%s: ב-%s מופיע %s, ברישום %s" % (key, path, shown, v["value"]))
    return problems


def check_due(values, today):
    return ["%s: עבר מועד העדכון (%s). %s. מקור: %s" % (k, v["next"], v["label"], v["source"])
            for k, v in values.items() if v["next"] <= today.isoformat()]


def fetch(url):
    # keep the default client name: CBS drops connections that claim to be a browser
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def cbs_months(series, today):
    data = json.loads(fetch(CBS % (series, today.year - 4, today.year)))
    return {(m["year"], m["month"]): m["percentYear"] for m in data["month"][0]["date"]}


class SourcesDisagree(Exception):
    pass


def live_prime(today):
    start = today - datetime.timedelta(days=14)
    rows = csv.DictReader(io.StringIO(fetch(BOI_RATE_DAILY % start).decode("utf-8-sig")))
    rates = {row["TIME_PERIOD"]: float(row["OBS_VALUE"]) for row in rows
             if row["OBS_VALUE"] and row["TIME_PERIOD"] <= today.isoformat()}
    daily = rates[max(rates)]
    site = json.loads(fetch(BOI_RATE_SITE))["currentInterest"]
    if daily != site:
        # 30.12.2026: the site showed 1.5 while the rate was 3.25
        raise SourcesDisagree(
            "prime: לא לעדכן לפני בדיקה. ריבית בנק ישראל בסדרה היומית %.2f, בכותרת האתר שלו %.2f. "
            "או החלטה חדשה שעוד לא נכנסה לתוקף, או טעות באתר הבנק. "
            "קובעת ההודעה לעיתונות: https://www.boi.org.il/publications/pressreleases/" % (daily, site))
    return {"prime": "%.2f" % (daily + 1.5)}


def live_inputs_index(today):
    months = cbs_months(200010, today)
    return {"inputs_index_yoy": "%.1f" % months[max(months)]}


def live_cpi(today):
    december = {y: p for (y, m), p in cbs_months(120010, today).items() if m == 12}
    last = sorted(december, reverse=True)[:3]
    return {"cpi_years": ", ".join("%d %+.1f%%" % (y, december[y]) for y in last),
            "cpi_avg3": "%.1f" % (sum(december[y] for y in last) / 3)}


def live_averages(today):
    import openpyxl
    year, month = today.year, today.month
    for _ in range(4):
        month -= 1
        if month == 0:
            year, month = year - 1, 12
        url = BOI_BOOK % (year % 100, month, calendar.monthrange(year, month)[1])
        try:
            raw = fetch(url)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            raise
        book = openpyxl.load_workbook(io.BytesIO(raw), data_only=True)
        linked, unlinked = total_row(book, "877-1"), total_row(book, "877-2")
        return {"avg_month": "%s %d" % (MONTHS[month - 1], year),
                "avg_fixed": "%.2f" % unlinked[0], "avg_unlinked": "%.2f" % unlinked[1],
                "avg_linked": "%.2f" % linked[1]}
    raise LookupError("no Bank of Israel workbook in the last 4 months")


def total_row(book, table):
    """(fixed rate, overall rate) in the first total row. Sheet names change between months."""
    for sheet in book:
        if str(sheet["C8"].value).strip() == table:
            for row in range(16, sheet.max_row + 1):
                if str(sheet["C%d" % row].value).strip() == 'סה"כ':
                    return float(sheet["G%d" % row].value), float(sheet["N%d" % row].value)
    raise LookupError("table %s not found" % table)


def check_live(values, today):
    problems = []
    for source in (live_prime, live_averages, live_inputs_index, live_cpi):
        try:
            official = source(today)
        except SourcesDisagree as e:
            problems.append(str(e))
            continue
        except Exception as e:  # one source being down must not hide the others
            problems.append("%s: לא נבדק, המקור לא נקרא (%s: %s)" % (source.__name__, type(e).__name__, e))
            continue
        for key, value in official.items():
            if value == values[key]["value"]:
                print("תקין מול המקור: %s = %s" % (key, value))
            else:
                problems.append("%s: במקור הרשמי %s, באתר %s" % (key, value, values[key]["value"]))
                if key == "avg_month":
                    problems.append("avg_weighted, avg_published: לעדכן מהפרסום של %s" % value)
    return problems


def set_values(registry, pairs, published, due):
    values = registry["values"]
    pages = {}
    for pair in pairs:
        key, sep, new = pair.partition("=")
        if key not in values or not sep or not new:
            sys.exit("ערך לא מוכר: %s" % pair)
        for path, pattern in values[key]["places"]:
            text = pages.get(path) or read(path)
            text, n = re.subn(pattern, lambda m: m.group(0)[:m.start(1) - m.start()] + new
                              + m.group(0)[m.end(1) - m.start():], text)
            if not n:
                sys.exit("%s לא נמצא ב-%s, שום קובץ לא נשמר" % (key, path))
            pages[path] = text
        values[key].update(value=new, published=published, next=due)
    for path, text in pages.items():
        write(path, text)
    dump(registry)
    print("עודכנו: %s" % ", ".join(sorted(pages)))


def dump(registry):
    write("tools/calc_data.json", json.dumps(registry, ensure_ascii=False, indent=1) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--live", action="store_true")
    ap.add_argument("--set", nargs="+", metavar="KEY=VALUE")
    ap.add_argument("--published", type=datetime.date.fromisoformat)
    ap.add_argument("--next", type=datetime.date.fromisoformat)
    a = ap.parse_args()
    with open(REGISTRY, encoding="utf-8") as f:
        registry = json.load(f)
    if a.set:
        if not (a.published and a.next):
            ap.error("--set needs --published and --next")
        set_values(registry, a.set, a.published.isoformat(), a.next.isoformat())
    today = datetime.date.today()
    problems = check_places(registry["values"]) + check_due(registry["values"], today)
    if a.live:
        problems += check_live(registry["values"], today)
    for p in problems:
        print("לטיפול: " + p)
    print("נבדקו %d נתונים, %d לטיפול" % (len(registry["values"]), len(problems)))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
