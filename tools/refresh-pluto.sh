#!/usr/bin/env bash
# refresh-pluto.sh — regenerate pluto.js from Pluto's US channel catalogue.
#
# Why this exists: the Worker's egress geolocates to the UK, so its
# /pluto/channels returns the 194-channel UK line-up. This throws away
# the per-request stitch URLs (which need a JWT anyway) and keeps only
# {id, name, category} — 477 rows. Streams still go through the Worker
# at /pluto/proxy?id=<channelId>.
#
# Run from a US IP (this machine). Usage:
#   tools/refresh-pluto.sh            # refresh + bump the cache-buster
#   tools/refresh-pluto.sh --check    # report only, write nothing
set -euo pipefail
cd "$(dirname "$0")/.."

CHECK=0
[ "${1:-}" = "--check" ] && CHECK=1

python3 - "$CHECK" <<'PY'
import json, re, sys, urllib.request
from pathlib import Path

check = sys.argv[1] == "1"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15"}
url = "https://api.pluto.tv/v2/channels?limit=1000"
req = urllib.request.Request(url, headers=UA)
rows = json.load(urllib.request.urlopen(req, timeout=60))

out = []
for c in rows:
    urls = (c.get("stitched") or {}).get("urls") or []
    hls = [u for u in urls if u.get("type") == "hls"]
    if not hls:
        continue
    out.append({"id": c["_id"], "name": c["name"], "category": c.get("category") or "Other"})

if not out:
    sys.exit("no channels returned — is this machine on a US IP?")

cats = {}
for r in out:
    cats[r["category"]] = cats.get(r["category"], 0) + 1

old = Path("pluto.js").read_text(encoding="utf-8") if Path("pluto.js").exists() else ""
old_rows = re.search(r"window\.PLUTO_CHANNELS = (\[.*\]);", old, re.S)
old_n = len(json.loads(old_rows.group(1))) if old_rows else 0

print(f"pluto: {len(out)} channels, {len(cats)} categories (was {old_n})")
print("  " + "  ".join(f"{k} {v}" for k, v in sorted(cats.items(), key=lambda x: -x[1])[:8]))

if check:
    sys.exit(0)

header = (
    "// Pluto TV — US live channel line-up (id + name + category only).\n"
    "// Regenerate with: tools/refresh-pluto.sh  (needs a US IP; the Worker's\n"
    "// egress is UK-geolocated, so its catalogue endpoint returns the UK list).\n"
    "// Streams go through the Worker at /pluto/proxy?id=<channelId>.\n"
)
body = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
Path("pluto.js").write_text(header + "window.PLUTO_CHANNELS = " + body + ";\n", encoding="utf-8")

# bump ?v=N on the pluto.js <script> tag so GitHub Pages' 10-min cache can't
# serve the old list (same trick as channels.js).
html = Path("index.html").read_text(encoding="utf-8")
m = re.search(r'(<script src="pluto\.js\?v=)(\d+)(")', html)
if m:
    nxt = int(m.group(2)) + 1
    html = html[:m.start(2)] + str(nxt) + html[m.end(2):]
    Path("index.html").write_text(html, encoding="utf-8")
    print(f"  bumped pluto.js?v={nxt}")
print("  wrote pluto.js")
PY

echo
echo "Next: git add -A && git commit -m 'pluto: refresh channel line-up' && git push"
