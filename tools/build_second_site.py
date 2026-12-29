#!/usr/bin/env python3
"""Build the second site (gold-day design, its own domain) into a folder ready for static hosting.

  python3 tools/build_second_site.py --host example.co.il --out dist

menifa.org is not touched. In the output:
- every page is noindex (meta + _headers), has no canonical, and there is no sitemap/RSS/llms,
  so Google keeps showing menifa.org only.
- links between pages stay on the new domain.
- lead forms send from the new domain to the same Make webhook, and `page` starts with the domain,
  so Tamir sees which site the lead came from. Field names do not change.
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {'studio', 'api', 'docs', 'tools', 'tests', 'mockups', 'social', 'q', '.github', '.claude'}
SKIP_FILES = re.compile(r'^(preview.*|mockups|index-v2)\.html$|\.(md|csv|xml|txt)$|^(CNAME|vercel\.json|middleware\.js|\.gitignore|1\.jpeg)$')
NOINDEX = '<meta name="robots" content="noindex, follow">'
LIVE = r"/(^|\.)menifa\.org$/i.test(location.hostname)"
PAGE = "data.page = location.pathname;"


def page(html):
    html = re.sub(r'\s*<link\b[^>]*rel="(?:canonical|alternate)"[^>]*>', '', html)
    html = re.sub(r'<meta\b[^>]*name="(?:robots|googlebot)"[^>]*>', '', html)
    html = re.sub(r'(<head[^>]*>)', lambda m: m[1] + NOINDEX, html, count=1)
    return re.sub(r'(<a\b[^>]*\bhref=")https://menifa\.org(?=["/#?])/?', r'\1/', html)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--host', required=True)
    ap.add_argument('--out', default='dist')
    a = ap.parse_args()
    if not re.fullmatch(r'[a-z0-9-]+(\.[a-z0-9-]+)+', a.host) or a.host.endswith('menifa.org'):
        sys.exit('host must be the new domain, e.g. example.co.il')
    out = Path(a.out).resolve()
    if out == ROOT or ROOT.is_relative_to(out):
        sys.exit('--out must be a separate folder')
    if out.exists():
        if not (out / '.second-site').exists():
            sys.exit(f'{out} exists and was not created by this script')
        shutil.rmtree(out)
    out.mkdir(parents=True)
    (out / '.second-site').touch()

    # tracked files only, so local leftovers never get published
    pages = 0
    for name in subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0'):
        rel = Path(name)
        if not name or rel.parts[0] in SKIP_DIRS or (len(rel.parts) == 1 and SKIP_FILES.search(name)) \
                or re.match(r'blog/art-', name):  # dead stubs, covered by _redirects
            continue
        dst = out / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        if rel.suffix == '.html':
            dst.write_text(page((ROOT / rel).read_text('utf-8')), 'utf-8')
            pages += 1
        else:
            shutil.copyfile(ROOT / rel, dst)

    js = out / 'assets/site.js'
    s = js.read_text('utf-8')
    if s.count(LIVE) != 1 or s.count(PAGE) != 1:
        sys.exit('assets/site.js changed: update LIVE/PAGE in this script')
    host = re.escape(a.host).replace(r'\-', '-')
    s = s.replace(LIVE, rf"/^(www\.)?{host}$/i.test(location.hostname)")
    s = s.replace(PAGE, f"data.page = '{a.host}' + location.pathname;")
    js.write_text(s, 'utf-8')

    (out / 'robots.txt').write_text('User-agent: *\nAllow: /\n')  # must stay crawlable, otherwise noindex is never seen
    (out / '_headers').write_text('/*\n  X-Robots-Tag: noindex, follow\n  X-Content-Type-Options: nosniff\n')
    reds = json.loads((ROOT / 'vercel.json').read_text('utf-8')).get('redirects', [])
    (out / '_redirects').write_text(''.join(
        f"{r['source']} {r['destination'].replace('https://menifa.org', '')} 301\n"
        for r in reds if not re.search(r'[:(*]', r['source'].replace('https://', '')) and not r.get('has')), 'utf-8')
    print(f'{pages} pages -> {out}')


if __name__ == '__main__':
    main()
