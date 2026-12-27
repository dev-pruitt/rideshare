# Project notes — rideshare.t64.org

Context for anyone (human or agent) picking this project up. Read this before changing anything.

## What this is

A back-seat screen for a single-driver rideshare car (Devin's). One iPad, Safari,
installed to the Home Screen as a PWA. The rider picks a music channel or a video
channel; the driver never has to DJ. When idle, a screensaver shows the driver's
story. A trip tracker shows miles/minutes/speed, and the map suggests nearby
places the rider can scan to their phone.

Product thesis: the incumbents (RidePlay, Enroute View, Vugo, Firefly, Uber
JourneyTV, Play Octopus) are all ad networks that happen to own a screen. Nobody
sells the *passenger* a better 20 minutes. This app is the inversion — experience
first, no ads, no third-party hardware, no 100-rides/month obligation.

## Architecture (deliberate constraints)

- **Static site only** — no backend. `index.html` + `channels.js` + assets.
  Everything (music, TV, map, places, QR) works client-side.
- **One channel engine.** Music and Watch are the same code path: a channel is
  a row in `channels.js` with `category: "music" | "tv"`. Adding a channel is a
  data edit, not a code change. A future News tab is the same engine again.
- **Audio is the car stereo.** The iPad pairs to the car via Bluetooth; the
  rider's channel choice plays through it. Music keeps playing when the rider
  navigates away from the player screen (car-stereo behaviour). Video stops
  when they leave.
- **No login, no accounts, no search.** Passengers pick a channel, not a song.
  This is intentional: no Spotify/Apple Music/Pandora integration is possible
  without subscriptions/APIs; internet-radio streams were the durable answer.

## Non-obvious technical facts (learned the hard way)

1. **`referrerpolicy="no-referrer"` on media elements + `<meta name="referrer">`
   at page level are load-bearing.** SomaFM returns 403 to any request carrying
   a Referer header. Do not remove these.
2. **iPad Safari plays HLS natively; Chrome/Firefox need hls.js.** The player
   tries hls.js first (when MSE is available), then falls back to native HLS.
   Both paths are in `playChannel`. hls.js loads from jsdelivr CDN.
3. **Safari autoplay requires a user gesture.** The channel tap IS the gesture.
   Nothing may auto-resume after a page reload without a tap — don't fight this.
4. **Overpass (POI data) has CORS-hostile main endpoint.** The app tries
   `maps.mail.ru/osm/tools/overpass` first, then `overpass.osm.ch`. If both
   fail the sidebar shows "Places unavailable" and the rest of the app works.
5. **MapKit/GMaps APIs need keys; Leaflet + CARTO Voyager tiles do not.**
   Attribution is in the tile layer config — keep it.
6. **QR hand-off** uses a plain `google.com/maps/search` URL with name +
   coordinates. On Android it opens Google Maps; on iPhone it offers Google
   Maps (if installed) or Apple Maps. No API key, no redirect service.
7. **Video "ended" auto-advances** to the next channel in the same category
   (lean-back playlist behaviour, borrowed from JourneyTV's card format).

## Deployment (verified working)

- GitHub repo: `dev-pruitt/rideshare`, branch `main`, Pages from repo root.
- Custom domain: `www.rideshare.t64.org` (set in repo Pages settings, CNAME file present).
- DNS (Cloudflare zone `t64.org`):
  - `www.rideshare` CNAME `dev-pruitt.github.io`, **DNS-only** (proxied=false) — mirrors `www.stagelight`.
  - `rideshare` (apex) CNAME `dev-pruitt.github.io`, **proxied** — mirrors `stagelight` apex; Cloudflare terminates TLS and 301s to www.
- If rebuilding a repo from scratch: create Pages first, then DNS, then wait
  for GitHub's cert (`pages API: https_certificate.state`). Cert issuance can
  take 30–60+ min after DNS propagates. Do not panic-flip DNS while waiting.

## Design pass 1 (2026-12-27)

- **Left rail** replaces the bottom nav — icon + label, active tinted, dot on the playing tab.
  It's on the driver's edge (iPad mounts on the passenger seat back).
- **Idle is an attract loop** (Xbox-style): one full-bleed slide, ~8s auto-advance, dots,
  swipe to step, tap the text block to open the card, tap the background for Home.
  Slides: now playing → Discover spots → weather → local events. No "did you know" facts.
- **Home** = time-aware greeting + trip widget + a row of cards (Now playing, About me,
  Discover, Weather, Ride) — the 3×2 tile grid is retired.
- **Settings** is a driver-only overlay: **long-press the wordmark** (rail or idle) — no rail item.
  Platform segmented toggle (None / Uber / Lyft, one active), experience toggles,
  idle timeout, network, maintenance. Persisted in `localStorage` as `rs.settings.v1`.
- **Neutral chrome, platform identity**: no mark by default; `body[data-platform]` sets
  `--accent` (Uber #06c167 / Lyft #ff00bf) and swaps the wordmark + subline.
- `manifest.webmanifest` is now "Back Seat — Passenger Screen".

## The 10-tap reset

10 taps within 3 seconds, from any screen, resets the session: trip tracker
wipes, default music station (`DEFAULT_CHANNEL`) starts playing, screen
returns to `RESET_SCREEN`. Constants live at the top of the inline script in
`index.html`. During a tap burst, clicks are swallowed so the burst can't
navigate; a 600 ms swallow window covers the 10th tap's click.

## Known trade-offs (accepted, revisit later)

- Apple Music/Pandora/LiveOne integration: impossible without deals/subscriptions.
- Stream URLs can rot (esp. the "free TV" HLS links). `channels.js` is the
  single place to fix them; there is no uptime monitor.
- Streaming radio ≈ 50–100 MB/hour over cellular.
- robots.txt is `Disallow: /` while the project is a demo. Flip + sitemap +
  GSC only when the public launch page ships (per the Stagelight playbook).
- App Store: a web-wrapper app would be rejected (Guideline 4.2). The native
  app is a separate future project (SwiftUI), not a repackaging of this.

## Roadmap

- [x] Verified HTTPS end-to-end: cert approved, https_enforced on, http+apex 301 to https://www.
- [ ] Test on the actual iPad: Home Screen install, Bluetooth pairing, GPS.
- [ ] Prune the 41-channel music lineup if it feels overwhelming in practice.
- [ ] News tab (same channel engine, `category: "news"`).
- [ ] Public landing page + sitemap + GSC at launch.
- [ ] Native iOS app (separate project, needs Apple Developer Program $99/yr).

## Phase 2 + 3 (2026-12-27)

- **YouTube** — 10 verified videos as a `YouTube` tag in the Watch tab. Rows carry `yt: "<videoId>"`
  instead of `url`; `playChannel` branches to the iframe player API (`ytEnsureApi`, `ytPlay`, `ytStop`).
  The player's `<video>` is untouched for ordinary video. `body.video-mode` gives the picture a
  16:9 box and shrinks the meta column.
- **Radio Browser** — "Load more stations" row under the Music grid. Queries
  `de1.api.radio-browser.info` (fallbacks `at1`, `nl1`), `hidebroken=true`, HTTPS-only, US only,
  tag-filtered from the active chip; results append as `rb-*` pseudo-channels. `lastcheckok` is
  kept on the channel as `health`. No channel is written to `channels.js` — it is all runtime.
- **Worker** (`worker/`) — `rideshare-api`, three jobs: `/health`, `/nowplaying` (ICY reader),
  `/pluto/channels`. **Deployed** at `https://api.rideshare.t64.org` (custom domain on the Worker,
  zone t64.org, account 7415aa11…). `WORKER_BASE` in `index.html` points at it. Cloudflare auth
  for this account: the global key in `~/.cloudflare-token` pairs with `cloudflare.conflict127@aleeas.com`
  (NOT the icloud/t64 addresses — those return 9103).
  Verified live: `/health` (good/bad URLs), `/nowplaying` (returns "artist - title"),
  `/pluto/channels` (194 channels with stitch URLs).

### Deploying the Worker

```bash
cd worker
CLOUDFLARE_API_KEY="$(cat ~/.cloudflare-token)" CLOUDFLARE_EMAIL=cloudflare.conflict127@aleeas.com npx wrangler@4 deploy
```

First request after a deploy/route change takes ~2 min while the custom domain cert propagates.

### Two things learned the hard way (new)

11. **GitHub Pages caches for 10 minutes.** Editing `channels.js` and reloading the page shows the
    old data. `index.html` loads it as `channels.js?v=N` — bump the `v` when the lineup changes.
12. **YouTube iframe needs an explicit box.** `position:absolute; inset:0` inside a flex panel
    gave it a 452px column and it letterboxed. `aspect-ratio:16/9` with a centered flex parent
    is what actually renders full-bleed.

## Pluto TV in the Watch tab (2026-12-27)

- **Watch tab → "Pluto TV channels"** row under the curated list. Loads 100 channels from
  `WORKER_BASE + "/pluto/channels"` (cached in `plutoCache` for the session), rendered as a
  nested grid inside `#pluto-block`. Tapping a card calls `playChannel()` with `video:true`.
- **Pluto auth (the big one).** As of early 2026 the old `/stitch/hls/...` URLs return a
  "Pluto TV is no longer available on this device" takedown slate (AES-128 encrypted slate
  segments — it still "plays", so it looks like a bug, not an error). The working path is:
  1. `GET https://boot.pluto.tv/v4/start?appName=web&...&deviceId=<uuid>` → JSON with
     `sessionToken` (HS256 JWT, ~8h via `refreshInSec: 28800`) and `stitcherParams`.
  2. Stream: `https://cfd-v4-service-channel-stitcher-use1-1.prd.pluto.tv/v2/stitch/hls/channel/<id>/master.m3u8?<stitcherParams>&jwt=<token>&masterJWTPassthrough=true&includeExtendedEvents=true`.
  Without the `jwt` the `/v2/stitch/` path is a **401** `{"message":"JWT verification fails"}`.
  Boot needs only `appName=web` — `appName=com.pluto.tv` is 403 ("does not match authorized
  applications") and a missing `clientModelNumber` is 400.
- **Worker `/pluto/proxy?id=<channelId>`** — boots/reuses the session (module global, refreshed
  after 6h or on a 401), builds the signed stitch URL, fetches it, and rewrites every URI in a
  playlist (plain lines and `URI="..."` in `#EXT-X-KEY` / `#EXT-X-MEDIA`) back through
  `/pluto/proxy?url=<encoded>`. Segments are passed through as-is. The `?url=` mode still works
  for any raw URL (used for segments/subtitles/keys).
- **CORS**: stitcher answers `access-control-allow-origin: http://pluto.tv` only, so the browser
  can never fetch it directly. Every request goes through the Worker.
- **App**: `plutoToChannel()` builds the channel object (`id: "pluto-"+c.id`, `url:
  WORKER_BASE + "/pluto/proxy?id=" + encodeURIComponent(c.id)`).
- **Video layout fixes** (found while testing): `body.video-mode .video` needs `flex:0 0 auto`
  or it shrinks to ~300px in the flex column; the `display:block` in that rule made BOTH the
  `<video>` and `#ytwrap` visible at once (video bled under the rail) — JS now owns which one
  shows, and `#art-halo` is hidden in video-mode so the halo does not paint over the picture.

## Bigger libraries: Pluto 477 + Radio Browser paging (2026-12-27)

- **Pluto catalogue is now US-wide, 477 channels** (was 194). The Worker's egress
  geolocates to the **UK** even though CF reports colo DEN: `boot.pluto.tv` returns
  `deviceLat 51.29 / deviceLon -2.83 / marketingRegion GB`, and both
  `api.pluto.tv/v2/channels` and the authenticated `service-channels…/v2/channels`
  follow the *request's* geo (country/region params are ignored). The Worker's JWT
  session still plays US channel ids (verified: CNN Headlines live), so the list is
  in **`pluto.js`** (`window.PLUTO_CHANNELS = [{id,name,category}…]`, 477 rows, 40 KB)
  and only the stream goes through `/pluto/proxy?id=<id>`. `/pluto/channels` is kept
  but no longer called.
- **Pluto block UI**: category chips (`.pchips`, built from the categories, biggest
  first), 24 cards per page, "Show more · N left". `plutoCat` / `plutoShown` state.
- **Radio Browser paging**: `RB_PAGE = 50`, `rbState {key,label,loaded,list,busy}`;
  "Show more stations" appends the next page (was: one 40-row query that replaced the
  grid). Duplicate check across pages was clean. Tag filter still from `RB_TAG`.
- **If you ever move the Worker** to a different CF account/region, re-test whether the
  catalogue comes back UK or US — the static file is the workaround, not the fix.

## Pluto refresh command + YouTube expansion (2026-12-27)

- **`tools/refresh-pluto.sh`** — one command to regenerate `pluto.js` from
  `api.pluto.tv/v2/channels?limit=1000` (must run from a US IP; the Worker's egress is UK).
  Prints the count + top categories, writes `pluto.js`, and **bumps `pluto.js?v=N`** in
  `index.html` so GitHub Pages' 10-min cache can't serve the old list. `--check` reports only.
- **YouTube: 10 → 38 videos**, every id oEmbed-verified (`/oembed?url=…` 200). Re-tagged:
  `tag: "YouTube"` (the YouTube chip) + a new **`tags: [...]`** array (Music Videos, Animation,
  Science, Fun & Viral) so they also appear in the genre chips. `buildChips` and the chip
  filter now read both `tag` and `tags`.
  - Watch went 26 → **54 cards**; Science now = NASA TV + The Known Universe + Powers of Ten + Costa Rica 4K.
  - `channels.js?v=3` (bumped; Pages caches 10 min).

## Settings: editable About me + photo; idle screen affordance (2026-12-27)

- **Settings → About me** — new section in the driver-only sheet: profile photo (file picker),
  name, about text (420 chars, live counter). Stored in **`rs.profile.v1`** in localStorage
  (`{name, about, avatar}`); empty string = use the shipped default, so clearing a field
  reverts it. `applyProfile()` pushes changes into `PROFILE.name` / `ABOUT_TEXT` and repaints
  the About screen, the Home greeting line, and the Home "About me" card.
- **Photo pipeline**: `FileReader → Image → canvas 400×400 cover-crop → JPEG 0.82 data URL`.
  Downscaling matters: a raw phone photo is ~6 MB and localStorage is ~5 MB. `saveProfile()`
  retries without the photo if the quota is still hit.
  - `#about .avatar` needed `overflow:hidden` + an `img` rule — without it the photo painted
    outside the circle (the box-shadow ring did not clip children).
- **Idle (attract) screen now announces itself.** It read as a mysterious full-bleed card:
  - a persistent **"Tap anywhere to start"** pill (bottom-centre) with a pulsing accent dot —
    the label follows the slide ("Tap to see this place", "Tap to open the player", "Tap for
    the forecast", "Tap to see this event");
  - a **"Swipe for what's on"** hint under it, both hidden when there is only one slide;
  - the slide dots moved into that same bottom stack;
  - the `.att-inner` bottom padding is `clamp(150px,22vh,220px)` so the title clears the new
    chrome (it overlapped at 64px);
  - the "now playing" pill moved from bottom-right to top-right (`top:64px`) so it does not
    sit on the CTA.
  Verified: bottom stack 600–692 in a 706px viewport, `.att-inner` ends exactly at the stack.

## Light/dark theme, map fix, Uber mark, 3-tap reset, still-timer (2026-12-27)

- **Theme system.** Every hardcoded dark colour in the stylesheet now routes through a token
  (`--surface`, `--panel`, `--card-a/b`, `--att-a/b`, `--rail-bg`, `--overlay`, `--shadow`…).
  `body[data-theme="light"]` overrides them all. `settings.theme` is `auto | dark | light`
  (auto = follow `prefers-color-scheme`, re-evaluated on the mq change event).
  Settings → Screen → **Appearance** segmented control; `meta[name=theme-color]` follows it.
  - **`--accent-ink`** exists because the brand greens are fine as *fills* but fail as *text* on
    the light background (Uber 6c167 = 2.18:1 on #f4f5f7). Light theme uses `#046c3a` (6.0:1);
    Lyft light uses `#a8007d`. Fills still use `--accent`.
  - **`--glass`** — the frosted sheet is near-white (0.88 alpha) in light, 0.07 in dark. Without
    this the settings sheet was dark glass with dark text (contrast regression caught in review).
  - Toggle thumbs are always white (they sit on the accent when on).
  - Contrast audit script (relative luminance on computed colours, every screen, both themes):
    **0 elements below 4.0:1** after the accent-ink fix.
- **Map was broken by CARTO.** Their basemaps now return "API KEY REQUIRED" watermarked tiles
  (HTTP 200, so Leaflet happily drew them). Switched to **Esri Canvas Gray**: dark → Dark_Gray_Base
  + Dark_Gray_Reference (labels); light → Light_Gray_Base + Light_Gray_Reference. `buildMapTiles()`
  re-adds them on theme change; `ringColor()` gives map dots a black ring on light / white on dark.
- **Places nearby was empty** because the Overpass host list held two dead hosts
  (`maps.mail.ru` 504s, `overpass.osm.ch` answers **200 with zero elements** — the worst kind of
  failure, since the code treated it as success). Hosts now: `overpass-api.de` →
  `overpass.private.coffee` → mail.ru, and an empty element set now counts as a miss so the next
  host is tried.
- **Place row label** ran together ("Sidetrack BrewingPub") — `.nm`/`.ds` are spans, added
  `display:block`.
- **Uber wordmark was wrong.** The old `icons/uber-mark.svg` was a hand-drawn approximation.
  Replaced with the Simple Icons Uber path (CC0), and it is now **inlined as SVG** in
  `renderWordmark()` — an `<img>`-loaded SVG gets no inherited colour, so `currentColor`
  resolved to black and the mark disappeared on the dark theme.
- **3-tap wordmark reset.** `resetSession()` (was the 10-tap `resetAll`) — stops audio + GPS,
  zeroes the trip timer/miles/trail, closes sheets, returns to the idle screen and plays
  `DEFAULT_CHANNEL`, now **`lofi-chill` — Litt Live Lofi** (`das-sa39.cdnstream1.com/5582_128`).
  It does **not** touch `rs.profile.v1` or `rs.settings.v1`, so About me + the photo survive.
  Badge: `wmTaps` / `WM_TAPS = 3` / `WM_WINDOW = 1400ms` on `#wordmark` and `#att-wm`.
  The 10-tap document handler still exists and now calls the same function.
- **Standing-still auto-reset** — `settings.stillResetMin` (0 = off, default off). `onPosition`
  sets `trip.stillSince` when speed ≤ 3 mph (or no reading and <0.003 mi moved); `checkStill()`
  runs from the 1s trip tick, only while the Ride screen is up, warns in the last minute via
  `#trip-note`, then calls `resetSession()`. Off by default because a tablet on a table is
  indistinguishable from a car at a curb. Settings → Screen → "Auto-reset when parked"
  (5/10/20 min).

## Build log in Settings (2026-12-27)

`notes.js` holds `window.BUILD_NOTES` — a newest-first list of `{date, title, body}` entries
describing what Lumo changed while working on the app. Rendered in
**Settings → "What I changed"** (`#set-notes`, painted by `paintNotes()` when Settings opens).
To log a future change: prepend an entry to `BUILD_NOTES` and bump `notes.js?v=` in index.html.
The section is deliberately before Maintenance so it's the first thing seen at the bottom of
the sheet.

## Every About field is editable (2026-12-27)

`rs.profile.v1` now stores every string on the About screen:
`name, about, avatar, tagline, rating, satisfaction, totalTrips, tenure, badges[]`.
Empty string / empty array = fall back to `PROFILE_DEFAULT` (the shipped copy).
`applyProfileVars()` pushes the values onto `PROFILE`, which the renderers read, so
`fillAbout()`, the Home greeting and the Home "About me" card all update from one place.
Settings → About me has: Badge line (`pf-tagline`), the four stat inputs
(`pf-rating`, `pf-satisfaction`, `pf-totalTrips`, `pf-tenure`, class `pfinput-sm`),
and Awards as a one-per-line textarea (`pf-badges`) that splits on newline, trims, and
drops blanks — CRLF is handled by the trim. Generic handler `pfCommitField(key)`.
Caution: a stray `</div>` after Awards closed `.sheet` early and pushed Network /
What I changed / Maintenance outside the panel — always check
`frag.count('<div') == frag.count('</div>')` after editing the settings markup.
