#!/usr/bin/env python3
"""Link checker for the site.

Internal: every local href/src must exist, sitemap URLs must exist, and absolute
links to our own domain are resolved to files like any other local link.

External: every http(s) link to another domain is requested live (HEAD, then a
small GET range) and reported as OK, BROKEN, BLOCKED (the host refuses bots:
401/403/405/406/429/999) or ERROR (DNS/TLS/timeout: unverified, not proof of a
broken link). Results are cached so a re-run only checks what is stale.

Usage:
  python3 scripts/check-links.py               # the publish gate: internal links only
  python3 scripts/check-links.py --external    # separate daily report: internal + external
  python3 scripts/check-links.py --strict      # BLOCKED/UNVERIFIED also fail the run
  python3 scripts/check-links.py --external --jobs 24 --cache /tmp/lc.json --max-age 7

Only 404, 410 and real 5xx answers count as broken. A host that refuses non-browser
clients (401/403/405/406/429/999) or a network/SSL failure is reported, never failed.
"""
import argparse, glob, json, os, re, shutil, socket, ssl, subprocess, sys, threading, time
import urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://accounting-capsule.github.io"
SELF_HOSTS = {"accounting-capsule.github.io", "www.accounting-capsule.github.io"}
UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/122.0 Safari/537.36")
BLOCKED_CODES = {401, 403, 405, 406, 429, 999}
# only these are real breakage: a missing page or a broken server
BROKEN_CODES = {404, 410}

ap = argparse.ArgumentParser()
ap.add_argument("--external", action="store_true",
                help="also check external links live (separate daily report; not the publish gate)")
ap.add_argument("--offline", action="store_true", help="internal links only (default)")
ap.add_argument("--strict", action="store_true", help="treat BLOCKED/ERROR as failures")
ap.add_argument("--jobs", type=int, default=16)
ap.add_argument("--cache", default="/tmp/check-links-cache.json")
ap.add_argument("--max-age", type=float, default=7.0, help="cache age in days")
ap.add_argument("--timeout", type=float, default=20.0)
args = ap.parse_args()

pages = [p for p in glob.glob(ROOT + "/**/*.html", recursive=True)
         if "/_" not in p.replace(ROOT, "") and "/node_modules/" not in p]
bad, checked = [], 0
external = {}  # url -> set of pages


def exists(path):
    return os.path.isfile(path) or os.path.isfile(os.path.join(path, "index.html"))


def local_path(page, u):
    path = unquote(urlsplit(u).path)
    if not path:
        return None
    if path.startswith("/"):
        return ROOT + path
    return os.path.normpath(os.path.join(os.path.dirname(page), path))


for p in pages:
    s = open(p, encoding="utf-8", errors="ignore").read()
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    for m in re.finditer(r'\b(?:href|src)="([^"]*)"', s):
        u = m.group(1).strip()
        if not u or "+" in u or re.match(r"(mailto:|tel:|sms:|data:|javascript:|//|#|\{\{|\{%)", u):
            continue
        if re.match(r"https?://", u):
            host = urlsplit(u).netloc.lower()
            if host in SELF_HOSTS:  # our own absolute link: check it as a file
                t = local_path(p, u)
                if t:
                    checked += 1
                    if not exists(t):
                        bad.append((os.path.relpath(p, ROOT), u))
                continue
            external.setdefault(u, set()).add(os.path.relpath(p, ROOT))
            continue
        t = local_path(p, u)
        if not t:
            continue
        checked += 1
        if not exists(t):
            bad.append((os.path.relpath(p, ROOT), u))

rel = os.path.join(ROOT, "_data", "related.json")
if os.path.exists(rel):
    for k, v in json.load(open(rel, encoding="utf-8")).items():
        for a in v.get("a", []):
            checked += 1
            if not exists(ROOT + "/articles/" + a[0] + ".html"):
                bad.append(("_data/related.json", a[0]))
        for t in v.get("t", []):
            checked += 1
            if not exists(ROOT + "/" + t[0]):
                bad.append(("_data/related.json", t[0]))

sm = open(ROOT + "/sitemap.xml", encoding="utf-8").read()
for loc in re.findall(r"<loc>([^<]+)</loc>", sm):
    if loc.startswith(SITE):
        checked += 1
        t = local_path(ROOT, loc)
        if not t or not exists(t):
            bad.append(("sitemap.xml", loc))

ext_broken, ext_blocked, ext_error = [], [], []

