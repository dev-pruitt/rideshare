#!/usr/bin/env python3
"""Capture the Back Seat app screens into ../shots/ at 1194x834 (iPad 11" landscape).

Uses BrowserOS neo (the agent browser) through its MCP `run` tool — no Chrome
required. Requires BrowserOS neo running on http://127.0.0.1:9010/mcp (it starts
with the app; `open -a "BrowserOS neo"` if it isn't up).

Usage:  python3 tools/capture-shots.py [--full]
        --full   keep the 1194x834 originals (default: also writes 900-wide webp)
"""
import base64
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import urllib.request

try:
    from PIL import Image
except ImportError:          # Pillow optional — PNGs are still written
    Image = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
assert os.path.exists(os.path.join(ROOT, "app.html")), ROOT
SHOTS = os.path.join(ROOT, "shots")
NEO_URL = os.environ.get("NEO_MCP_URL", "http://127.0.0.1:9010/mcp")
W, H = 1194, 834
TASK_LABEL = "rideshare shots"


class NeoMCP:
    """Minimal MCP client for BrowserOS neo's `run` tool (streamable HTTP, JSON-RPC)."""

    def __init__(self, url=NEO_URL):
        self.url = url
        self.id = 0
        body = {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
            "protocolVersion": "2025-06-18",
            "capabilities": {},
            "clientInfo": {"name": "capture-shots", "version": "1"}}}
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream"})
        r = urllib.request.urlopen(req, timeout=30)
        self.sid = r.headers.get("mcp-session-id")
        r.read()
        req = urllib.request.Request(url, data=json.dumps({
            "jsonrpc": "2.0", "method": "notifications/initialized"}).encode(), headers={
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "mcp-session-id": self.sid})
        urllib.request.urlopen(req, timeout=30).read()

    def run(self, code, timeout=300):
        """Run Playwright JS in neo. Returns (is_error, texts, image_b64_list)."""
        self.id += 1
        body = {"jsonrpc": "2.0", "id": self.id, "method": "tools/call", "params": {
            "name": "run", "arguments": {"code": code}}}
        req = urllib.request.Request(self.url, data=json.dumps(body).encode(), headers={
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "mcp-session-id": self.sid})
        out = urllib.request.urlopen(req, timeout=timeout).read().decode()
        msgs = []
        for line in out.splitlines():
            if line.startswith("data:"):
                payload = line[5:].strip()
                if not payload or payload == "[DONE]":
                    continue
                try:
                    msgs.append(json.loads(payload))
                except json.JSONDecodeError:
                    pass
        if not msgs:
            msgs = [json.loads(out)]
        for m in msgs:
            if "error" in m:
                raise RuntimeError(m["error"])
            res = m.get("result", {})
            content = res.get("content", [])
            texts = [c.get("text", "") for c in content if c.get("type") == "text"]
            images = [c.get("data") for c in content if c.get("type") == "image"]
            if res.get("isError"):
                raise RuntimeError("neo run failed: " + " | ".join(texts)[:500])
            return texts, images
        raise RuntimeError("empty MCP response")


SCREENS = [
    ("home", "home", None),
    ("music", "music", None),
    ("player", None, None),  # handled specially: open the first channel from the grid
    ("watch", "tv", None),
    ("map", "map", None),
    ("discover", "discover", None),
    ("news", "news", None),
    ("weather", "weather", None),
    ("about", "about", None),
    # the driver-only sheet: opened by a long-press on the wordmark
    ("settings", "__settings__", None),
]


