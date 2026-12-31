#!/usr/bin/env python3
"""Bring back the design menifa.org had before "זהב ביום" and keep everything written since.

Run it on a branch, on top of a fresh main:  python3 tools/restore_previous_design.py
The old look is in the git history, one commit before the swap. For each page only the design change
is taken back, tag by tag, so later texts, numbers and articles stay. Nothing is committed here.
"""
import re
import subprocess
import sys
import tempfile

CSS = "assets/gold-day.css"


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, check=True).stdout


def merge(now, swapped, before):
    """Three-way merge with one tag per line. Returns the page, or None if the same tag changed twice."""
    names = []
    for b in (now, swapped, before):
        with tempfile.NamedTemporaryFile(delete=False) as t:
            t.write(b.replace(b"\n", b"\x01").replace(b">", b">\n"))
            names.append(t.name)
    r = subprocess.run(["git", "merge-file", "-p", *names], capture_output=True)
    return r.stdout.replace(b">\n", b">").replace(b"\x01", b"\n") if r.returncode == 0 else None


def undress(s, sample):
    """Pages added after the swap have no older version: take the design layer off."""
    fonts = "".join(dict.fromkeys(re.findall(r'<link[^>]*fonts\.googleapis\.com/css2[^>]*>', sample)))
    s = s.replace('data-palette="goldday"', 'data-palette="privatebank"').replace("fx-refined light gd", "fx-refined")
    s = s.replace('setAttribute("data-palette","goldday")', 'setAttribute("data-palette","privatebank")')
    s = s.replace('name="theme-color" content="#15120c"', 'name="theme-color" content="#070F1C"').replace("albar-dark.png", "albar.png")
    s = re.sub(r'<(?:link|script)[^>]*gold-day\.(?:css|js)"[^>]*>(?:</script>)?', "", s)
    s = re.sub(r'<link[^>]*fonts\.googleapis\.com/css2\?family=Assistant[^>]*>', "", s)
    s = s.replace("</head>", re.sub(r"<noscript>|</noscript>", "", fonts) + "</head>", 1)
    s = re.sub(r'<span class="gd-coin.*?</span>', "", s, count=1, flags=re.S)
    s = re.sub(r"<h1><b>([^<:]{3,40}:)</b> ", r"<h1>\1 ", s, count=1)
    m = re.search(r'(?:<div class="ticker.*?</div></div>\s*)?<header class="site-head">.*?</header>\s*(?=<section class="sec bg-hero)', s, re.S)
    if m:  # the header goes back inside the first section
        s = s[: m.start()] + s[m.end():]
        s = re.sub(r'(<section class="sec bg-hero[^>]*>(?:<div class="layer".*?</div></div>)?)', lambda x: x.group(1) + m.group(0), s, count=1, flags=re.S)
    return s


def main():
    swap = sys.argv[1] if len(sys.argv) > 1 else git("log", "--diff-filter=A", "--format=%H", "-1", "--", CSS).decode().strip()
    before = sys.argv[2] if len(sys.argv) > 2 else swap + "^"
    old = set(git("ls-tree", "-r", "-z", "--name-only", before).decode().split("\0"))
    sample = git("show", f"{before}:mihzur-mashkanta.html").decode()
    done, new, peeled, stuck = 0, [], [], []
    for path in git("ls-files", "-z", "*.html").decode().split("\0")[:-1]:
        with open(path, "rb") as f:
            now = f.read()
        if b"gold-day.css" not in now:
            continue
        if path in old:
            out = merge(now, git("show", f"{swap}:{path}"), git("show", f"{before}:{path}"))
            if out is None and path == "index.html":
                stuck.append(path)
                continue
            if out is None:  # the design and a later text sit in the same tag
                out = undress(now.decode(), sample).encode()
                peeled.append(path)
        else:
            out = undress(now.decode(), sample).encode()
            new.append(path)
        with open(path, "wb") as f:
            f.write(out)
        done += 1
    print(f"restored {done}, of them added after the swap: {new}")
    print(f"look at these once, text and design changed in the same tag: {peeled}")
    print(f"not restored, merge by hand: {stuck}")
    return 1 if stuck else 0


if __name__ == "__main__":
    sys.exit(main())