if args.external and not args.offline and external:
    cache = {}
    if os.path.exists(args.cache):
        try:
            cache = json.load(open(args.cache, encoding="utf-8"))
        except Exception:
            cache = {}
    lock = threading.Lock()
    ctx = ssl.create_default_context()
    ctx_loose = ssl.create_default_context()
    ctx_loose.check_hostname = False
    ctx_loose.verify_mode = ssl.CERT_NONE

    socket.setdefaulttimeout(args.timeout)

    def probe(url):
        """Probe with a hard wall-clock cap, so one dead host cannot stall the run."""
        box = {}

        def run():
            box['r'] = _probe(url)

        t = threading.Thread(target=run, daemon=True)
        t.start()
        t.join(args.timeout * 2 + 5)
        return box.get('r', ('ERROR', 0, 'no answer (host not responding)'))

    def _probe(url):
        """Return (kind, code, note). kind in {OK, BROKEN, BLOCKED, ERROR}."""
        last = 'network error'
        # non-ASCII paths (Arabic file names) must be percent-encoded before the request
        safe = "/:?&=#%+,;@!$'()*[]~"
        url = urllib.parse.quote(url, safe=safe)
        for attempt in range(2):
            for method in ("HEAD", "GET"):
                for context in (ctx, ctx_loose):
                    req = urllib.request.Request(url, method=method, headers={
                        "User-Agent": UA, "Accept": "*/*",
                        "Accept-Language": "en,ar;q=0.8",
                    })
                    if method == "GET":
                        req.add_header("Range", "bytes=0-2048")
                    try:
                        with urllib.request.urlopen(req, timeout=args.timeout, context=context) as r:
                            return ("OK", r.status, "")
                    except urllib.error.HTTPError as e:
                        code = e.code
                        if method == "HEAD":
                            continue  # hosts answer HEAD badly (405/406/500): always confirm with GET
                        if code in BLOCKED_CODES:
                            return ("BLOCKED", code, "host refuses non-browser clients")
                        if code in BROKEN_CODES or 500 <= code < 600:
                            return ("BROKEN", code, "")
                        if code >= 400:
                            return ("BLOCKED", code, "unexpected refusal")
                        return ("OK", code, "")
                    except ssl.SSLError as e:
                        continue  # retry with the loose context
                    except Exception as e:
                        last = type(e).__name__
                        continue
            time.sleep(1.0 + attempt)
        return ("ERROR", 0, last)

    todo = []
    for u in external:
        c = cache.get(u)
        if c and time.time() - c.get("t", 0) < args.max_age * 86400:
            kind, code, note = c["kind"], c["code"], c.get("note", "")
        else:
            todo.append(u)
            continue
        if kind == "BROKEN":
            ext_broken.append((u, code, sorted(external[u])))
        elif kind == "BLOCKED":
            ext_blocked.append((u, code, sorted(external[u])))
        elif kind == "ERROR":
            ext_error.append((u, code, sorted(external[u])))

    if todo:
        print(f"checking {len(todo)} external links live ({len(external) - len(todo)} from cache)...",
              file=sys.stderr)

        def work(u):
            kind, code, note = probe(u)
            with lock:
                cache[u] = {"kind": kind, "code": code, "note": note, "t": time.time()}
                if kind == "BROKEN":
                    ext_broken.append((u, code, sorted(external[u])))
                elif kind == "BLOCKED":
                    ext_blocked.append((u, code, sorted(external[u])))
                elif kind == "ERROR":
                    ext_error.append((u, code, sorted(external[u])))
                json.dump(cache, open(args.cache, "w", encoding="utf-8"))
            return kind

        with ThreadPoolExecutor(max_workers=args.jobs) as pool:
            list(pool.map(work, todo))

    # A single bad answer is not proof: re-probe anything reported broken before
    # calling it broken (shops and CDNs rate-limit bots and answer 5xx/404 for a moment).
    if ext_broken:
        time.sleep(3)
        still = []
        for u, code, where in ext_broken:
            kind, code2, note2 = probe(u)
            with lock:
                cache[u] = {"kind": kind, "code": code2, "note": note2, "t": time.time()}
                json.dump(cache, open(args.cache, "w", encoding="utf-8"))
            if kind == "BROKEN":
                still.append((u, code2, where))
            elif kind == "BLOCKED":
                ext_blocked.append((u, code2, where))
            elif kind == "ERROR":
                ext_error.append((u, code2, where))
        ext_broken[:] = still

    # Second opinion with curl when it is available: some hosts (marketplaces) answer
    # urllib with a fake 404 while serving the page normally to a real client.
    if ext_broken and shutil.which("curl"):
        still = []
        for u, code, where in ext_broken:
            r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-L", "-A", UA,
                                "--max-time", str(int(args.timeout)),
                                "-w", "%{http_code}", u],
                               capture_output=True, text=True)
            c = (r.stdout or "").strip()
            if c.isdigit() and 200 <= int(c) < 400:
                with lock:
                    cache[u] = {"kind": "OK", "code": int(c), "note": "curl-confirmed",
                                "t": time.time()}
                    json.dump(cache, open(args.cache, "w", encoding="utf-8"))
                continue
            if c.isdigit() and int(c) in BLOCKED_CODES:
                with lock:
                    cache[u] = {"kind": "BLOCKED", "code": int(c), "note": "curl", "t": time.time()}
                ext_blocked.append((u, int(c), where))
                continue
            if c.isdigit() and int(c) >= 400:
                still.append((u, int(c), where))
                continue
            still.append((u, code, where))
        ext_broken[:] = still

for f, u in bad[:100]:
    print("BROKEN-INTERNAL", f, u)
for u, code, where in sorted(ext_broken):
    print(f"BROKEN-EXTERNAL {code} {u}  <- {', '.join(where[:3])}"
          + (f" (+{len(where) - 3} more pages)" if len(where) > 3 else ""))
for u, code, where in sorted(ext_blocked):
    print(f"BLOCKED {code} {u}  <- {', '.join(where[:2])}")
for u, code, where in sorted(ext_error):
    print(f"UNVERIFIED {code or 'net'} {u}  <- {', '.join(where[:2])}")

ext_checked = len(external) if (args.external and not args.offline) else 0
fail = bool(bad) or (args.external and not args.offline and bool(ext_broken))
fail = fail or (args.strict and (bool(ext_blocked) or bool(ext_error)))
print(f"checked {checked} internal links in {len(pages)} pages; broken internal: {len(bad)}"
      + (f" | external links: {ext_checked} unique, broken: {len(ext_broken)},"
         f" blocked-by-host: {len(ext_blocked)}, unverified: {len(ext_error)}"
         if ext_checked else " | external: not checked (use --external for the separate report)"))
sys.exit(1 if fail else 0)
