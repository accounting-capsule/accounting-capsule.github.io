#!/usr/bin/env python3
"""Offline internal link checker: every local href/src must exist; sitemap URLs must exist."""
import os, re, sys, glob
from urllib.parse import urlsplit, unquote
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://accounting-capsule.github.io"
pages = [p for p in glob.glob(ROOT + "/**/*.html", recursive=True)
         if "/_" not in p.replace(ROOT, "") and "/node_modules/" not in p]
bad, checked = [], 0
def exists(path):
    return os.path.isfile(path) or os.path.isfile(os.path.join(path, "index.html"))
for p in pages:
    s = open(p, encoding="utf-8", errors="ignore").read()
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    for m in re.finditer(r'\b(?:href|src)="([^"]*)"', s):
        u = m.group(1).strip()
        if not u or "+" in u or re.match(r"(https?:|mailto:|tel:|sms:|data:|javascript:|//|#|\{\{|\{%)", u):
            continue
        path = unquote(urlsplit(u).path)
        if not path: continue
        t = ROOT + path if path.startswith("/") else os.path.normpath(os.path.join(os.path.dirname(p), path))
        checked += 1
        if not exists(t):
            bad.append((os.path.relpath(p, ROOT), u))
import json
rel = os.path.join(ROOT, '_data', 'related.json')
if os.path.exists(rel):
    for k, v in json.load(open(rel, encoding='utf-8')).items():
        for a in v.get('a', []):
            checked += 1
            if not exists(ROOT + '/articles/' + a[0] + '.html'): bad.append(('_data/related.json', a[0]))
        for t in v.get('t', []):
            checked += 1
            if not exists(ROOT + '/' + t[0]): bad.append(('_data/related.json', t[0]))
sm = open(ROOT + "/sitemap.xml", encoding="utf-8").read()
for loc in re.findall(r"<loc>([^<]+)</loc>", sm):
    if loc.startswith(SITE):
        checked += 1
        path = unquote(urlsplit(loc).path)
        if not exists(ROOT + path):
            bad.append(("sitemap.xml", loc))
for f, u in bad[:100]:
    print("BROKEN", f, u)
print(f"checked {checked} links in {len(pages)} pages; broken: {len(bad)}")
sys.exit(1 if bad else 0)
