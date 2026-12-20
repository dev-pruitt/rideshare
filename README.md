# rideshare — t64.org

Back-seat screen for a single-driver rideshare car. Password-less, no backend.

- `index.html` — the whole app (screensaver → home → channel grid → player; plus map).
- `channels.js` — the channel lineup. One row per channel; adding a station = adding a row.
- `manifest.webmanifest`, `icons/` — install to iPad Home Screen as a PWA.
- `robots.txt` — currently `Disallow: /` (demo, not public yet).

## Run locally

    python3 -m http.server 8788
    open http://localhost:8788/index.html

## Channels

Music, Watch, and (later) News all use the same engine: a list of stream URLs.

- Audio: internet radio streams (Radio Paradise, SomaFM, FIP, KEXP, KCRW, WFMU).
- Video: HLS (`.m3u8`) via hls.js on Chromium, native on iPad Safari.
- `referrerpolicy="no-referrer"` is on the media elements and a page-level
  `<meta name="referrer" content="no-referrer">` — SomaFM returns 403 to any
  request that carries a Referer. Do not remove this.
- Now-playing: SomaFM and KEXP expose CORS-enabled JSON endpoints, polled every
  20s. Other stations show their static `note`. No backend needed.

## Device notes

- Targeted at iPad in landscape, installed to the Home Screen.
- Wake lock is requested while the app is frontmost.
- Idle for 90s returns to the screensaver (`IDLE_MS` in `index.html`).
- Screensaver profile text is the `PROFILE` object at the top of the script.

## 10-tap reset

Tap the screen **10 times within 3 seconds** (any screen) to reset the session:

1. The trip tracker restarts from zero (timer, miles, trail).
2. The default music station (`DEFAULT_CHANNEL` in `index.html`, currently `rp-main`)
   is set playing.
3. The screen goes to `RESET_SCREEN` (currently `saver`; change to `"home"` to land on
   the tiles instead).

Constants at the top of the script: `DEFAULT_CHANNEL`, `RESET_SCREEN`, `RESET_TAPS`,
`RESET_WINDOW`.

Music keeps playing when you leave the player screen (car-stereo behaviour). Video
channels stop when you navigate away.

## Trip tracker

GPS only — no destination, no ETA. Shows time on trip, miles, live MPH, and a trail
canvas that auto-fits. `trip` state lives in `index.html`; `startTrip`/`stopTrip`
watch `navigator.geolocation`. The 10-tap reset wipes it.

## Later

- App Store: a separate native project; a web wrapper would be rejected (App Store 4.2).
- Public landing page + sitemap/GSC once it's more than a demo.
