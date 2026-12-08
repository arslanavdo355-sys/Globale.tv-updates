#!/usr/bin/env python3
"""Weekly/after-push SEO check for the download site.

Checks every sitemap URL (status, title, description, canonical), the APK
links and the update feed, then submits all URLs to IndexNow (Bing, Yandex,
Seznam, Naver). Writes a short report to the GitHub job summary. Never
changes any file.
"""
import json, os, re, sys, urllib.request, xml.etree.ElementTree as ET

BASE = "https://arslanavdo355-sys.github.io/Globale.tv-updates/"
HOST = "arslanavdo355-sys.github.io"
KEY = "a2c5094026892bc9428abf7e1cd757cc"
UA = {"User-Agent": "GlobaleSiteCheck/1.0"}
rows, problems = [], []

def get(url, method="GET"):
    req = urllib.request.Request(url, headers=UA, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.status, r.headers, (r.read() if method == "GET" else b"")

sm = ET.fromstring(get(BASE + "sitemap.xml")[2])
ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
urls = [l.text.strip() for l in sm.findall("s:url/s:loc", ns)]

for u in urls:
    try:
        st, _, body = get(u)
        h = body.decode("utf-8", "replace")
        title = re.search(r"<title>(.*?)</title>", h, re.S)
        desc = re.search(r'<meta name="description" content="([^"]*)"', h)
        canon = re.search(r'<link rel="canonical" href="([^"]*)"', h)
        t = title.group(1).strip() if title else ""
        issues = []
        if st != 200: issues.append(f"HTTP {st}")
        if not t: issues.append("no title")
        elif len(t) > 70: issues.append(f"title {len(t)} chars")
        if not desc: issues.append("no description")
        elif len(desc.group(1)) > 170: issues.append(f"description {len(desc.group(1))} chars")
        if not canon: issues.append("no canonical")
        elif canon.group(1) != u: issues.append("canonical differs")
        rows.append((u, "OK" if not issues else ", ".join(issues)))
        if issues: problems.append(u)
    except Exception as e:
        rows.append((u, f"ERROR {e}")); problems.append(u)

apks = {}
for name, url in [("Globale.player APK", BASE + "player/Globale.player.apk"),
                  ("Globale.tv APK (latest release)", "https://github.com/arslanavdo355-sys/Globale.tv-updates/releases/latest/download/Globale.tv.apk")]:
    try:
        st, hd, _ = get(url, "HEAD")
        apks[name] = f"HTTP {st}, {int(hd.get('Content-Length', 0))/1e6:.1f} MB"
        if st != 200: problems.append(name)
    except Exception as e:
        apks[name] = f"ERROR {e}"; problems.append(name)

try:
    v = json.loads(get(BASE + "player/version.json")[2])
    feed = f"{v['versionName']} (code {v['versionCode']})"
except Exception as e:
    feed = f"ERROR {e}"; problems.append("version.json")

indexnow = "skipped"
try:
    data = json.dumps({"host": HOST, "key": KEY, "keyLocation": BASE + KEY + ".txt", "urlList": urls}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=data, method="POST",
                                 headers={**UA, "Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=60) as r:
        indexnow = f"HTTP {r.status}, {len(urls)} URLs submitted"
except urllib.error.HTTPError as e:
    indexnow = f"HTTP {e.code} (202/200 = accepted)"
except Exception as e:
    indexnow = f"ERROR {e}"

out = ["## Site check", "", "| Page | Result |", "|---|---|"]
out += [f"| {u.replace(BASE, '/')} | {r} |" for u, r in rows]
out += ["", "## Downloads"] + [f"- {k}: {v}" for k, v in apks.items()]
out += [f"- Globale.player update feed: {feed}", "", f"## IndexNow\n{indexnow}", "",
        f"**{'All good' if not problems else str(len(problems)) + ' problem(s)'}**"]
report = "\n".join(out)
print(report)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a").write(report + "\n")
sys.exit(1 if problems else 0)