def main():
    os.makedirs(SHOTS, exist_ok=True)
    neo = NeoMCP()

    # Real-looking demo profile so About and the About-me widget are not empty
    # placeholders, plus a fake Albuquerque geolocation (neo's profile has no
    # geolocation permission, so we stub navigator.geolocation instead of
    # granting it). Written before the app boots.
    demo = {
        "name": "Devin P.",
        "tagline": "Uber driver · Albuquerque",
        "rating": "4.93★",
        "satisfaction": "98%",
        "totalTrips": "2,148",
        "tenure": "2 yr",
        "about": ("I drive Albuquerque weekdays and most nights. "
                  "If you need a charging cable, just ask — I've got every one. "
                  "Please tell me the best place to drop you; I'll get you as close as I can."),
    }
    seed = json.dumps(json.dumps(demo))
    init_js = """
() => {
  try { localStorage.setItem('rs.profile.v1', %s); } catch (e) {}
  const LAT = 35.0844, LON = -106.6504;
  const fake = {
    getCurrentPosition(ok) { setTimeout(() => ok({coords: {latitude: LAT, longitude: LON, accuracy: 25}, timestamp: Date.now()}), 50); },
    watchPosition(ok) { setTimeout(() => ok({coords: {latitude: LAT, longitude: LON, accuracy: 25}, timestamp: Date.now()}), 50); return 1; },
    clearWatch() {}
  };
  try { Object.defineProperty(navigator, 'geolocation', {value: fake, configurable: true}); } catch (e) {}
}
""" % seed

    # neo refuses file: URLs, so serve the repo on a throwaway localhost port.
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    httpd.allow_reuse_address = True
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = "http://127.0.0.1:%d/app.html" % port
    # addInitScript only lasts for the run that calls it, so seed localStorage and
    # stub geolocation from inside the page, then reload — all in this one run.
    texts, _ = neo.run(
        "const task = await neo.createTask(%s);\n"
        "const page = await task.newPage();\n"
        "await page.setViewportSize({ width: %d, height: %d });\n"
        "await page.goto(%s);\n"
        "await page.waitForTimeout(2500);\n"
        "await page.evaluate(%s);\n"
        "await page.reload();\n"
        "await page.waitForTimeout(5000);\n"
        "await page.evaluate(%s);\n"       # re-apply the geolocation stub after reload
        "return { taskId: task.id, tabId: page.tabId, title: await page.title(), build: await page.evaluate(() => (document.querySelector('meta[name=build]') || {}).content), name: await page.evaluate(() => (document.getElementById('about-name') || {}).textContent) };\n"
        % (json.dumps(TASK_LABEL), W, H, json.dumps(url), init_js, init_js))
    print("task:", texts[0] if texts else "(no reply)")
    # the task id is generated (labelled <label>-xxxx); grab it for later runs
    TASK_ID = None
    if texts:
        try:
            TASK_ID = json.loads(texts[0]).get("taskId")
        except Exception:
            pass
    if not TASK_ID:
        raise RuntimeError("could not read taskId from neo: " + (texts[0] if texts else ""))

    WEBP = os.path.join(SHOTS, "web")

    def save(name, images):
        if not images:
            raise RuntimeError("no screenshot returned for " + name)
        data = base64.b64decode(images[0])
        path = os.path.join(SHOTS, name + ".png")
        with open(path, "wb") as f:
            f.write(data)
        print("wrote", path)
        if Image is not None:
            os.makedirs(WEBP, exist_ok=True)
            im = Image.open(path).convert("RGB")
            w = 1000
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            out = os.path.join(WEBP, name + ".webp")
            im.save(out, "WEBP", quality=86, method=6)
            print("wrote", out, os.path.getsize(out) // 1024, "KB")

    def do(code):
        texts, images = neo.run(code)
        return texts, images

    do("""const task = await neo.task(%s);
const page = (await task.pages())[0];
await page.evaluate(() => document.querySelector('.railbtn[data-nav="home"]').click());
await page.waitForTimeout(2000);
return 'home';""" % json.dumps(TASK_ID))

    for name, nav, _ in SCREENS:
        if nav == "__settings__":
            click_js = ("await page.evaluate(() => document.querySelector('.railbtn[data-nav=\"home\"]').click());\n"
                        "await page.waitForTimeout(1500);\n"
                        "await page.evaluate(() => { const w = document.getElementById('wordmark'); "
                        "w.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); });\n"
                        "await page.waitForTimeout(2000);\n")
        elif name == "player":
            click_js = ("await page.evaluate(() => document.querySelector('.railbtn[data-nav=\"music\"]').click());\n"
                        "await page.waitForTimeout(1200);\n"
                        "await page.evaluate(() => { const c = document.querySelector('#grid .card'); if (c) c.click(); });\n"
                        "await page.waitForTimeout(2000);\n")
        else:
            wait = 4000 if name in ("weather", "map", "discover", "news") else 2000
            click_js = ("await page.evaluate(() => document.querySelector('.railbtn[data-nav=\"%s\"]').click());\n"
                        "await page.waitForTimeout(%d);\n" % (nav, wait))
        code = ("const task = await neo.task(%s);\n"
                "const page = (await task.pages())[0];\n" % json.dumps(TASK_ID)
                + click_js +
                "return await page.screenshot();\n")
        _, images = do(code)
        save(name, images)

    do("const task = await neo.task(%s);\nawait task.close();\nreturn 'closed';" % json.dumps(TASK_ID))
    httpd.shutdown()
    print("done")


if __name__ == "__main__":
    main()
