#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests for tools/fact_check.py:  python3 tools/test_fact_check.py"""

import datetime as dt
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fact_check import check_page  # noqa: E402

TODAY = dt.date(2026, 12, 22)
CLAIM = "הבנק דורש ערבות על יתרת המשכנתא"


def page(body):
    return "<title>כותרת</title><article>%s</article>" % body


def source(url, published="2026-11-01"):
    return {"url": url, "published": published, "quote": "ציטוט מלא מתוך המקור"}


def record(*sources, **extra):
    return {"claims": [dict({"text": CLAIM, "kind": "practice",
                             "verdict": "verified", "sources": list(sources)}, **extra)]}


def run(body, rec=None, old=""):
    return check_page(page(body), rec or {}, page(old) if old else "", TODAY)


A, B = source("https://www.globes.co.il/a"), source("https://www.ynet.co.il/b")


class FactCheck(unittest.TestCase):
    def test_unrecorded_claim_fails(self):
        self.assertTrue(run("<p>%s.</p>" % CLAIM))
        self.assertTrue(run("<p>הריבית היא 4.75%.</p>"))

    def test_plain_text_and_questions_pass(self):
        self.assertEqual(run("<p>מתחילים מוקדם. כמה עולה ב-2026?</p>"), [])

    def test_credited_sentence_needs_a_record_even_without_a_number(self):
        self.assertTrue(run('<p>השווי שמרני (<a href="https://x.co.il/1">מקור</a>).</p>'))

    def test_single_press_source_fails_two_sites_pass(self):
        body = "<p>%s.</p>" % CLAIM
        self.assertTrue(run(body, record(A)))
        self.assertTrue(run(body, record(A, source("https://en.globes.co.il/c"))))
        self.assertEqual(run(body, record(A, B)), [])

    def test_single_official_source_passes(self):
        rec = record(source("https://www.boi.org.il/x"))
        self.assertEqual(run("<p>%s.</p>" % CLAIM, rec), [])

    def test_lookalike_and_forbidden_hosts_fail(self):
        for url in ("https://boi.org.il.example.com/", "https://www.kolzchut.org.il/x"):
            self.assertTrue(run("<p>%s.</p>" % CLAIM, record(source(url))))

    def test_old_source_needs_still_valid(self):
        old = [source("https://www.globes.co.il/a", "2019-12-02"),
               source("https://www.ynet.co.il/b", "2020-01-01")]
        body = "<p>%s.</p>" % CLAIM
        self.assertTrue(run(body, record(*old)))
        self.assertEqual(run(body, record(*old, still_valid="אומת מול הבנק")), [])

    def test_bad_verdict_fails(self):
        self.assertTrue(run("<p>%s.</p>" % CLAIM, record(A, B, verdict="contradicted")))

    def test_claim_does_not_cover_an_extra_number(self):
        self.assertTrue(run("<p>%s ועוד 10%%.</p>" % CLAIM, record(A, B)))

    def test_only_new_sentences_are_checked(self):
        old = "<p>הריבית היא 4.75%.</p>"
        self.assertEqual(run(old, old=old), [])
        self.assertTrue(run("<p>הריבית היא 4.50%.</p>", old=old))

    def test_rate_box_is_left_to_the_daily_run(self):
        self.assertEqual(run("<p><b>נתוני ריבית עדכניים:</b> פריים 4.75%</p>"), [])

    def test_stale_record_fails(self):
        self.assertTrue(run("<p>טקסט אחר.</p>", record(A, B)))


if __name__ == "__main__":
    unittest.main()
