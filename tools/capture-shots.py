#!/usr/bin/env python3
"""Capture the Back Seat app screens into ../shots/ at 1194x834 (iPad 11" landscape).

Uses Chrome headless + CDP over the DevTools websocket. No dependencies.

Usage:  python3 tools/capture-shots.py [--full]
        --full   keep the 1194x834 originals (default: also writes 900-wide webp)
"""
import base64
import json
import os
import socket
import subprocess
import sys
import time
import urllib.request

try:
    from PIL import Image
except ImportError:          # Pillow optional — PNGs are still written
    Image = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
assert os.path.exists(os.path.join(ROOT, "app.html")), ROOT
SHOTS = os.path.join(ROOT, "shots")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W, H = 1194, 834
PORT = 9333


def get_json(url):
    with urllib.request.urlopen(url, timeout=10) as r:
        return json.loads(r.read().decode())


class WS:
    """Minimal websocket client (RFC6455, text frames only)."""

    def __init__(self, url):
        hostport, path = url[len("ws://"):].split("/", 1)
        host, port = hostport.split(":")
        self.sock = socket.create_connection((host, int(port)), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\n"
            f"Host: {hostport}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.id = 0

    def send(self, obj):
        self.id += 1
        payload = json.dumps(obj).encode()
        header = bytearray([0x81])
        n = len(payload)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header += n.to_bytes(2, "big")
        else:
            header.append(0x80 | 127)
            header += n.to_bytes(8, "big")
        mask = os.urandom(4)
        header += mask
        self.sock.sendall(bytes(header) + bytes(b ^ mask[i % 4] for i, b in enumerate(payload)))
        return self.id

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("socket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def recv(self):
        while True:
            b0, b1 = self._read(2)
            opcode = b0 & 0x0F
            ln = b1 & 0x7F
            if ln == 126:
                ln = int.from_bytes(self._read(2), "big")
            elif ln == 127:
                ln = int.from_bytes(self._read(8), "big")
            data = self._read(ln)
            if opcode == 0x8:
                raise RuntimeError("ws closed by peer")
            if opcode == 0x1:
                return json.loads(data.decode())

    def call(self, method, **params):
        self.send({"id": self.id + 1, "method": method, "params": params})
        want = self.id
        while True:
            msg = self.recv()
            if msg.get("id") == want:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get("result", {})


def launch():
    for p in os.listdir(f"/tmp"):
        if p.startswith("bs-shot-profile"):
            pass
    profile = "/tmp/bs-shot-profile"
    subprocess.run(["rm", "-rf", profile], check=False)
    args = [
        CHROME, "--headless=new", f"--remote-debugging-port={PORT}",
        f"--user-data-dir={profile}", f"--window-size={W},{H}",
        "--force-device-scale-factor=1", "--hide-scrollbars",
        "--autoplay-policy=no-user-gesture-required",
        "--allow-file-access-from-files", "--no-first-run",
        "--disable-extensions", "about:blank",
    ]
    subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        try:
            get_json(f"http://127.0.0.1:{PORT}/json/version")
            return
        except Exception:
            time.sleep(0.5)
    raise SystemExit("chrome did not start")


SCREENS = [
    ("home", "home", None),
    ("music", "music", None),
    ("player", None, None),  # handled specially: open a channel from the grid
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
    launch()
    tabs = get_json(f"http://127.0.0.1:{PORT}/json/list")
    page = next(t for t in tabs if t["type"] == "page")
    ws = WS(page["webSocketDebuggerUrl"])

    ws.call("Page.enable")
    ws.call("Runtime.enable")
    ws.call("Emulation.setDeviceMetricsOverride", width=W, height=H,
            deviceScaleFactor=1, mobile=False)

    # Real-looking demo profile so the About screen and the About-me widget are
    # not empty placeholders. Written to localStorage before the app boots.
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
    seed = ("try{localStorage.setItem('rs.profile.v1', %s);}catch(e){}"
            % json.dumps(json.dumps(demo)))
    ws.call("Page.addScriptToEvaluateOnNewDocument", source=seed)

    # Albuquerque: gives Ride a real location and Weather real data.
    ws.call("Emulation.setGeolocationOverride", latitude=35.0844, longitude=-106.6504,
            accuracy=25)
    ws.call("Browser.grantPermissions",
            permissions=["geolocation"],
            origin="file://")
    ws.call("Emulation.setTimezoneOverride", timezoneId="America/Denver")

    url = "file://" + os.path.join(ROOT, "app.html")
    ws.call("Page.navigate", url=url)
    time.sleep(5)
    ws.call("Page.reload")
    time.sleep(7)


    def js(expr, wait=1.0):
        r = ws.call("Runtime.evaluate", expression=expr, awaitPromise=True,
                    returnByValue=True, timeout=30000)
        time.sleep(wait)
        return r.get("result", {}).get("value")

    WEBP = os.path.join(SHOTS, "web")

    def shot(name):
        r = ws.call("Page.captureScreenshot", format="png", captureBeyondViewport=False)
        path = os.path.join(SHOTS, name + ".png")
        with open(path, "wb") as f:
            f.write(base64.b64decode(r["data"]))
        print("wrote", path)
        # the site references the 1000px WebP, not the PNG (which .gitignore keeps local)
        if Image is not None:
            os.makedirs(WEBP, exist_ok=True)
            im = Image.open(path).convert("RGB")
            w = 1000
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            out = os.path.join(WEBP, name + ".webp")
            im.save(out, "WEBP", quality=86, method=6)
            print("wrote", out, os.path.getsize(out) // 1024, "KB")

    js("document.querySelector('.railbtn[data-nav=\"home\"]').click()", 2.0)

    for name, nav, _ in SCREENS:
        if nav == "__settings__":
            js("document.querySelector('.railbtn[data-nav=\"home\"]').click()", 1.5)
            # long-press the wordmark: pointerdown, wait past the 1200 ms timer
            js("(()=>{const w=document.getElementById('wordmark');"
               "w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));"
               "return !!w;})()", 2.0)
            js("document.getElementById('settings').classList.contains('open')", 0.4)
        elif name == "player":
            # go to the Music grid and open the first channel
            js("document.querySelector('.railbtn[data-nav=\"music\"]').click()", 1.2)
            js("(()=>{const c=document.querySelector('#grid .card');if(c)c.click();return !!c;})()", 2.0)
        elif nav:
            js(f"document.querySelector('.railbtn[data-nav=\"{nav}\"]').click()",
               4.0 if name in ("weather", "map", "discover", "news") else 2.0)
        shot(name)

    ws.call("Browser.close", )
    print("done")


if __name__ == "__main__":
    main()
