#!/usr/bin/env python3
"""תפריט "שירותים" מציג רק את השירותים. שאר הדפים עוברים לתפריט "מדריכים".

אפשר להריץ שוב: דף שכבר טופל נשאר כמו שהוא. שימוש: python3 tools/split_services_menu.py
"""
import re
import subprocess

SERVICES = {
    "mashkanta-dira-rishona.html", "mashkanta-yad-shniya.html", "mihzur-mashkanta.html",
    "ihud-halvaot-lemashkanta.html", "hashvaat-hatzaot-mashkanta.html", "masurvei-bankim.html",
    "ishur-ekroni.html", "mashkanta-kablan.html", "mashkanta-bneiya-atzmit.html",
}
TITLE = "מדריכים"
DESKTOP = re.compile(r'(<div class="nav-dd">(<button[^>]*>)שירותים(.*?</button>)<div class="menu">)(.*?)(</div></div>)', re.S)
MOBILE = re.compile(r'(<p class="lbl-sm"[^>]*>)שירותים(</p><div class="sub">)(.*?)(</div>)', re.S)
LINK = re.compile(r'<a [^>]*href="([^"]+)"[^>]*>.*?</a>', re.S)


def split(links):
    services, guides = [], []
    for m in LINK.finditer(links):
        page = m[1].split("#")[0].split("/")[-1]
        (services if page in SERVICES else guides).append(m[0])
    return "".join(services), "".join(guides)


def desktop(m):
    services, guides = split(m[4])
    if not guides:
        return m[0]
    return (f'{m[1]}{services}{m[5]}<div class="nav-dd">{m[2]}{TITLE}{m[3]}'
            f'<div class="menu">{guides}{m[5]}')


def mobile(m):
    services, guides = split(m[3])
    if not guides:
        return m[0]
    return f'{m[1]}שירותים{m[2]}{services}{m[4]}{m[1]}{TITLE}{m[2]}{guides}{m[4]}'


files = subprocess.check_output(["git", "ls-files", "-z", "*.html"]).decode().split("\0")[:-1]
changed = 0
for path in files:
    with open(path, encoding="utf-8", newline="") as f:
        old = f.read()
    new = MOBILE.sub(mobile, DESKTOP.sub(desktop, old, count=1), count=1)
    if new != old:
        changed += 1
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(new)
print(f"עודכנו {changed} דפים")
