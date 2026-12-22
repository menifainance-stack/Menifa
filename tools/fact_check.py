#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fail when a blog article adds a factual sentence that nobody checked.

For every blog/*.html changed since --base, each new sentence that carries a
number or an obligation ("הבנק דורש", "פטור"...) must be covered by a claim in
docs/seo/fact-checks/<article file name without .html>.json. The record format
and the source rules are in docs/seo/fact-checks/README.md.

The tool checks that the record exists and meets the rules. It does not open
the sources: whoever writes the record reads them.

  python3 tools/fact_check.py --base origin/main   # what a PR changes
  python3 tools/fact_check.py blog/X.html          # the whole article
"""

import argparse
import datetime as dt
import html
import json
import os
import re
import subprocess
import sys
from urllib.parse import urlparse

_TOOLS = os.path.dirname(os.path.abspath(__file__))
if _TOOLS not in sys.path:
    sys.path.insert(0, _TOOLS)

from site_url import redirect_map  # noqa: E402

ROOT = os.path.dirname(_TOOLS)
RECORDS = os.path.join("docs", "seo", "fact-checks")
OFFICIAL = ("boi.org.il", "boi.gov.il", "gov.il", "knesset.gov.il", "muni.il")
FORBIDDEN = ("kolzchut.org.il", "wikipedia.org", "menifa.org")
SOURCED = {"market", "regulation", "practice"}
NOTED = {"calculation", "advice", "tamir"}
MAX_AGE = {"market": 45, "regulation": 365, "practice": 730}
CREDIT = "\u2020"
RISKY = re.compile(
    r"\d|חייב|מחויב|אסור|דורש|נדרש|דרוש|לפי החוק|קובע|נקבע|פטור|זכאי|ערבות|תמיד|אף פעם")


def clean(text):
    text = html.unescape(re.sub(r"<[^>]+>", "", text))
    text = re.sub("[\u200e\u200f\u2066-\u2069]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def _faq_answers(node):
    if isinstance(node, list):
        for item in node:
            yield from _faq_answers(item)
    elif isinstance(node, dict):
        if node.get("@type") == "Question":
            yield (node.get("acceptedAnswer") or {}).get("text", "")
        for value in node.values():
            yield from _faq_answers(value)


def blocks(page):
    """Text blocks a reader or Google sees, without shared page furniture."""
    out = re.findall(r"<title>(.*?)</title>", page, re.S)
    out += re.findall(r'<meta name="description" content="([^"]*)"', page)
    for raw in re.findall(
            r'<script type="application/ld\+json">(.*?)</script>', page, re.S):
        try:
            out += _faq_answers(json.loads(raw))
        except json.JSONDecodeError:
            raise ValueError("invalid JSON-LD")
    out += re.findall(r"<h1[^>]*>(.*?)</h1>", page, re.S)
    match = re.search(r"<article\b[^>]*>(.*?)</article>", page, re.S)
    if not match:
        raise ValueError("no <article>")
    body = match.group(1).split("<h2>מאמרים נוספים")[0]
    body = re.split(r'<div class="card author-card"', body)[0]
    body = re.sub(r"<(script|style)\b.*?</\1>", "", body, flags=re.S)
    body = re.sub(r'<ul class="related-reads">.*?</ul>', "", body, flags=re.S)
    # The daily data run owns this box and verifies it separately.
    body = re.sub(r"<p\b[^>]*>\s*<b\b[^>]*>נתוני ריבית עדכניים.*?</p>", "",
                  body, flags=re.S)
    # A source credit in parentheses, (<a href="https...">x</a>, ...), is not a claim
    # itself, but the sentence it closes always is one.
    body = re.sub(r'\s*\(<a [^>]*href="https?://[^>]*>[^<]*</a>'
                  r'(?:, <a [^>]*href="https?://[^>]*>[^<]*</a>)*\)', CREDIT, body,
                  flags=re.S)
    out += re.split(r"</?(?:p|h\d|li|ul|ol|td|th|tr|div|summary|details|table)\b[^>]*>",
                    body)
    return [text for text in map(clean, out) if text]


def sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.?!])\s+", text) if s.strip()]


def host_is(url, domains):
    host = (urlparse(url).hostname or "").lower()
    return any(host == d or host.endswith("." + d) for d in domains)


def site_name(url):
    """Two pages of one site are one source."""
    parts = (urlparse(url).hostname or "").lower().split(".")
    return ".".join(parts[-3:] if parts[-2:-1] in (["co"], ["org"], ["gov"], ["muni"])
                    else parts[-2:])


def check_claim(claim, today):
    errors = []
    kind = claim.get("kind")
    if claim.get("verdict") != "verified":
        errors.append("verdict is %r: fix or remove the sentence" % claim.get("verdict"))
    if kind in NOTED:
        if not claim.get("note"):
            errors.append("kind %s needs a note" % kind)
        return errors
    if kind not in SOURCED:
        return errors + ["unknown kind %r" % kind]
    sources = claim.get("sources") or []
    newest = None
    for source in sources:
        url = source.get("url", "")
        if not url.startswith("https://") or host_is(url, FORBIDDEN):
            errors.append("source not allowed: %s" % url)
        if len(source.get("quote", "")) < 15:
            errors.append("no quote from %s" % url)
        if source.get("published") is None:  # undated page
            continue
        try:
            date = dt.date.fromisoformat(source["published"])
        except ValueError:
            errors.append("bad publication date for %s" % url)
            continue
        if date > today:
            errors.append("publication date in the future: %s" % url)
        newest = max(newest or date, date)
    official = any(host_is(s.get("url", ""), OFFICIAL) or s.get("official_document")
                   for s in sources)
    if not official and len({site_name(s.get("url", "")) for s in sources}) < 2:
        errors.append("needs one official source or two different sites")
    if not newest:
        errors.append("needs at least one dated source")
    elif (today - newest).days > MAX_AGE[kind] and not claim.get("still_valid"):
        errors.append("newest source is from %s: add still_valid (how you know "
                      "it still holds)" % newest)
    return errors


def check_page(page, record, old_page="", today=None):
    today = today or dt.date.today()
    errors = []
    claims = record.get("claims", [])
    for claim in claims:
        for error in check_claim(claim, today):
            errors.append("claim «%s»: %s" % (claim.get("text", "")[:70], error))
    known = set()
    if old_page:
        known = {s for block in blocks(old_page) for s in sentences(block)}
    spans = sorted((clean(c.get("text", "")) for c in claims), key=len, reverse=True)
    pieces = sorted({s.rstrip(".") for span in spans for s in sentences(span)},
                    key=len, reverse=True)
    used = set()
    reported = set()
    for block in blocks(page):
        # A question claims nothing; its answer is checked.
        fresh = [s for s in sentences(block)
                 if s not in known and not s.endswith("?")]
        block = block.replace(CREDIT, "")
        for span in spans:
            if span and span in block:
                used.add(span)
        for sentence in fresh:
            whole = rest = sentence.replace(CREDIT, "")
            for piece in pieces:
                rest = rest.replace(piece, " ")
            uncredited = CREDIT in sentence and rest == whole
            if (RISKY.search(rest) or uncredited) and whole not in reported:
                reported.add(whole)
                errors.append("not checked: «%s»" % whole)
    for span in spans:
        if span not in used:
            errors.append("claim is no longer in the article: «%s»" % span[:70])
    return errors


def git(*args):
    return subprocess.run(["git", "-c", "core.quotepath=off", *args], cwd=ROOT,
                          capture_output=True, text=True)


def changed_pages(base):
    """{path: text on base ('' for a new article)}, renames followed."""
    merge_base = git("merge-base", base, "HEAD")
    if merge_base.returncode:
        sys.exit("fact check: cannot compare with %s: %s" % (base, merge_base.stderr))
    start = merge_base.stdout.strip()
    diff = git("diff", "--name-status", "-M", "-z", "--diff-filter=AMR", start,
               "--", "blog").stdout.split("\0")
    pages = {}
    while diff and diff[0]:
        status, old = diff.pop(0), diff.pop(0)
        new = diff.pop(0) if status[0] == "R" else old
        pages[new] = "" if status == "A" else git("show", "%s:%s" % (start, old)).stdout
    return pages


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pages", nargs="*", help="check these articles in full")
    parser.add_argument("--base", help="check only what changed since this ref")
    args = parser.parse_args(argv)
    if bool(args.pages) == bool(args.base):
        parser.error("give article paths or --base")
    pages = changed_pages(args.base) if args.base else {
        os.path.relpath(os.path.abspath(p), ROOT): "" for p in args.pages}
    dead = redirect_map(ROOT)
    failed = checked = 0
    for path in sorted(pages):
        name = os.path.basename(path)
        if not name.endswith(".html") or name == "index.html" or "/blog/" + name in dead:
            continue
        checked += 1
        with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
            page = fh.read()
        record_path = os.path.join(ROOT, RECORDS, name[:-5] + ".json")
        record = {}
        if os.path.isfile(record_path):
            with open(record_path, encoding="utf-8") as fh:
                record = json.load(fh)
        try:
            errors = check_page(page, record, pages[path])
        except ValueError as exc:
            errors = [str(exc)]
        if errors:
            failed += 1
            print("FAIL %s" % path)
            for error in errors:
                print("  - %s" % error)
    print("%s fact check: %d of %d article(s) need work"
          % ("FAIL" if failed else "OK", failed, checked))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
