# Project notes — rideshare.t64.org

Context for anyone (human or agent) picking this project up. Read this before changing anything.

## What this is

A back-seat screen for a single-driver rideshare car. One iPad, Safari,
installed to the Home Screen as a PWA. The rider picks a music channel or a video
channel; the driver never has to DJ. When the car is idle the app rests on Home.
A trip tracker shows miles/minutes/speed, and the map suggests nearby places the
rider can scan to their phone.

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
- **Idle returns to Home** (the old attract loop was removed 2026-12-27): the idle timeout,
  boot and the triple-tap reset all land on Home.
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
  zone t64.org). `WORKER_BASE` in `index.html` points at it. Cloudflare auth for this
  account: the global API key in `~/.cloudflare-token` (see the local key file for the
  account email — it is not stored in this repo).
  Verified live: `/health` (good/bad URLs), `/nowplaying` (returns "artist - title"),
  `/pluto/channels` (194 channels with stitch URLs).

### Deploying the Worker

```bash
cd worker
CLOUDFLARE_API_KEY="$(cat ~/.cloudflare-token)" CLOUDFLARE_EMAIL="$CLOUDFLARE_EMAIL" npx wrangler@4 deploy
```

First request after a deploy/route change takes ~2 min while the custom domain cert propagates.

### Two things learned the hard way (new)

11. **GitHub Pages caches for 10 minutes.** Editing `channels.js` and reloading the page shows the
    old data. `index.html` loads it as `channels.js?v=N` — bump the `v` when the lineup changes.
12. **An iframe in the player needs an explicit box.** `position:absolute; inset:0` inside a flex
    panel gave it a 452px column and it letterboxed. `aspect-ratio:16/9` with a centered flex
    parent is what renders full-bleed — this is how the Twitch embed sits in `#embedwrap`.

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
  `<video>` and the embed slot visible at once (video bled under the rail) — JS now owns which one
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

## Three loose ends closed (2026-12-27, build -11)

**Music stations — every one now streams.** All 54 curated music entries were probed with
curl (a range request; 200/206 with an audio content-type = alive). 13 were dead or HLS-only,
and were replaced with verified-live URLs:

| id | was | now |
|---|---|---|
| lazeta | us2.maindigitalstream KPZA (dead) | streamingcwsradio30:7027 — and it is the **Hermosillo** La Zeta, so the row is now name "La Zeta 93.9", tag "Latin", note "Regional Mexican · Hermosillo" |
| mega971 | revma zc69/hls.m3u8 | revma zc69 (plain AAC — the audio path has no hls.js) |
| elpatron | ample.revma playlist.m3u8 | revma zc6872 |
| wnyc | stream.wnyc.org/wnyc-am | fm939.wnyc.org/wnycfm-tunein.aac |
| kut | streams.kut.org/903 | streams.kut.org/4426_56 |
| wpr | wpr-music-mp3-128 | wpr-music-mp3-96 |
| kcrw | kcrw.streamguys1 192k mp3 | streams.kcrw.com/kcrw_mp3 |
| wbgo | wbgo.streamguys.net/wbgo128 | ais-sa8.cdnstream1.com/3629_128.mp3 |
| country2 | KTFW_FM_SC | lkcm-live-a.edge.audiocdn.com/10357.aac |
| top40b | WHTZFM_SC | revma zc1469 |
| oldies2 | WCBSFM_SC | amperwave audacy-wcbsfmaac-imc |
| latin2 | WSKQFMAAC_SC | liveaudio.lamusica.com/NY_WSKQ_icy |
| nm2 | KOBFM_SC | KOBQFMAAC.aac (the `_SC` redirect names were returning 404) |
| nm3 | "101.7 The Edge" → KQTMAM_SC | 101.7 is KQTM = The Team (duplicate); the real Edge is **104.1** → revma zc1397, renamed + note corrected |

`channels.js?v=7`. Note: **no audio station may stay on an `.m3u8`** — the audio element
cannot play HLS without hls.js, which only the video path loads. Two video entries
(`vevolatino` music and `vevolatino-tv`) share one m3u8 on purpose — Vevo Latino appears in
both tabs.

**Busy hours — the invented bar is gone.** There is no free popular-times feed (Google
Places API does not expose it), so the `BUSY_CURVE` estimates were removed and the space now
shows **real OpenStreetMap `opening_hours`**, parsed:
`parseOpeningHours()` (handles `Mo-Fr`, `Fr,Sa`, `Su-Th`, `24/7`, multiple ranges per day,
and ranges that wrap past midnight like `18:00-02:00`) → a 7×24 boolean grid → today's
open/closed strip (`.bars.oh`, filled = open, outline = the current hour), an "Open now ·
closes 8 PM" line, and a 7-day list. Unparseable strings fall back to the raw text. The
plain "Hours" row in `paintPlaceInfo()` was removed because this now shows it.
New tokens: `--ok` (dark `#7ee2a8`, light `#0a7d4b`) — **must exist in both theme blocks**;
missing it silently makes the strip invisible.

**Crime data — real FBI figures on the card.** Three `.sf-fig` blocks: **1,013** violent
crimes per 100k (2025), **3,956** property per 100k, **72** murders in 2025 (down ~30% on
2024). Body copy: FBI/APD figures for the city (pop 559,192), about 3.1× the US violent
rate, violent crime down three years running (−27% since 2022), plus the source line
(FBI Crime Data Explorer). The three tap-for-QR chips are unchanged. Sources used:
citycrimerate.com/new-mexico/albuquerque, crimeratebycity.com/new-mexico/albuquerque,
spotcrime.io/crime-grade/new-mexico/albuquerque. Note 2024 murders: FBI series has 103,
APD's own count is 96 — the card says "about 30%" to stay clear of that.

## Home card widths + News screen (2026-12-27, build -14)

**Home widths.** `.hc-col` (About me + Weather) is now `flex:0.62`, `.hcard-big` (Discover)
`flex:1.85` — measured 239px vs 754px at 1440 wide (ratio 3.15). Discover is the big square it
was always meant to be; the left strip is a narrow stack.

**News — new rail destination after Watch.** `data-nav="news"`, screen `#news`, list `#news-list`,
inserted between Watch and Ride in the rail. Also a `show` setting (`news: true`) and a settings
row so the driver can hide it. Tapping a headline opens the QR sheet (`openEventCard`) so the
passenger reads it on their phone instead of navigating the car tablet.

**The feed is the Worker, not a relay.** Two failures found while building this:
- `api.rss2json.com` rate-limits and returned **429** — the existing Discover "What's happening"
  events feed uses rss2json and will break the same way when it's hot.
- Google News RSS answers **503** to Cloudflare's egress (works from a laptop, not from the Worker).
So the Worker now owns `/news`: it fetches **KRQE (krqe.com/feed/)** and **KOB 4 (kob.com/feed/)**
directly, merges both, dedupes on title, sorts newest-first, and returns
`{ok,count,items:[{title,link,pubDate,source}]}`. Each item carries `source` ("KRQE News 13" /
"KOB 4") which the app prints as the kicker.
KOB also publishes national wire copy (Cuba, Trump, Ebola…) so the Worker filters with
`LOCAL_RE` — a headline survives only if it names New Mexico, a NM city, a local road/landmark,
or APD. Without that the list was ~30% national.
`https://www.abqjournal.com/feed/` returns 200 with HTML (no RSS) and
`santafenewmexican.com/feed/` 429s — don't add either. `koat.com/rss` 301s.
App fetches `WORKER_BASE + "/news"`, refreshes hourly while the screen is open (`startNews`/
`stopNews`, wired into `show()`).

**New tokens/CSS:** `.news-list`, `.nitem`, `.nmeta`, `.nsrc`, `.nwhen`, `.nt`, `.ngo` next to
the `.discover-scroll` rules.

## HANDOFF — where things stand (build rs-2026-12-27-14, commit fbed4f8)

Everything below is committed, pushed and live at rideshare.t64.org.
Worker deployed (version 3a96680b) with `/news`.

### Done this stretch
- **Dead-code cleanup** (build -10): `#saver` idle screen, YouTube player, notes.js, orphan
  CSS vars and dead classes removed. 430 lines out; HTML 190KB → 169KB.
- **Three loose ends closed** (build -11): every music station streams (13 dead/HLS URLs
  replaced; lazeta and nm3 renamed to the stations they actually are); "typical busy hours"
  replaced with real OSM `opening_hours` parsed into a 7-day open/closed strip
  (`parseOpeningHours()`, `.bars.oh`, `--ok` token in BOTH themes); safety card gained the
  FBI 2025 figures (1,013 violent / 3,956 property per 100k, 72 murders, −27% since 2022).
- **Watch banner removed** (build -12): the big "LIVE NOW" card above the tile grid was just
  list[0] of Pluto's feed (a kids' channel that day). Deleted with its `.tv-banner`/`.tvb-*`
  CSS and `pulseDot` keyframes.
- **Watch tiles show real art** (build -13): Pluto's `featuredImage.jpg` (16:9, title baked in)
  per channel; 477/477 verified present. Fallback to the gradient + two-letter badge on error;
  the badge hides when the art has a title. Twitch keeps the gradient (no Pluto art).
- **Home widths + News** (build -14): `.hc-col` flex 0.62, `.hcard-big` flex 1.85
  (239px vs 754px at 1440). News rail destination after Watch, full screen, QR sheet on tap.

### Next — the two NEW requests (NOT STARTED)
1. **Speed readout.** Put the current speed in the top-right of the trip widget on Home,
   next to the time on trip. There is already a mph figure on the Ride screen — the KPI strip
   `#map .kpi-strip` computes it in the trip tick (look for the `.kpi` mph value around
   `trip.miles` / the `tick` function near line 2934, where `tw-time`/`tw-miles` are set).
   Nothing new needs fetching — just surface that number in `.tripwidget`
   (`#tw-time` line 667, `#tw-miles` line 669, CSS at lines 172–175).
2. **Home screen restructure.** The About-me card is "too much real estate for me."
   He wants: weather as a widget at the top alongside the time-on-trip widget; then use the
   freed space for Watch and News options; "three bars" (he means three tiles/bars, probably
   Watch, News and something else — CONFIRM with him which third); and possibly move the
   "Why I drive" (About me) content to the top / demote it. **Ask him to confirm the exact
   three bars before building.**
   Current Home markup is lines 645–676: `.home-head` (greeting + `.tripwidget`), then
   `.home-body` → `#home-hero` (now playing) → `#home-cards` (rendered by `renderHome()`
   around line 1515: about / discover / weather cards, big Discover tile + `.hc-col` stack).

### Known open items / risks
- `api.rss2json.com` 429s — the Discover "What's happening" events feed still uses it and
  WILL break the same way. Move it to a Worker route like `/news` when it bites.
- `pluto.js` is in Pluto's feed order, not alphabetical — Little Stars still leads the Watch
  grid (it's a normal tile now). Offered to sort; not done.
- Ride screen's Overpass places list timed out intermittently in the devtools browser during
  the last checks — worth a glance on the iPad.
- Older backlog: real-iPad test (Home Screen install, Bluetooth, GPS, fresh Safari load to
  trigger the stale-build guard); vendor the 14 Wikimedia photos (~4–6MB) offline-proof;
  native SwiftUI app (blocked on Apple Developer approval); one-page Uber/Lyft pitch;
  robots.txt `Disallow: /` until the app ships; rotate the Cloudflare global key;
  `tools/refresh-pluto.sh` for stale Pluto lists.

### Build / deploy recipe
- Build stamp: `<meta name="build" content="rs-2026-12-27-N">` (next is -15); bump it.
- Validate JS: extract the last `<script>` to /tmp/app.js and `node --check`.
- Worker: `cd worker && CLOUDFLARE_API_KEY="$(cat ~/.cloudflare-token)"
  CLOUDFLARE_EMAIL="$CLOUDFLARE_EMAIL" npx --yes wrangler@4 deploy` (the account email lives in
  the local shell env, not in this repo).
- Local test: `python3 -m http.server 8788` (page ids in chrome-devtools are ephemeral —
  always open a new page).
- GitHub Pages takes ~1–2 min; verify with `curl "https://www.rideshare.t64.org/?cb=$(date +%s)"`
  and grep the `build` meta.

## Speed readout in the Home trip widget (2026-12-27, build -15)

- `.tripwidget` now has a `.tw-row` flex row: `#tw-time` left, new `#tw-speed` + `.tw-spu` ("mph")
  right, baseline-aligned. Label stays "Time on trip"; miles line unchanged below.
- Wired in `onPosition()` right after the Ride screen's `#trip-speed` write, same source
  (`trip.speed`, GPS `coords.speed * 2.23694`). Reset to "—" in `resetMapState()`.
- Widget min-width raised to clamp(180px,17vw,230px) so the row doesn't wrap.
- No new fetch, no new tokens (uses `--ink` / `--ink-dim`, defined in both themes).
- JS: node --check clean. Live verified: build rs-2026-12-27-15 serving.

## Home restructure — Weather up top, Watch + News bars (2026-12-27, build -16)

Sketch: Weather moves out of the card column to sit beside the trip widget at the
top; the two freed slots become **Watch** (upper) and **News** (lower) bars; About me leaves
Home entirely (the About screen + rail item stay).

- **Markup** (`#home .home-head`): new `.home-head-r` flex wrapper holding
  `button#home-wx.wxwidget.glass-card` (icon `#hww-i`, temp `#hww-t`, label "Weather",
  sub `#hww-s`) then the existing `.tripwidget`. Widget hides when `settings.show.weather === false`.
- **`renderHome()`**: cards are now `tv` (Watch · "Live TV" · "477 free channels · Pluto TV, news,
  movies") → `openGrid("tv")`, `news` (News · latest headline from the Worker `/news` feed ·
  source · "Albuquerque & New Mexico") → `show("news")`, and the big `discover` tile unchanged.
  About + Weather cards removed from Home.
- **`renderHomeWx()`** fills the top widget from `weatherData` (same `wxSummary()` + `spotCity.city`).
  `show("weather")` on tap. Called from `renderHome()`.
- **`loadHomeHeadline()`** — one `/news` fetch on first Home visit, cached for the session
  (`homeHeadline`, `homeHeadlineSrc`, `homeHeadlineTried`), re-renders Home when it lands.
  Called from `show("home")`. No new Worker route.
- **Light-theme home background bug fixed** (pre-existing): `applyHomeBg()` used to write
  `--home-bg: var(--bg)` inline on `<html>`, where the `:root` dark block wins — so "Auto"
  left a black home in light mode (dark ink on black). It now removes the inline property
  when there is no fixed swatch, so `#home{background:var(--home-bg, var(--bg))}` resolves
  against `body[data-theme="light"]` correctly.
- **Discover tile text on photos**: the big tile now gets `has-art`, so its `.hc-k/.hc-t/.hc-s`
  use the white-on-scrim colours in both themes (it was dark ink over the photo in light).
  Order fixed: `bgSrc` was read before it was assigned.
- `.hcard .hc-t` clamped to 2 lines (`.hcard-big .hc-t` 3) — a long headline no longer
  pushes the News bar's layout.
- Verified both themes at 1440×900, console clean; `node --check` clean;
  live build rs-2026-12-27-16 serving.

## About me widget + head-row overflow fix (2026-12-27, build -17)

**About me is back on Home**, demoted from the card to a compact widget in the head row.
`button#home-about.abwidget.glass-card` sits left of the Weather widget:
"Why I drive" / "ABOUT ME" / `#abw-s` = `PROFILE.name · PROFILE.rating★`. Tap → `show("about")`.
Filled by `renderHomeAbout()` (called from `renderHome()`); hidden when `settings.show.about === false`.

**Head row no longer runs off the right edge** (the "Good evening hidden" report — it was the
widgets being clipped by `#home{overflow:hidden}`, not the greeting).
- `.home-head` gets `flex-wrap:wrap`; `.greet{flex:1 1 240px; min-width:0;}`;
  `.home-head-r{flex:0 1 auto; min-width:0; margin-left:auto; flex-wrap:nowrap;}`.
- `.wxwidget{flex:0 1 auto; max-width:clamp(220px,30vw,340px);}` and `.hww-t` now
  ellipsis (`white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0`) so a
  long condition ("40° Thunderstorm…") shortens instead of pushing the row wide.
- `@media (max-width:900px)`: the three widgets drop to their own full-width row under the
  greeting, each `flex:1 1 0; min-width:0; padding:12px 14px;` — at 500px wide they were
  still clipping the trip widget before this.
- Do NOT use `flex:1 1 100%` inside that media query: below 700px `.home-head` is
  `flex-direction:column`, so a 100% basis turns into a 365px-tall stack.
- Verified 380 → 1366px wide, light + dark, console clean; live build rs-2026-12-27-17.

## Light-theme Home polish (2026-12-27, build -18)

**Light theme "off" look — the sky overlay.** The weather-driven `.home-sky` gradients were
written for the dark theme (they *lighten* a black page). Over `#f4f5f7` they read as a muddy
slate wash behind the greeting. Added light-theme overrides for the base layer and all seven
sky classes (`body[data-theme="light"] #home.sky-*.home-sky`) with much lower alphas
(.08–.18) so the page stays light. Dark theme untouched.

**Name no longer gray.** `.greet-sub` (the name line) was `color:var(--ink-dim)` — now
`var(--ink)` + `font-weight:600`. `.abwidget .abw-s` likewise now `var(--ink)`.

**About-me widget fixes:** it appended a "★" to `PROFILE.rating`, which already ends in ★
(rendered a doubled star) — removed. min-width raised to clamp(150px,15vw,210px) so the name
fits without the ellipsis cutting the name.

Verified light + dark at 1024 and 500 wide; live build rs-2026-12-27-18.

## Bigger greeting, name line removed (2026-12-27, build -19)

Per work order: the name/rating line under "Good evening." is gone — the About-me widget in
the head row already carries name + rating.

- Removed `#greet-sub` markup, its two writers (`applyProfile`, `applyPlatform`) and the
  `.greet-sub` CSS. `applyPlatform`'s `sub` var had no other reader — dropped too.
- **Greeting goes big**: `.greet h1` now `clamp(38px,6vw,78px)` (was 30–58).
- To give it room, `.greet{flex:1 1 420px}` means the three widgets wrap to their own
  right-aligned row beneath it in the normal desktop layout (at 1024 they sat in the same
  row and the greeting was squeezed to 286px and wrapped to two lines). Under 900px the
  widget row is already full-width from build -17.
- `.greet{flex:0 0 auto}` in the ≤700px block — the head is `flex-direction:column` there,
  so a 420px flex-basis becomes a 420px *height* and leaves a big empty gap.
- Verified 500px and 1024px, light + dark; live build rs-2026-12-27-19.

## Greeting back in one row with the widgets (2026-12-27, build -20)

"Good evening." must sit in the same row as the widgets. Build -19's 420px basis
pushed them to a second row — reverted that part.

- `.greet{flex:1 1 240px; min-width:0;}` again, so the widgets stay beside it on one line.
- `.greet h1{font-size:clamp(30px,4.4vw,66px); white-space:nowrap;}` — it stays single-line
  sharing the row (nowrap stops the old two-line wrap at ~1024). `white-space:normal` under
  700px where the head is a column and it has the full width.
- Verified 1024 (one row, greeting + 3 widgets) and 500 (greeting, widgets below);
  live build rs-2026-12-27-20.

## Privacy scrub of the About-me data (2026-12-27, build -21)

The repo is public (`github.com/dev-pruitt/rideshare`) and the site is live, so the
hard-coded personal profile is gone from the source.

- `PROFILE` defaults are now all empty (`name:""`, no tagline/rating/stats/badges).
  `ABOUT_TEXT` is `""`. Nothing about the driver is hard-coded any more — it is entered
  per device in Settings → About me and stays in that device's localStorage.
- New `PROFILE_NAME_FALLBACK` ("Your name") / `PROFILE_EMPTY_STORY` ("Add a little about
  yourself in Settings → About me.") so the About screen and the About-me widget are not
  blank on a fresh device.
- `fillAbout()` hides the tagline pill, the facts row and the badges row when they have no
  values (they used to render an empty "Star rating" card). `renderHomeAbout()` joins only
  the fields that have a value, so the widget reads "Your name" (not "Your name · ").
- Settings placeholders changed from the real examples (Gold award driver · Uber Pro /
  300 5-Star Trips / 1 Year with Uber) to neutral ones.
- `PROJECT_NOTES.md`: removed the driver's name, the rating/trip/tenure figures, the about
  text, the Cloudflare account id and account email, and the icloud/t64 login hints. The
  Cloudflare deploy recipe now reads the email from `$CLOUDFLARE_EMAIL` instead.
- Verified a fresh browser profile: Home widget shows no personal text, About screen reads
  "Your name" + the placeholder story with no facts/badges; `node --check` clean.

## Loudness engine — radio and TV at the same volume (2026-12-27, build -23)

**The report** (first live client test): Pluto very quiet over Bluetooth; Lofi
(Litt Live, the default) skipping/static with audio lag; some TV channels
"struggling".

**Diagnosis (measured, not guessed):**
- Bluetooth was innocent. Pulled a live Pluto segment through /pluto/proxy,
  decrypted it (AES-128, openssl), measured EBU R128: **−31.9 LUFS, peak −14.9 dB**.
  Lofi measured **−8.9 LUFS** — a 23 dB gap, audible on speakers too, not a BT artifact.
- The skipping: das-sa39.cdnstream1.com (Litt Live) delivers in **1 burst/sec**
  (16 KB then dead air, 44 gaps >0.5 s in 45 s, some 1–2 s). Throughput is fine
  (≈3× the 128 kbps bitrate); it's pacing. Two simultaneous connections showed the
  identical pattern → server-side. RP and KEXP had 1 stall in 45 s on the same
  machine. No app-side cause found; playChannel teardown is clean. Fix = swap the
  row to a steadier station (still open).
- "Struggling" channels: not dead ids — 30/30 random pluto.js ids returned valid
  playlists. Suspect the Worker proxy buffering each 5 s segment fully before
  replying (0.5–1.2 s per segment round-trip). Streaming the body through
  (`return new Response(r.body…)`) is the queued lever if stalls persist.

**The fix — per-channel gain, measured channel by channel:**
- `tools/gen-gain-map.py` measures every stream with ffmpeg ebur128: all 50
  music streams (−7.9…−22.5 LUFS, median −12.4) and all 477 Pluto channel ids
  (220 usable, −15.3…−47.6, median −22.9). Emits `gain.js` =
  `window.GAIN_MAP = { music: {...}, tv: {...} }`, target −11 LUFS, boost
  clamped to +16 dB, never attenuates (0 dB floor).
- `index.html` gains a Web Audio loudness engine: `MediaElementSource →
  GainNode → DynamicsCompressor(threshold −6, ratio 20 = limiter) → destination`,
  per element (audio/video), wired lazily on first play. `volApply(c)` runs in
  `playChannel` after teardown; the idle element's gain resets to 1.
- **CORS gate:** `createMediaElementSource` forces CORS mode, so hosts without
  `Access-Control-Allow-Origin` would go SILENT if wired. Verified with Origin
  probes; gated to direct playback: stupidpotato.com (Música Mexicana Clásica),
  icecast.walmradio.com (Classic Vinyl HD), stream0.wfmu.org, cdn.vegasplus.us,
  archive.org + media.w3.org movies. Unmeasured music channels also stay direct.
  Unmapped Pluto ids get the median +8 dB lift (they're all proxied, CORS-clean).
- Twitch iframes bypass the graph (untouchable, and already loud).
- iOS: AudioContext created/resumed on pointerdown.
- Radio Browser discovered stations are intentionally not mapped (unknown urls).

**Verification:** node --check clean; live build rs-2026-12-27-23 serving; gain.js
live (8 KB). In-car listening test still pending — expect Pluto ≈ music now, with
the limiter catching any outlier's peaks.

**Caveats:** fixed gain from a single snapshot per channel — live TV loudness
varies by programme; the limiter keeps that from distorting, not from varying a
few dB. Radio streams drift less. If a specific channel still feels off, remeasure
with tools/gen-gain-map.py and bump the ?v=.

## Flat mode — the volume master switch (2026-12-28, build -1)

Devin's brief: don't find out mid-ride that the gain map misfires — build a
video-game-style master switch. Shipped two ways in, one shared state:

- **`settings.flatMode`** (persisted in `rs.settings.v1`). ON = every stream
  plays raw, exactly as before build -23. Survives reloads.
- **Settings toggle**: "Volume balancing" in the Experience section
  (ON = balancing active, OFF = flat). Settings itself is long-press-only, so
  riders can't reach it by tapping around.
- **In-car panic switch**: long-press (~1.5 s) the channel name on the player.
  Deliberately different from the wordmark gestures (tap=home, 3-tap=session
  reset, long-press=settings) and hard for a rider to hit by accident. Works
  mid-song with no navigation; status line reads "Flat volume · raw streams" /
  "Balanced volume".
- **Visible state**: a FLAT badge next to the channel name whenever flat mode
  is on — no guessing which mode the car is in.
- Implementation: `applyFlatMode()` toggles body.flat-mode (badge CSS), and
  `vol.applyMode()` parks every wired gain at 1 and the limiter threshold at
  0 dBFS (no reduction) — the Web Audio graph stays connected but passes
  through untouched; re-enabling rebalances instantly, no re-wiring.

**Also fixed in this build:** the limiter threshold was −6 dB, which would
audibly compress loud radio masters (they peak at/above −6). It's parked at
−1 dB now so it only catches true overshoot from boosted TV channels.

Verified: node --check clean; live build rs-2026-12-28-1 serving.

## Stress test run — desk battery (2026-12-28, worker v1e3aeb4)

Levels 1–4 driven against the live site in Chrome (iPad viewport, touch).

**Found & fixed (worker, deployed):**
1. **Open CORS proxy (Level 3 security).** `/pluto/proxy?url=` relayed ANY url
   with `access-control-allow-origin: *` — example.com fetched 200 through it.
   Anyone on the internet could ride our Worker. Fixed with a host allowlist
   (`*.pluto.tv`, `*.plutotv.net`), deny-by-default → 403 "host not allowed".
2. **AES key corruption (Level 4 combination abuse — the big one).** Pluto's
   key URL filename embeds the raw 16-byte key. Non-UTF-8 bytes in
   `rewritePlaylist`'s `r.text()` became U+FFFD replacement chars, so browsers
   requested a mangled key path, got an m3u8 back instead of the key, and every
   segment failed to decrypt: hls.js `fragParsingError` → FATAL → **"Channel
   unavailable"**. This is very plausibly the "some channels struggling" from
   the live test. Fixed with byte-safe latin1 escaping (`urlFromLatin1`,
   `fetchPreservingBytes`).
3. **Key endpoint lies about content-type.** Pluto returns the 16-byte key
   with `content-type: application/vnd.apple.mpegurl`, so our playlist-
   sniffing rewrote the KEY as a playlist. Now `.key` extensions and ≤64-byte
   mpegurl bodies pass through as `application/octet-stream`.

**Verified after fixes:** key fetch returns exactly 16 bytes matching upstream;
openssl-decrypted segment probes clean (5 s, 640×360 h264); browser playback
plays end-to-end; 14-channel surf marathon (4 s dwell) — 0 "Channel
unavailable", 12/14 reached Playing within ~3 s (2 still buffered at check time,
both played after).

**Found & fixed (app, build rs-2026-12-28-2):**
4. **Flat-mode long-press was unusable on a real touchscreen (Level 2 sloppy
   use).** ANY `pointermove` canceled the hold — a resting finger always drifts.
   Fixed: cancel only past 12 px of movement. Battery: micro-drift toggles ✓,
   60 px swipe cancels ✓, quick tap no-op ✓, 6-toggle storm perfectly
   alternating with zero ghost timers, localStorage stays in sync ✓,
   survives session reset AND hard reload ✓.

**Held up (no fix needed):**
- localStorage poison (garbage suffix, NaN, ±Infinity, 1e9 topSpace, prototype
  pollution keys, wrong types): loader never crashes, bad types ignored, only
  `flatMode === true` is honored, Infinity idle harmless.
- 6× Music↔Pluto flip storm at ~120 ms dwell: zero page errors, idle element
  gain resets, final state consistent; Worker proxy handled every id.
- Pause/change button storms (8 taps each): consistent end state.
- Rider-proofing: 40 random player taps + 10 fast double-taps on channel name —
  flat mode never toggled. Settings row unreachable without long-press.

**Known gaps (logged, not fixed tonight):**
- Sustained Slow-4G starvation eventually trips hls.js fatal → "Channel
  unavailable" with no auto-retry. Queued: one-shot re-load on fatal network
  error after ~5 s.
- CORB console noise from one cross-origin resource (harmless, cosmetic).
- Worker still buffers full segments before responding (added latency under
  congestion; the streaming-through fix remains the queued lever).
- `/nowplaying?url=` accepts any URL but returns only title/no-body — cannot
  exfiltrate content (verified: no body relay), low risk, add allowlist someday.

## Auto-recovery refinement (2026-12-28, build -3)

The last queued gap from the stress run: a fatal hls.js error stranded the rider
on "Channel unavailable" with no recourse. Shipped `hlsFatalRecover(c, d)`:

- Triggers ONLY on fatal NETWORK_ERROR / MEDIA_ERROR from the app's own hls
  error handler (other fatals still show Channel unavailable — a codec problem
  won't fix itself by reloading).
- One shot per channel attempt: tears down hls + the video element and replays
  the SAME channel silently after 4 s, status "Reconnecting…".
- Second fatal = genuinely down → Channel unavailable, no retry spin.
- `state.retryCount` resets on every user-initiated playChannel; the silent
  retry path preserves it (so the retry IS the second strike).
- The 4 s delayed replay re-checks `state.channel` — a rider who switched
  channels during the wait is never hijacked.

Verified live (browser, real playback):
- Healthy streams: 7 channels × several minutes, including 9-tile surf marathons
  — recovery never fired (it only sees fatal errors).
- Forced fatal #1 (killed manifest+segments for 40 s, healed before retry):
  Buffering… → Playing on the silent retry, 0 user action.
- Forced fatal #2 (40 s kill spanning the retry too): Channel unavailable after
  exactly one retry — no loop — and a retap of the same tile played instantly
  once the network healed.
- Recovery is re-armed per channel: the retap and the next channel both played.
- Console clean (only the pre-existing cosmetic CORB notice).

Remaining known gaps: Worker still buffers segments fully before responding
(streaming-through stays queued); CORB cosmetic noise; Twitch autoplay warning
in emulated hidden viewports only (never seen on-device).

## Launch website — `launch/` (2026-12-28)

Per the Stagelight playbook: a public marketing site in front of the app, for drivers.
Built in a new `launch/` folder so nothing at the existing URLs moves — the app stays at
repo root, untouched. At green light we do the swap (Stagelight pattern):

- `launch/index.html` → root landing (then the app moves to `/app.html`)
- `launch/guide.html` → driver's guide ("Set up Back Seat in your car")

**Pages as built:**
- **Landing:** hero ("Your back seat, running itself"), 6 feature cards with numbers
  verified against `channels.js` (54 music, 17 TV curated, 100+ Pluto, trip tracker,
  places+QR, weather/news, About-me), 4-step setup, a "No strings" grid (no ads,
  accounts, hardware, quotas, fees, tracking), FAQ `<details>` block, final CTA.
- **Guide:** Step 1 mount/power/Guided Access, Step 2 Add to Home Screen, Step 3
  Bluetooth pairing to the head unit, Step 4 driver settings via wordmark long-press
  (platform badge, About me ≤420 chars, idle, network), Step 5 between-rides (10-tap
  reset), honest running costs (50–100 MB/hr music), troubleshooting list.

**Visual system mirrors the app:** black bg, `#06c167` accent, same radii/borders/SF
font stack, dark-only (the launch pages are marketing-facing; app keeps both themes).

**Deliberately NOT done (green-light gate):** robots.txt stays `Disallow: /`, no
sitemap for the launch pages, no GSC changes, no URL swap. These are the flip switches
for launch day.

**Verified:** HTML parse clean on both files, served 200 via `python3 -m http.server`,
render-checked in Chrome at 834×1194 (hero + full page) — landing and guide both
read correctly. Not yet committed/pushed — awaiting Devin's review.

## Worker streaming-through (2026-12-28, worker e217ea42)

The last queued stress-gap: `/pluto/proxy` buffered each whole ~400 KB segment
(`await r.arrayBuffer()`) before responding — every segment paid the full
download as added latency (measured 0.5–1.2 s/segment, ≥25% of segment
duration). Now the segment response passes `r.body` straight through (keys,
16 bytes, still buffered — trivial), plus forwards upstream status and
`content-length`/`content-range`/`accept-ranges` so range requests behave.

**Measured after deploy:** TTFB 0.42–0.67 s against 0.66–0.91 s total download
per segment — bytes now reach the rider as they arrive instead of after the
full fetch. Decrypt integrity unchanged (key 16 B, segment → clean 5 s h264).
Browser: 8/8 channel surf all Playing within 4 s, console clean; 43 s soak
held a 5.2–13.1 s buffer (avg 9.1 s ahead) — the player now runs with real
slack instead of living hand-to-mouth.

Caveat: hls.js buffer behavior is ultimately upstream-bound; on a genuinely
starving link the auto-recovery from build -3 still covers the fatal path.

## Launch website v2 — Liquid Glass React build (`launch/scaffold/`, 2026-12-28)

Per Devin: "use /liquid-glass and /agent-skills-directory-guide". Rebuilt the landing
page on the real Liquid Glass UI kit (React 19 + Tailwind v4 + UI SDK, WebGL2 engine),
installed verbatim with `shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json`
into `launch/scaffold/` (Vite react-ts scaffold; static `launch/*.html` v1 kept as the
no-framework fallback).

Kit rules honored: glass on controls only (Nav buttons, hero CTAs, FAQ tab-lens + answer
card) — panels/grid are plain markup; words for choices, icons only inside feature cards
(Hugeicons); no engine edits; UI SDK + Hugeicons deps at the versions the CLI pinned.

**Known deviation:** deviating from "install, don't re-implement" only in tsconfig —
turned OFF `erasableSyntaxOnly` (Vite's react-ts default) because the kit's engine uses
parameter properties; that's config, not engine code.

Verified: `tsc -b && vite build` clean; render-checked in Chrome at desktop width —
glass buttons/cards/tabs draw with real WebGL rims, zero console errors; a11y tree
reads clean (tabs = radios with labels, cards have headings). Build output ~444 kB JS
(gzip 150 kB) + 102 kB CSS. Guide page (React, second page) not yet built; static
guide.html v1 covers it meanwhile. Links still point at `/` for "Open the app" —
unchanged until green light.

Deploy recipe (when Devin approves): build `launch/scaffold`, copy `dist/` to
`launch/` (or wherever the swap plan lands), push. NOT pushed yet.

## Public-readiness pass — static launch pages fixed + metadata (2026-12-28)

Devin: "push the fix now and get everything ready for public setup; React/app is 2.0."
So the STATIC launch pages (the live site of record at /launch/) got the fixes:

1. **L-04 for static (was still overflowing live):** no media queries existed at all.
   Added `@media (max-width:720px){ nav .links a:not(.btn){display:none} }` to
   index.html and posts.html (guide had only 2 links, no overflow). Verified 0px
   overflow at 390 and 320 on all three pages (was 83px on index, 18px on posts).
2. **Nav CTA contrast bug (pre-existing, caught by screenshot):** `nav .links a`
   (dim grey) outranked `.btn` (black text on green) → ~1.9:1 contrast on the
   "Open the app" pill in the nav on all 3 pages. Fixed with
   `nav .links a.btn{color:#000}`. Computed style now rgb(0,0,0) on rgb(6,193,103).
3. **og:image + canonical + twitter:card:** new `launch/og-card.png` (1200×630,
   PIL-generated: black canvas, green accent, hero headline). All 3 pages now have
   og:url, og:image(+w/h), twitter:card=summary_large_image, canonical.
   Canonicals point at /launch/ URLs until the green-light swap.
4. **LICENSE file created** (MIT, Copyright 2026 Devin Pruitt) — pages claimed
   "Open source (MIT)" but repo had no LICENSE.

Verified: HTML parse clean on all 3, link sanity, 0px overflow @390 and @320,
nav CTA #000 on accent, desktop + mobile screenshots OK.

**Not done (deliberate, green-light gate):** robots.txt still Disallow: /,
sitemap not submitted, no GSC touches, no URL swap. React build (launch/scaffold)
is 2.0 — not deployed, unchanged except prior commits.

## GO PUBLIC — robots flipped, sitemap live (2026-12-28)

Devin: "the current version is the version for public with a future rollout to
be the 2.0 app version." So the launch pages at /launch/ are the public site of
record; the React build (launch/scaffold) waits for the 2.0 root swap.

- robots.txt: Disallow: / -> Allow: / + Sitemap line pointing at
  https://www.rideshare.t64.org/launch/sitemap.xml
- sitemap.xml: public URLs for /launch/, /launch/guide.html, /launch/posts.html
  with lastmod 2026-12-28; 2.0 swap note kept in the comment (no /app.html yet —
  it would 404).
- Verified: both serve live after push.

BLOCKED: Google Search Console submission — the GSC connector token is revoked
(invalid_grant). Devin must re-auth the connector (or submit the sitemap by hand
at search.google.com/search-console -> Sitemaps -> https://www.rideshare.t64.org/launch/sitemap.xml).
The sitemap is already discoverable via robots.txt.

## Phase 1 — audio silent fix + Volume balancing row back in Settings (build rs-2026-12-28-4)

Devin: "fix audio still not working and the tools are not in the settings like we talked about."

### Root cause A — audio silent: Web Audio on a non-CORS element outputs zeroes
Console (live, playing Litt Live Lofi): `MediaElementAudioSource outputs zeroes due to
CORS access restrictions for https://das-sa39.cdnstream1.com/5582_128`.
The loudness engine called `ctx.createMediaElementSource(audio)` on the shared `<audio>`
element WITHOUT putting it in CORS mode → the graph outputs silence even though the
element reports "Playing". Proven in a controlled browser experiment on the same URL:
`peak=0` without `crossOrigin`, `peak=0.97` with `crossOrigin="anonymous"`.

**Fix:** the engine now has its own `audioEng` element (`crossOrigin="anonymous"`),
created at boot. Channels the engine can process (CORS-clean music + all Pluto) play
through `audioEng`; channels it cannot process (NO_CORS hosts, Twitch) still play
through the original plain `audio` element — unchanged behaviour. `audioActive(c)`
picks the element everywhere state is read (rail "playing", grid card, pause button,
stopAll). AudioContext resume on pointerdown unchanged.

Verified locally (8788, build -4): engine element plays in CORS mode (time advancing,
console clean), flat-mode on → still plays, non-CORS fallback (Música Mexicana
Clásica → stupidpotato.com) plays through the plain element as before.

### Root cause B — "tools not in settings": the Volume balancing row was wiped on open
`openSettings()` clears `#exp-rows` and calls `buildExpRows()` (7 nav toggles). The
Volume balancing row was appended ONCE at page load → the first Settings open erased it.
**Fix:** the row is now built inside `buildExpRows()` and reflects `settings.flatMode`
every time Settings opens. Verified: Settings → rows = Music, Watch, News, Ride,
Discover, Weather, About, **Volume balancing**; toggling flips settings.flatMode,
persists, and the reopened sheet shows the right state.

### Also fixed — corrupt saved topSpace
Dev's device had `topSpace: 1000000000` in localStorage (every screen pushed a billion
px down). Load now only accepts 0–120; out-of-range values fall back to the default 22.

### Known (pre-existing, not touched): shared `<video>` + Web Audio
Pluto video is wired into Web Audio via the shared `<video>` element (hls.js → MSE
blob, same-origin → fine). Once wired, a later non-Pluto direct-mp4 channel in the same
element can hit the same CORS zeroes. Separate from this fix; flag for the next pass.

## Phase 2 — Stagelight-style swap: landing at root, app at /app.html (2026-12-28)

Devin: "turn rideshare.t64.org into the landing home page like Stagelight, and build FAQ,
how it works, blogs, and the launch domain."

### What moved
- `index.html` (the app, 3.2k lines) → **`app.html`**. Manifest `start_url` → `./app.html`.
  Relative asset refs (channels.js, pluto.js, gain.js, icons, manifest) are all root-relative
  to the same directory, so nothing else changes. Stale-build guard uses `location.pathname`,
  so it self-checks /app.html.
- `launch/index.html` → **`index.html`** (root landing, canonical `https://www.rideshare.t64.org/`).
- `launch/guide.html` → **`guide.html`**; `launch/posts.html` → **`posts.html`**;
  `launch/og-card.png` → **`og-card.png`**.
- `launch/sitemap.xml` deleted; new root **`sitemap.xml`** (5 URLs: /, how-it-works, faq,
  guide, posts). robots.txt Sitemap → root sitemap. robots stays `Allow: /`.
- `launch/` keeps three noindex meta-refresh stubs (index/guide/posts) so the already-indexed
  /launch/ URLs 301-ish to the new root equivalents.

### New pages (static, same CSS tokens as the landing — no new system)
- **faq.html** — all 10 Q&As (moved off the landing) + FAQPage JSON-LD (10 questions,
  markup == visible). Landing now shows a 4-question teaser + "All ten questions →".
- **how-it-works.html** — the 4-step setup + "what the rider sees" cards.
- Landing nav now: Features · How it works · FAQ · Driver's guide · Notes · Open the app.
  guide + posts navs normalized to the same set (guide had no mobile media query — added).

### Verified locally (8788) then live
- links: 0 broken across the 6 pages (the `/` "broken" lines in my checker are just the
  directory root — it serves 200 in the browser).
- 390px + 320px: overflow 0 on all six; nav collapses to the CTA only; CTA visible.
- faq.html: 10 visible details, 10 JSON-LD questions, JSON parses.
- app.html: build -4, manifest resolves, 71 channels, 477 Pluto, GAIN_MAP present,
  overflow 0; playing a channel still works from /app.html.
- `/launch/` stub redirects to `/` in the browser (meta refresh).

## GSC — sitemap submitted (2026-12-28)

Devin submitted https://www.rideshare.t64.org/sitemap.xml by hand in the t64.org domain
property (sc-domain:t64.org). GSC drilldown: **Sitemap processed successfully**,
last read 12/28/26, **5 discovered pages** (= the 5 URLs in the root sitemap).
The list row briefly showed "Couldn't fetch" from the first attempt; the drilldown is the
authoritative view and shows success. The mcp-gsc connector is still unusable (token
revoked — every call rejected before reaching Google), so anything GSC-side is manual
until it is reconnected.

Still worth doing by hand: URL Inspection → "Request indexing" for /, /faq.html and
/how-it-works.html (the last two are brand-new URLs).

## GSC connector — re-auth done (2026-12-28)

The mcp-gsc connector had been failing because its OAuth refresh token
(`~/.config/gcloud/application_default_credentials.json`) was revoked — `invalid_grant`.
The server (`scalably-gsc-mcp`, patched to use ADC) and the OAuth client
(`~/.config/gsc/client_secret.json`, redirect http://localhost:8899) were intact.
Re-consented via PKCE device flow; new refresh token written to the same ADC file (0600).
Verified: token exchange 200; webmasters/v3/sites 200 — siteOwner on sc-domain:t64.org and
https://www.stagelight.t64.org/. Sitemaps API: rideshare sitemap submitted 22:56Z,
downloaded 22:56Z, 0 errors, not pending. URL inspection on / : "URL is unknown to Google"
(expected — just discovered via sitemap, not crawled yet).

The stale server process (started Dec 27 21:20, cached the dead token) was killed; Lumo
needs a restart to spawn a fresh one. After restart the connector should answer again —
its in-session calls were failing with a tool-name routing error before reaching the server.

To re-auth again if it ever expires: start the PKCE flow (client_secret.json, redirect
localhost:8899), consent in the signed-in Chrome, exchange code, write the ADC JSON.

## Phase 1b — Pluto silent: the video path had the same CORS trap (build rs-2026-12-28-5)

Devin: "what about the audio issues we had with pluto — did you fix them?" Answer: not
fully. Phase 1 fixed the CORS zeroes on the AUDIO element (music) only. The video path
still wired the shared `<video>` into Web Audio without CORS mode.

**Proven live:** clicking a Pluto tile → console: `MediaElementAudioSource outputs zeroes
due to CORS access restrictions for https://api.rideshare.t64.org/pluto/proxy?id=…`
(`video.crossOrigin` null). Controlled experiment, same Pluto stream, two video elements:
no crossOrigin → analyser peak 0 (silent); crossOrigin="anonymous" → peak 0.16.
The Worker sends `access-control-allow-origin: *`, so CORS mode is safe for Pluto.

**Fix (mirrors the audio split):** `videoEng` — a second `<video class="video">` created at
boot with `crossOrigin="anonymous"`, inserted after #video so the existing `.video` CSS
(theater, 16:9, video-mode) applies. `videoActive(c)` picks videoEng when volCanProcess(c)
is true (Pluto), else the plain #video (non-CORS curated channels, Twitch hides both).
All state checks (rail playing dot, card isLive, pause button, ended->next) use videoActive.
playChannel: both elements torn down; the chosen one is the only one shown; hls attaches to it.
stopAll tears both down. videoEng gets its own playing/waiting/error/ended listeners.

**Verified (build -5 local):** Pluto on videoEng: paused false, ready 4, state Playing,
zero CORS console warnings; analyser on the real graph peak 0.085 (was 0). Switch
Pluto → music → Pluto: element display toggles correct, no stuck video. Theater 1280x720
on videoEng. Pause→Play button works. Curated video channels all volCanProcess=false →
still play on the plain element (unchanged). node --check OK.

## Ride map fixes — blank map, no pan, no places (build rs-2026-12-28-6)

Devin: "the ride map does not allow the user to move the map around to find other locations
nor have we populated the map to show what is visible near the rider."

### Four bugs found (measured in a stubbed-GPS Playwright run)

1. **Map was a blank grey box.** `initMap()` runs from `startTrip()` — which fires on
   `show("home")` at boot, while the Ride screen is `display:none`. Leaflet measured a
   **0×0** container: 2 tiles, canvas 0×0, no place dots. A window resize magically fixed it
   (32 tiles, 895×709 canvas) — proof. **Fix:** `show("map")` now calls
   `map.invalidateSize()` + `schedulePlacesForView()` 50 ms later, every time the screen is
   shown.
2. **Map snapped back on every GPS tick.** `onPosition()` called `map.panTo()` unconditionally,
   so a drag was undone within a second (measured: drag → transform 290px, 2.5 s later → 0).
   **Fix:** `mapFollow` flag — true until `dragstart`, then the car no longer owns the view;
   a **Recenter** button appears (hidden again on click). `mapFollow` resets in `resetMapState`.
3. **Nothing to move the map with.** `zoomControl:false` meant no zoom buttons at all.
   **Fix:** a `.mapctl` stack on the map (top-right): **+ / − / Recenter**, theme tokens
   (`--surface-2`, `--ink`, `--line`), blur backdrop.
4. **Places only ever loaded once, for the car's position.** `placesFetched` latched at the
   first fix and `loadPlacesFor` used a fixed 1200 m radius. **Fix:** `moveend` →
   `refreshPlacesForView()` (350 ms debounce, keyed on centre+zoom): re-queries Overpass at
   the **map centre** with a radius derived from the viewport (`viewRadiusMeters`, 400 m–6 km).
   `fetchPlaces(lat, lon, radius)` / `loadPlacesAt(lat, lon, radius)`; `loadPlacesFor` keeps
   the 1200 m first load.

### Also fixed — "Map data not yet available" when zooming in
Esri's Canvas basemaps stop at **z16**; z17–19 return a grey "no data" tile (verified: 200 but
2521 bytes at z17-19 vs ~15 KB at z16). `maxNativeZoom: 16` on the tile layers makes Leaflet
upscale z16 instead; `maxZoom: 17` on the map caps it (was 19).

### Verified (build -6, stubbed GPS, 1194×834)
landed: 32 tiles, canvas 895×709, 30 places, 8 chips, controls present. Drag → pane stays
(no snap-back), Recenter shows → click → recentred & hidden. Zoom + works, no z17 tiles
requested (noData 0). Pan far → place names change (Sunrise Bank… → The Apothecary…), list
14, Overpass refetched. node --check OK.

## Settings: Force sync + Music/TV volume sliders (build rs-2026-12-28-7)

Devin asked for two things in Settings:
1. "the option to force sync with fixes and/or updates"
2. "a volume control for the music and the TV shows with the defaults pre-set"

### Force sync (Maintenance)
A **Sync now** button beside a status line ("Checks for a newer build now…
Current: rs-…"). On click: clears the 60 s throttle (`buildChecked = 0`), fetches
`app.html?buildcheck=<ts>` with `cache:no-store` + `Pragma:no-cache`, and parses the
`<meta name="build">` stamp.
- **Different build** → writes `rs.reloading`, then `location.replace(pathname + "?sync=<ts>")`
  — a fresh URL defeats the GitHub Pages HTML TTL; the stale-build guard would normally
  only notice on visibilitychange/focus.
- **Same build** → clears Cache Storage (if any) and shows "Up to date — build rs-…".
- **Offline** → "Could not reach the server — check the connection."
At startup a `?sync=` URL is stripped with `history.replaceState` so the address bar stays clean.

### Volume sliders (Sound section, above Screen)
Two range inputs, 0–100 in steps of 5, default **80 %** each (`settings.musicVol` /
`settings.tvVol`, persisted in `rs.settings.v1`, validated 0–100 on load):
- **Music** → both `audio` and `audioEng` `.volume`
- **TV** → both `video` and `videoEng` `.volume`
`applyUserVolume()` runs on startup and on every `input` event; the readout updates live.
Using the element's own `.volume` covers the plain element AND the CORS Web Audio path,
since the gain node sits downstream and its multiplier still applies. Twitch (iframe) has
no volume hook — unchanged.

### Verified (build -7, Playwright)
- Settings opens via wordmark long-press: Source section shows "Music volume 80% / TV volume 80%",
  sliders rendered, both themes (light + dark) read correctly.
- Slider change → element volumes 0.3 / 0.55, labels 30% / 55%, localStorage `musicVol:30`,
  `tvVol:55`; reload restores 0.3 / 0.55.
- Force sync, same build → "Up to date — build rs-2026-12-28-7".
- Force sync, mocked newer build (rs-TEST-99) → navigates to `?sync=<ts>`, reloads, URL cleaned
  back to `/app.html`; no console errors.

## Watch test chips gone, Full screen (was Theater), 3-tap reset, greeting centred (build rs-2026-12-28-8)

1. **Test chips removed from Watch.** The chips are Pluto **categories**, so the two junk
   ones were Pluto rows: `Testing` → *Closed Caption Test 3* (`5f9b017d037a30000730c68e`)
   and `Test Test Test` → *P+ VLL* (`683f67fde5f82715941c047b`). Dropped both rows from
   `pluto.js` (477 → 475) — the chips go with them. `?v=2` → `?v=3` so the tablet refetches.
   Verified: chips no longer include Testing / Test Test Test; All (475).
   Other seasonal categories (Halloween Hits, Season's Greetings) are real Pluto categories
   and were left alone — say if you want those gone too.

2. **"Theater" → "Full screen".** Button label, exit label ("Exit full screen"), and the
   other user-facing strings. Internal class names (`theater`, `theater-ui`) unchanged to
   avoid a risky rename.

3. **Settings now fade in full screen after 5 s, a tap brings them back.**
   `showTheaterUi()` used to add `theater-ui` and never remove it. Now it starts a
   `FULLSCREEN_UI_MS = 5000` timer → `hideTheaterUi()` removes the class (the meta bar has
   `transition:opacity .18s`). A tap on the picture re-shows it and restarts the timer
   (`pointerup` on #player, including the video). Verified: bar visible on enter → gone
   after 5.6 s → tap → visible.

4. **3-tap reset in full screen.** New invisible `#fs-reset` pad over the stage
   (`opacity:0; background:transparent; z-index:1`, meta bar `z-index:2`). Three quick
   pointerdowns in a 1.4 s window call the same `resetSession()` as the wordmark triple-tap
   (back to Home, default channel, theater cleared). Verified: 3 taps in full screen →
   screen `home`, theater false, channel back to Litt Live Lofi. (The pad also wakes the
   bar because the first tap calls `showTheaterUi()`.)

5. **Greeting centred with the small tiles.** `.home-head` `align-items:flex-start` →
   `center`; the h1 is now vertically centred against `.home-head-r` at 1194 and 1024 px;
   below 900 the row still wraps and nothing overflows (0 px at 1194/1024/900/760).

Build stamp -8. node --check both app.html script and pluto.js OK.

## Build -9 (rs-2026-12-29-9) — Watch highlight back, ad-free claims out, Discover goes live, data usage report

Four things from the backlog, all in one pass. `app.html` + the four site pages.

1. **Pluto highlight banner is back at the top of Watch.**
   `ec89bdb9` deleted the old `.tv-banner` because it was just `list[0]` (Pluto's feed
   order — hence a kids channel every time). Rebuilt as `.tv-hero` / `.tvh-*`, but picked
   properly: pooled from the larger categories (`cats[k] >= 6`), seeded by the date
   (`year*372 + month*31 + day`) so it changes daily and is stable while the screen is
   open, and it only shows on the `All` chip view (as before). 16:9 `featuredImage` art
   behind a dark scrim, LIVE NOW dot top-right, name + category, round play button.
   Verified at 1194: 183 px tall, `CBS News New York`, no overflow.
   Note: the pulseDot keyframes were NOT restored — the dot is static.

2. **"Ad-free" claims removed from the site.** Music stations and Pluto carry their own
   ads, so the promise was false. Stripped from `index.html` (meta description, og:desc,
   the hero pill, the "No ads" card in the `nos` grid, and the "ad network" lead is now
   "no accounts, no hardware, nothing sold to your passengers" with a plain aside that
   the streams themselves carry ads) and from the `posts.html` footer. `faq.html`,
   `how-it-works.html`, `guide.html` had no such claim. `grep -i "ad-free\|no ads"`
   comes back empty.

3. **Discover is now live, 15 miles around the device.**
   - Overpass query: `tourism = attraction|museum|viewpoint|gallery|zoo|aquarium|theme_park`,
     `historic = castle|ruins|fort|archaeological_site|monument`, `leisure = nature_reserve|garden`,
     `around:24140` (15 mi), `out center tags 120`, same three-host fallback as the map.
   - `historic=memorial` is deliberately **out**: OSM is full of "… Historical Marker" nodes
     and they swamped the real stops in the first test (that test returned 24 markers/paths).
   - Ranking: `final = dist - (wikipedia ? 6 : 0)` — notable first, then close. A
     `DISCOVER_JUNK` regex drops trailheads, fallout shelters, wrecks, "Site of historic …"
     and a couple of local one-offs. Bare `historic=monument` with no `wikipedia`/`heritage`
     is dropped too (that is a plaque).
   - City name from Nominatim reverse (zoom 10), best-effort; events feed now queries
     `<city> events festival concert` instead of hard-coded Albuquerque.
   - Wired from `onPosition()` → `loadDiscoverAt(lat, lon)`; the guard is a 2-decimal key
     (~1 km), so it refreshes as you drive. `discoverLoading` prevents pile-ups; a failed
     query clears the key so the next GPS tick retries.
   - The hand-picked Albuquerque list stays as the no-GPS / offline fallback, and
     `fillSpots()` still renders it on boot.
   - Verified with a stubbed Albuquerque fix: 24 spots, real names (KiMo Theater, Maxwell
     Museum, UNM Art Museum, BioPark), title `Discover · Albuquerque`, 0 overflow.
   - Site copy: `index.html` "Nearby places" card and `how-it-works.html` Discover card
     now say OpenStreetMap + 15 miles. No "hand-picked" wording left.

4. **Data usage report in Settings** (new section between Sound and Screen).
   - A media element can't report bytes, so the tracker counts *seconds played* per kind
     and multiplies by that kind's bitrate: music **16 000 B/s** (128 kbps), TV
     **130 000 B/s** (Pluto's lowest variant, `bw(1042180)` measured from the playlist).
     "Other" is real bytes: `window.fetch` is wrapped and each response is cloned to
     `arrayBuffer()` for its `byteLength` (news, map places, Discover, worker calls).
   - `setInterval(duTick, 1000)`; skips paused elements and `dt <= 0 || dt > 3` (seeks and
     stall gaps add nothing). Stored in `rs.datausage.v1`.
   - Billing period: `settings.duResetDay` (1–28, in `rs.settings.v1`). `duPeriodStart()`
     returns midnight of the most recent reset day on or before today; `duRoll()` zeroes
     the counters when that moves past `periodStart`. "Reset now" starts a fresh period
     from today.
   - Verified: 4 s of audio → 64 002 B counted (16 KB/s ✓); reset → 0 B; reset day 15 →
     "Since Dec 15 · resets on the 15th each month", counters zeroed.
   - **Bug found and fixed during the test:** the block was first placed before
     `var settings = …` and threw `Cannot read properties of undefined (reading 'duResetDay')`;
     moved after `saveSettings`. Then `DU_ELS` captured `audio`/`video` at definition time
     (they are declared further down) so the counter read 0 — replaced with a `duEls()`
     lookup per tick. Worth remembering: this file's `var`s are not hoisted in the order
     you expect.
   - Both themes checked: `.du-cell` uses `var(--surface-2)` + `var(--line)` so no new
     tokens were needed.

Build stamp rs-2026-12-29-9. `node --check` on the extracted script, `channels.js`, `pluto.js` OK.

## Build -10 (rs-2026-12-29-10) — stress test of the -9 surface

Ran the code-stress-test-suite against the four -9 changes. Three real defects found and
fixed; the rest held.

**Fixed:**
1. **Corrupt `rs.datausage.v1` rendered `NaN B` and `Since Invalid Date`.** `du.music =
   duSaved.music || 0` passed a negative number / string through, so `duFmt(-1e9)` printed
   `-1000000000 B` and `new Date("x")` printed Invalid Date. Added `duNum()` (finite, >= 0
   else 0) for all four fields, a non-finite guard in `duFmt`, and a date guard in
   `duPaint` that rebuilds `periodStart` if it is unparseable. Verified: seeded garbage
   (`periodStart:"x", music:-1e9, tv:null, other:"abc"`) → `248 KB`, `0 B`, `Since Dec 1`.
2. **No timeout on Discover's Overpass fetch → `discoverLoading` could wedge true.**
   `discoverQuery` had no AbortController; a host that accepts and hangs would leave
   `discoverLoading = true` forever and every later GPS tick returns early at the
   `if (discoverLoading) return` guard — Discover frozen on the fallback list until reload.
   Added a 12 s AbortController per host (same pattern the map uses). Verified with a
   first-call-hangs stub: aborted at 12 s → second host answered → `Second Try Museum`.
3. **Malformed Overpass elements could throw inside the render pass.** `discoverSpotsFrom`
   assumed `el.tags` is an object and `t.name` a string; `tags:null` / numeric names threw
   (`DISCOVER_JUNK.test(123)` → coerce works but `.trim()` on a number did not). Added
   `Array.isArray(elements)` guard, `typeof el === "object"` guard, `tags` type guard, and
   `String(...).trim()` for the name. Verified: nulls, numeric tags, way-with-center,
   missing coords → 0 errors, falls back to the curated list.

**Held (no defect):**
- Worker `/pluto/proxy` allowlist: `evil.example` → 403, `127.0.0.1` → 403, no args → 400.
- `/health` 61 urls → 400 "too many urls"; weird input → 200 with `ok:false`; `/apd/area`
  garbage → 400; unknown path → 404; OPTIONS → 204 with CORS.
- Note: `/health` and `/nowplaying` accept ANY url (they still fetch it server-side) — the
  SSRF surface is a 403 from the metadata IP, but the request is made. Low risk (read-only
  probe, no body returned beyond status/type). Worth an allowlist if it ever matters.
- XSS: hostile `<img onerror>` and `"><script>` in profile fields and in OSM `name` both
  render escaped (0 injected imgs/scripts, no alert). `esc()` covers all 4 `innerHTML`
  sinks that interpolate external data.
- Rapid nav (40 clicks) leaves exactly one `.screen.active`; 12 rapid tile clicks leave
  2 video + 2 audio elements (the engines), no buildup.
- Corrupt `rs.settings.v1` (topSpace 1e9, vols out of range, duResetDay 99) → 22px,
  defaults, no errors. Quota-exhausted localStorage → `saveSettings` swallows, app alive.
- Every screen at 760 px and 320 px → 0 overflow. Data-usage grid stays 4-up at 760.
- Profile `maxlength` (40 / 60 / 420) holds under UI typing; only programmatic `.value`
  bypassed it (not reachable by a user).

Build stamp rs-2026-12-29-10. node --check OK.

## Build -11 (rs-2026-12-29-11) — Worker SSRF guard on /health and /nowplaying

Closed the weak point left by the -10 stress test.

`/health?urls=…` and `/nowplaying?url=` fetched any URL the caller sent, server-side — an
open fetch primitive. Added `urlAllowed()` (worker/src/index.js, section 0) and applied it
to both handlers **before** any fetch:

- protocol must be http(s) — blocks `file:`, `ftp:`, `javascript:` …
- blocks `localhost`, `*.localhost`, `*.local`, `*.internal`, `*.home.arpa`
- blocks single-label hostnames (intranet boxes)
- blocks IPv4 literals in loopback / RFC1918 / link-local 169.254 / CGNAT 100.64–127 /
  multicast-reserved >= 224, and any IPv6 literal (`[::1]`)
- everything else (public radio hosts) passes — Radio Browser hands out arbitrary station
  domains, so a hostname allowlist would break discovery

Failure is a 400 `{"error":"url not allowed"}` (health also echoes the offending url);
nothing is fetched.

Verified live (deployed rideshare-api, version 261f0f3b):
- `/nowplaying?url=169.254.169.254` → **400** (was 200 with `"no icy-metaint header"`)
- `/health?urls=` metadata / 127.0.0.1 / 10.x / 172.16 / 192.168 / [::1] / file:// /
  `metadata.google.internal` / `intranet` → **400**
- good station: `/nowplaying` → 200 `"Jinsang - september rain"`; `/health` → 200 ok
- `/apd/area`, `/news`, `/pluto/proxy` untouched → 200.
- App path re-checked in Chromium: playing a music station still gets the ICY title
  (`pl-track` = "Jinsang - september rain") through the guarded route — 200.

Guard unit-tested against 18 URLs (public pass, private/loopback/IPv6/single-label/meta
fail): all pass.

## Build -12 (rs-2026-12-29-12) — Discover follows the car (GPS watch was dead on Discover)

Found while verifying the "Discover updates as I drive" promise on a moving fix:
`show()` only started the GPS watch on **home** and **map**; every other screen called
`stopTrip()`, which clears the watch. So the moment you tapped Discover the watch died —
no new fixes arrived and the list froze at the last Home fix. (The `loadDiscoverAt` call
in `onPosition` was fine; the watch simply never fired on that screen.)

Fixes, all in `app.html`:
1. `show()`: `if (name === "map" || name === "home" || name === "discover") startTrip();`
   Discover now keeps the watch alive (same ride timer as Home/Ride).
2. Re-query throttle in `loadDiscoverAt`: 6 s minimum between Overpass calls on top of the
   ~1 km key. A 1 Hz GPS stream at ~1 km granularity was firing a query every second.
   Measured: 20 s of driving at 1 Hz → 4 re-queries instead of ~20.
3. City label re-geocoded when you have moved > 9 mi from the last lookup (was: once ever,
   so the title stayed on the starting town for the whole ride). Verified: driving north
   from Albuquerque → "Discover · Sandoval County".
4. `paintDiscoverSpots` skips the DOM rebuild when the ranked name list is unchanged —
   the grid was being rebuilt every ~1 km, flickering the photos.

Verified in Chromium with a moving stubbed fix (35.0844,−106.6504 → +0.05°/step):
- at start: 1 query, Albuquerque list (KiMo, Maxwell, UNM Art Museum);
- after driving: 5 queries total (4 re-queries, throttled), list changed to
  La Cieneguilla Petroglyphs / El Rancho de las Golondrinas / Peña Geoglyph, title
  "Discover · Sandoval County", 0 errors;
- leave to Weather (watch cleared) → return to Discover → move → query fires again
  (watch resumed); title back to "Discover · Albuquerque".
Node --check OK. Build stamp rs-2026-12-29-12.

## Build -13 (rs-2026-12-29-13) — Discover events move to Worker /events (last third-party relay gone)

The Discover "What's happening" list was the last thing going through `api.rss2json.com`,
which 429s when hot. Now it is a Worker route, same shape as `/news`.

**Worker `GET /events?city=<name>`** (deployed, version 07d097d3):
- fetches Bing News RSS with the city query server-side
  (`bing.com/news/search?q=<city>+events+festival+concert&format=RSS`),
  parses `<item>` blocks, decodes entities, sorts newest-first;
- title filter `EVENTS_KEEP` keeps event-ish headlines; if nothing matches a quiet
  week it falls back to the unfiltered list so the screen is never empty; slice 12;
- city param sanitised to `[A-Za-z .'-]`, 60 chars, default Albuquerque.
  Hostile input is stripped, not echoed into the feed.
- Google News RSS is **not** usable from the Worker (it times out from Cloudflare's
  egress — `/health` probe returns AbortError), which is why Bing is the source.
  Note Bing RSS answers 206 for range probes — that is why `/health` shows `ok:false`
  while the body is fine (200/206 both accepted in the handler).

**App** (`app.html`): `loadEvents()` now `fetch(WORKER_BASE + "/events?city=" + city)`.
No `rss2json` left in the app (only a comment mentioning the old route). The News
screen comment corrected (it already used Worker `/news`).

Verified live:
- `/events?city=Albuquerque` → 200, 5 event headlines (Holiday music…, Bands of
  Enchantment, Festival Flamenco, Lil Jon Party in the Park); `?city=Denver` → 11;
  no city → default Albuquerque; hostile city → sanitised, 0 items, 200.
- Chromium at 1194: Discover renders 2 event cards (variable per week), 24 OSM spots,
  `/events` → 200, zero rss2json calls, 0 page errors.

Build stamp rs-2026-12-29-13; node --check OK on app script and worker.

## Build -14 (rs-2026-12-29-14) — default station is now Yacht Rock (was Lo-Fi)

`DEFAULT_CHANNEL` in `app.html` → `"yacht-rock"`; new row in `channels.js`:
`{ id: "yacht-rock", name: "LITT Live Yacht Rock", short: "YR", category: "music",
tag: "Classic", accent: "#2a9d8f", url: "https://das-sa39.cdnstream1.com/5605_128",
note: "Soft rock · 70s–80s" }` — same LITT Live CDN host as the Lo-Fi default
(das-sa39.cdnstream1.com), verified HTTPS + `Access-Control-Allow-Origin` echo, 128 kbps
MP3, so the CORS audio engine path works without changes.

- The old Lo-Fi row stays in the table (id `lofi-chill`, still under the `Lo-Fi` chip) —
  only the reset default moved. Channel count 54 → 55 music rows.
- `channels.js?v=7` → `?v=8` so the new table is fetched, not the cached one.
- Site copy: "54 hand-picked stations" → "55" in `index.html` and `how-it-works.html`.
- Verified in Chromium at 1194: `window.CHANNELS.length` 72 (55 music), `yacht-rock`
  present, Settings → **Reset now** lands the player on `LITT Live Yacht Rock` and the
  ICY reader shows a live track (`Michael McDonald - Sweet Freedom (Live)`), 0 page errors.

Build stamp rs-2026-12-29-14.

## Build -15 (rs-2026-12-29-15) — Home trip widget taps through to Ride

The "Time on trip" widget on Home was a plain `<div>` — the About and Weather widgets
next to it were already buttons that navigate. Made it a `<button id="home-trip">` with
`aria-label="Ride timer — open the Ride screen"` and wired
`$("home-trip").addEventListener("click", function(){ show("map"); })` next to the
weather/about handlers. Going through `show("map")` means the same path as the rail's
Ride button: the GPS watch is already alive from Home, `invalidateSize()` fires, and the
places list schedules for the viewport — no special-casing.

CSS: `.tripwidget` got `appearance:none; font:inherit; color:inherit; text-align:left;
white-space:nowrap; cursor:pointer; transition:transform .12s` plus `:active{scale(.99)}`
and `:focus-visible` outline, so the card looks and measures the same as before.

Verified at 1194: BUTTON, cursor pointer, 203×108 (unchanged), 0 overflow; click →
`map` active, 32 leaflet tiles painted, 0 page errors. Light and dark both screenshot
checked (card tokens unchanged, text white on dark, ink on light). At 760: 199 px wide,
0 overflow. Build stamp rs-2026-12-29-15.

## Build -16 (rs-2026-12-29-16) — reset only on purpose: no more screen-wide triple-tap

Two complaints, both real:

1. **The full-screen reset pad was the whole screen** — `body.theater #fs-reset{inset:0}`
   covered the entire picture, so a rider tapping around in full-screen video could trip a
   reset after three taps. Now a corner hotspot: `top:0; left:0; width:120px; height:100px`
   (still `z-index:1`, under the meta bar, so the real buttons work). Three quick taps in
   the top-left corner reset; three taps anywhere else on the picture just show the bar.
2. **The old document-wide 10-tap reset was still live** (`RESET_TAPS = 10, RESET_WINDOW
   = 3000`, `document.addEventListener("pointerdown", …)`) — so ten idle taps anywhere in
   the app wiped the session. Removed the listener and the two constants; the only reset
   paths left are the wordmark triple-tap, the full-screen corner hotspot, and Settings →
   Reset now (`resetAll()` kept for that button). `var taps = []` kept because
   `resetSession()` clears it and the swallow-click guard still uses `swallowUntil`.

**Docs said 10-tap** — the FAQ (visible + JSON-LD), the guide, and the landing page all
described the removed gesture. Rewritten to the wordmark triple-tap (and the corner in
full screen). `grep -ri "10-tap\|ten times\|10 times"` across all five pages → none.

Verified in Chromium at 1194: 10 taps mid-screen → no reset (player still on Litt Live
Lofi); wordmark triple-tap → home + LITT Live Yacht Rock (the new default); full-screen
hotspot 120×100 (was 1194×834), centre triple-tap → stays in theatre, top-left triple-tap
→ exits and resets to home. 0 page errors. Build stamp rs-2026-12-29-16.

## Build -17 (rs-2026-12-29-17) — Safety card follows the device; Worker /area

The safety card was an Albuquerque-only template with fixed numbers ("1,013 violent",
"3,956 property", "72 murders", population 559,192). It now loads from the device's
actual position.

**Worker `GET /area?lat=&lon=`** (deployed, version cecb87b0):
- Census geocoder (`geocoding.geo.census.gov`, no key) → state / state abbr / county /
  incorporated place.
- FBI Crime Data Explorer `summarized/state/<abbr>/<slug>` for violent-crime,
  property-crime, homicide, monthly rates per 100,000 — an annual rate is the sum of 12.
  Picks the newest year with all 12 months (2025 in testing), plus the US rate for the
  same year.
- Result cached per state for 12 h (`fbiCache`) — the USA.gov key allows ~10 calls per
  window (DEMO_KEY is shared and was 429ing by the end of testing; a real key can be
  set as the `USAGOV_KEY` secret).
- NM only: also returns the APD `AreaCommand` (reuses the extracted `apdAreaFor`).
- `apd/area` was refactored to share `apdAreaFor()` — same response shape as before.

**App** (`app.html`): `paintSafety()` now renders from `AREA` (kicker "Albuquerque, NM",
title "APD Valley Area Command" in NM or "Staying safe in <place>" elsewhere, three
figures = state violent/property/homicide for the year, body says the state is the
smallest area the FBI publishes for every state and gives the national rate + ratio,
source line). QR chips: NM keeps APD / Crime data / Non-emergency; other states get
"FBI crime data" + "Local police". `loadSafetyAt(lat, lon)` is called from
`onPosition` next to `loadDiscoverAt`, keyed on 0.1° so it reloads when you change area.
`APD_AREA_NAME` is gone; `openSafetyQr()` unchanged.

Verified:
- `/area?lat=35.0844&lon=-106.6504` → NM / Bernalillo / Albuquerque, apd "Valley",
  stats 2025: 650 violent, 2,363 property, 9 homicide, US 330 / 1,552 / 4.35.
- `/area?lat=39.7392&lon=-104.9903` → CO / Denver / Denver, apd null,
  stats 2025: 442 / 2,238 / 4.
- Chromium at 1194: Albuquerque → "APD Valley Area Command", 650 / 2,363 / 9;
  Denver → "Staying safe in Denver", 442 / 2,238 / 4, chips FBI crime data + Local police.
  Light + dark screenshots OK, 0 overflow, 0 page errors. Before any fix the card shows
  the "once the device has a location fix…" copy.

Build stamp rs-2026-12-29-17.

## Build -18 (rs-2026-12-29-18) — Watch +3.5 dB; Twitch gets its own chip

**Loudness test in the car: 50% music = 100% Watch.** The two sliders were not
comparable — Watch needed the music slider's output at full scale to match.
`volGainFor()` now multiplies every Pluto gain by `WATCH_TRIM = 1.5` (+3.5 dB)
before the limiter, so 50% music ≈ 50% Watch. Curated video rows are not wired
through the engine (no entry in gain.js music/tv), so they already pass through
at 1.0 and were left alone — Twitch iframes cannot be touched at all.

**Burnt Peanut in every category.** The Twitch row is a `channels.js` row, not a
Pluto row, and `plutoRender()` bundled it into `shown` on every chip — the splice
ran for whatever category was selected, so it showed up inside News + Opinion,
Reality, etc. Now:
- `twitchRows()` / `TWITCH_TAG = "Twitch"` — one source for the Twitch rows.
- New chip **Twitch (1)** sits second, right after `All (476)`.
- `plutoFiltered()` returns `[]` for the Twitch chip; that chip fills from
  `twitchRows()` instead.
- The alphabetic splice only runs on the `All` chip.
- `Show more` counts the right pool per chip (All = Pluto + Twitch; Twitch = 1).
Verified in Chromium at 1194: All → 25 tiles incl. TheBurntPeanut_247;
Twitch chip → 1 tile; News + Opinion → 0 Peanut tiles; 0 page errors.

Build stamp rs-2026-12-29-18. `node --check` OK.

## Build -19 (rs-2026-12-29-19) — volume sliders actually drive gain; TV to 200%

**The report:** TV still "super quiet even at 100% in settings".

**Cause — two layers:**
1. The slider only set `element.volume` (max 1.0). 100% was not louder than the
   old full volume; the only lift was the +3.5 dB `WATCH_TRIM`. Not enough.
2. The gain node was set to `volGainFor(c)` and never multiplied by the slider.

**Fix:** `applyUserVolume()` now multiplies the gain node by the slider
(`volGainFor(c) * userVol(...)`), so 100% is gain×1 on top of the trim and the
slider can push past the element ceiling. `userVol()` clamps to 2.0; the TV
slider max is now **200** (`tvVol` load validation 0–200), hint text says push
to 200% if still quiet. Element `.volume` still gets the 0–1 share for the
unprocessed channels (no-CORS, Twitch iframes untouched). Limiter stays at −1 dB
ahead of the gain node so the loud end compresses instead of clipping.
`volApply` re-applies `volGainFor * userVol` on channel switch so the slider is
not lost when the next channel wires.

Verified in Chromium: at 80% TV gain 3.54; slider → 200% → gain 8.85 (2.5×,
+8 dB), label reads 200%; 0 page errors. `node --check` OK.

Build stamp rs-2026-12-29-19.

## Build -20 (rs-2026-12-29-20) — build number visible in the app

Devin: "start adding build numbers to the app updates please."

Two places show the stamp, so a rider-side check is one glance:
- **Settings** header subtitle now ends with the build (`id="set-build"`,
  "…closes when a ride starts · rs-2026-12-29-20"). Filled in `openSettings()`
  from `BUILD_STAMP`.
- **About screen** footer line `#about-build` — "BUILD RS-2026-12-29-20",
  set in `fillAbout()` (so it also refreshes after a profile save). New CSS
  `#about .about-build` uses `--ink-dim` (already a token in both themes).

Verified in Chromium: About shows "Build rs-2026-12-29-20" visible; Settings
subtitle shows "rs-2026-12-29-20"; 0 page errors; node --check OK.

## Build -21 (rs-2026-12-29-21) — readable version label ("v21"); Balloon Fiesta photo fixed

**Version label.** Devin: "i was thinking more of version 20.2, idk what or how to
read the current setup." The stamp stays `rs-YYYY-MM-DD-N` (the stale-build guard
compares strings; keeping it date-ordered is what makes that work), and the UI now
shows the short version: `BUILD_VER` = the trailing N from the stamp. Settings
subtitle reads **v21**, About reads **Build v21**. So: `rs-2026-12-29-21` = v21.
The `-N` is a counter across days (it is not reset per day, so 21 today means the
21st build), and *nothing* is a dot-release yet — if a second fix ships same-day
it just becomes v22. If a real `20.2`-style scheme is wanted, say so and I'll
switch the stamp to `YYYY.MMDD.N`.

**Balloon Fiesta Park photo was a dead Wikimedia URL (404)** → the app's
onerror fallback showed the 🎈 icon. Replaced the `img` in the ALBUQUERQUE spot
row with a verified-good Commons file (`International_Balloon_Fiesta_at_the_
Balloon_Fiesta_Park_..._2019.jpg`, 960px thumb, 200 image/jpeg). Re-checked all
14 spot photo URLs with curl — every one returns 200 now.

Verified in Chromium: About "Build v21", Settings "v21", 0 page errors,
Discover spot photos all `complete && naturalWidth>0`. `node --check` OK.

## Build -22 (rs-2026-12-29-22) — TV volume slider actually works now (the IndexSizeError)

**The report:** TV still quiet at 200% — "sounds like before the update."

**Root cause (found with a live probe):** `applyUserVolume()` did

    video.volume = tv; videoEng.volume = tv;     // tv = 2.0 at 200%

`.volume` only accepts 0..1, so ANY slider value above 100 threw
`IndexSizeError`. The throw jumped to the `catch`, so `videoEng.volume` was
never set AND — the real damage — the whole function aborted before the
`vol.gains.video.gain.value = ...` line ran. The gain node was never told
about the slider at all. That is why 100% and 200% sounded identical to the
old build: the Web Audio gain stayed at whatever volApply had last set.

**Fix (one line each):** clamp the element volume to 1 before assigning:

    audio.volume = Math.min(1, mv);  audioEng.volume = Math.min(1, mv);
    video.volume = Math.min(1, tv);  videoEng.volume = Math.min(1, tv);

The gain node still gets the full 0–2 multiplier (`volGainFor * userVol`),
so 200% = 2× gain. Verified in Chromium: slider 80→200 sets gain node
3.54→8.85 with 0 page errors; slider 0→gain 0.

**Lesson:** a `try/catch` around a DOM setter that can throw silently kills
every line after it. `.volume = 2` throws IndexSizeError, the catch swallows
it, and the gain-node assignment never runs. Clamp inputs at the setter; do
not rely on try/catch to hide an out-of-range value.

Build stamp rs-2026-12-29-22.

## Build -23 (rs-2026-12-29-23) — Sound model: one volume, ceiling, passenger controls (spec only)

**Status: SPEC AGREED, NOT BUILT.** Written after two real rides (2026-12-29).

### What the rides showed

Music and TV are mastered at different loudness, so one car volume cannot serve
both. Chasing the quieter TV meant raising the car to 30 and dragging the app
music slider to 15% — two attenuators fighting. Not an audio-quality bug: a
source-leveling bug. (The ride-2 "magnet noise" breakup is NOT explained by
this and is NOT fixed by this spec — reproduce at the new ladder, wired vs
Bluetooth, before blaming the app.)

### What already exists (verified in app.html at build -22)

- `gain.js` — EBU R128 measured map, target **-11 LUFS**, music and TV both.
  Generated by tools/gen-gain-map.py. `volGainFor()` applies it per channel.
- `WATCH_TRIM = 1.5` (+3.5 dB) on top for all TV — from a car measurement
  ("50% music ~ 100% Watch"). This is the current music/TV level match.
- `vol` chain: source -> gain node -> DynamicsCompressor (hard limiter,
  threshold -1) -> destination. `volCanProcess()` skips CORS-less hosts and
  Twitch (they play raw).
- `applyUserVolume()` (line ~2084) applies `volGainFor(c) * userVol(field)`.
  `userVol()` = `settings[field]/100`, clamped 0..2.
- Sliders: `#vol-music` (0-100, `musicVol`), `#vol-tv` (0-200, `tvVol`) in
  Settings > Sound, both bound by `bindVolSlider()`.
- `settings.idleMs` (1 min / 90 s / 2 min / Never) — **existing behavior is
  "return to Home"** (`armIdle()` -> `show("home")`), NOT dim, NOT sleep.
  Do not overload it.
- `body.theater` / `body.theater-ui` — full-screen watch mode; the meta bar
  shows on tap. Natural home for passenger controls.

### The decisions (this is the spec)

1. **One volume.** Collapse `musicVol` + `tvVol` into a single `masterVol`.
   One slider, one `applyUserVolume()`. Per-source sliders removed.
2. **Cap the multiplier at 1.0.** `userVol()` clamps to 1, not 2. Kill the
   200% state: after build -22 the element was clamped but the gain node still
   got the full 0-2 multiplier, so 200% is still 2x gain today. Fix that.
   `settings.tvVol` saved as 200 in rs.settings.v1 -> clamp on load.
3. **WATCH_TRIM is the calibration knob.** The level match is already a
   constant; re-measure it, don't build a new normalizer.
4. **Master ceiling (driver).** New `settings.masterVol`, driver-only in the
   Settings modal. Passenger volume is bounded by it:
   `effective = min(masterVol, passengerVol)`.
5. **Passenger controls** (back seat): volume (0..ceiling) + **Light**, four
   stops: Max / Medium / Low / Off. Off = standby: audio stops, screen dark.
   Brightness is a **CSS veil only** (opacity overlay 0/.35/.65/1.0) — a PWA
   cannot touch panel brightness. Say so in the UI copy.
6. **Standby is not the idle timer.** `idleMs` keeps its "back to Home"
   behavior. Off/standby is a separate manual state with a wake gesture (tap).
7. **Placement of passenger controls is still open.** Recommendation:
   `body.theater` UI. Deferred, non-blocking.
8. **Ladder shifts, accepted.** Matching music down to TV moves the car
   ladder up (old 10/14/18 -> ~26/28/30). Re-measure once after the change and
   log the new numbers here.

### Task order

1. `userVol()` clamp to 1; migrate saved `tvVol:200` on load.
2. Re-measure `WATCH_TRIM` in the car at the new single-volume setting.
3. Collapse to `masterVol`; remove the per-source slider UI.
4. `settings.masterVol` ceiling in the Settings modal.
5. Passenger volume bounded by ceiling.
6. Light control (Max/Medium/Low/Off), Off = standby (audio off, dark veil).
7. Re-calibrate the car-volume ladder; record numbers here.

### Open

- Where the passenger controls render.
- Ride-2 magnet-noise remains unattributed.

## Build -24 (rs-2026-12-29-24) — volume ceiling + passenger volume/light controls

Built on top of the spec in the build -23 section (that spec is now IMPLEMENTED,
items 1–6). Two things shipped:

**Volume model is now two-tier.**
- `settings.masterVol` = the CEILING (driver-only, Settings → Sound). Slider
  0–100, default 100. Because music and TV are level-matched (WAATCH_TRIM +
  gain map), one ceiling covers both.
- `settings.passengerVol` = the live level, set by the back-seat control.
  `userVol()` = `min(masterVol, passengerVol)/100`, clamped to 1.
- A stored `passengerVol` above the ceiling is clamped on load, and moving the
  ceiling re-clamps the passenger control live (verified: ceiling 40 while
  passenger is at 100 → passenger drops to 40, slider max 40).
- The old `musicVol`/`tvVol` fields are gone (build -23). Migration reads
  `masterVol` first, else `musicVol`, into `masterVol`.

**Passenger controls (back seat), in the player dock under the controls row.**
- `#passdock` — Volume slider (`#vol-pass`, max = the ceiling) + Light, four
  stops: Max / Medium / Low / Off. All persisted in rs.settings.v1.
- `settings.light` drives `#dim-veil`, a fixed full-screen black layer over the
  whole app (z-index 9000): opacity 0 / .35 / .65 / 1 for max/medium/low/off.
  It is a CSS veil, NOT panel brightness — a PWA cannot touch the display
  backlight. Off sets pointer-events:auto so a tap on the veil wakes it back
  to Max; `body.standby` is toggled with it.
- Off = standby: pauses audio + both video elements; waking resumes the
  current channel.
- `syncPassengerUi()` paints the dock + veil; called from openSettings(), from
  every control change, and once at boot (before show("home")).

### Bugs found and fixed during the build

- `.passseg` had to be its own class. The shared `.seg button` selectors
  (applyPlatform / theme) toggle `.on` across ALL `.seg button` — with the dock
  using `.seg` too, all four light buttons went `on` at once and the theme
  switch would have repainted them. Renamed to `.passseg`; only the dock's own
  syncPassengerUi() sets `.on` now.
- Theme contrast: in the theater player the meta block forces white text, which
  leaked into the dock; and `.passdock` labels used `--ink-dim` (#5c626e) on
  the light panel = 3.4:1. Both themes now measured AA: dark lab/seg 8.0:1,
  on 21:1; light lab/seg 17.2:1, on 18.7:1 (on = --ink bg, --invert text).
- Light theme "on" needed its own rule: `body[data-theme="light"]
  .passdock .passseg button{color:var(--ink)}` out-specifies the two-class
  `.on` rule, so without it the active pill was #111214 on #111214.

### Still open

- Where the passenger controls render: the dock is on the PLAYER screen (under
  the controls row) — works for music AND video. In full-screen theater the
  dock is inside the meta bar that fades after 5 s (a tap brings it back).
  If the driver wants them on every screen / in the rail instead, that is a
  placement change, not a control change.
- Ride-2 magnet-noise remains unattributed. Unaffected by this build.
- WATCH_TRIM still needs a re-measure in the car at the new single-volume
  ladder (old 10/14/18 → expect ~26/28/30).

## Build -25 (rs-2026-12-29-25) — light/power in the rail + top-right; volume row

**The dock is gone.** Devin: "light feature needs to be on the left bar or in
the top right as a /liquid-glass power button. vol can live there if we make
one for tv as well."

### What shipped

- **Light/power button** — `#rail-power`, last item in the rail (pinned to the
  bottom by `margin-top:auto`), and `#tp-light`, a 44px round glass-ish button
  top-right fixed in full-screen (shown by `body.theater #theater-panel`).
  One tap cycles **Max → Medium → Low → Off → Max** (`cycleLight()`), label
  under the rail button reads the current level ("Max"/"Medium"/"Low"/"Off").
  Same state (`settings.light`) drives both buttons and the `#dim-veil`.
- **Volume** — `#vol-pass` slider + % readout now in `#volrow` on the player
  screen, under the controls row. Shows in the regular player AND in full
  screen (it's inside `.meta`), and is the same control for music and TV —
  there is only one volume since build -23 (`masterVol` ceiling +
  `passengerVol` level, `userVol()` = min of the two, clamped to 1).
  `vol-pass` max is set from the ceiling; the slider writes `passengerVol`.
- `syncPassengerUi()` now also paints the volume row (value + % label) and the
  rail/theater light buttons; still called from openSettings(), every control
  change, and at boot.
- Off = standby as before: pauses audio + both video, veil at opacity 1 takes
  the taps, tapping the veil wakes to Max.

### Known light-theme issue (pre-existing, NOT introduced here)

Light theme rail: `.railbtn` colour is `--ink-dim` (#5c626e) on the rail's
rgba(255,255,255,.82) over #f4f5f7 → **2.61:1**. Every rail button has this
(the light theme's `--ink-dim` is too light for the rail), so the new power
button matches the other eight. Fix belongs in the light-theme rail token, not
in this build. Dark theme is 7.37:1.

### Not done / open

- **/liquid-glass skill could not be used.** The skill exists on disk
  (~/.claude/skills/liquid-glass/SKILL.md) but the agent's skill list does not
  offer it — `use_skill` returns "Unknown skill". Its own rule #4 requires
  React 19 + Tailwind v4 + an `@/` alias, and this app is one vanilla
  app.html, so the components can't be installed as-is anyway. The buttons use
  the app's own glass treatment (rgba white + backdrop-filter blur) instead.
  If real liquid glass is wanted it is a framework decision, not a swap.
- The TV grid didn't render its Pluto cards in the local test session (the
  pchips render but no `.card` rows), so full-screen theater could not be
  entered through the UI in that test; `body.theater` was toggled directly to
  verify the top-right button (44px, top 34, right 1176 of 1194 viewport).
  This looks like a local/test-session issue, not a build -25 change — recheck
  on the iPad.
- Ride-2 magnet-noise still unattributed. WATCH_TRIM still needs a car
  re-measure at the new ladder.

### Files touched

app.html: `<style>` passenger-controls block (replaced the `.passdock`
rules with the rail/theater `.volrow` + `#rail-power` + `#theater-panel`
rules), `#rail` got `#rail-power` at the end, `#theater-panel` added after
`</nav>`, the `.passdock` markup removed from the player, `#volrow` added
under the player `.controls`, and the JS passenger block rewritten
(`LIGHT_ORDER`, `LIGHT_NAMES`, `lightIndex()`, `cycleLight()`,
`syncPassengerUi()` + volume row sync, `vol-pass` input handler).

## Build -27 (rs-2026-12-29-27) — light button out of the rail, floating top-right

Devin: "i dont want it in the bar at all." (after -25 put it at the bottom of
the rail and -26 moved it to the top — the case covers the rail's edges either
way.)

- **Removed `#rail-power` from the nav entirely.** The rail is back to its 9
  items (wordmark + 8 nav buttons).
- **`#light-panel` / `#tp-light` is now the only light control**, a floating
  pill top-right (`position:fixed; top:calc(var(--safe-top)+10px); right:16px;
  z-index:60`) on **every** screen, not just full screen. It shows the state
  text ("Max"/"Medium"/"Low"/"Off") next to the power icon — `#tp-light-lbl`.
  Same cycle: Max -> Medium -> Low -> Off -> Max. Still drives `#dim-veil`,
  still wakes on a veil tap.
- **Home exception:** the home header widgets (trip/weather/about) reach the
  top-right corner, so `body.home-screen #light-panel{top:calc(var(--safe-top)
  + 130px)}` drops the button over the hero's top-right instead. `home-screen`
  is a new body class toggled by `show()` (`name === "home"`). Verified no
  overlap with the hero's "Choose ›" affordance.
- Verified: rail has no `#rail-power`; button visible on home/music/news/map/
  theater; cycles + veil + wake; contrast 21:1 dark / 17:1 light; console clean.
- Full screen: the pill turns white-on-picture (same as the other theater
  controls) via `body.theater #tp-light`.

### Still open

- Ride-2 magnet-noise remains unattributed. WATCH_TRIM still needs a car
  re-measure at the new ladder.
- Light-theme rail contrast (2.6:1 on `--ink-dim`) is still a pre-existing
  issue for the rail buttons — untouched.
- The TV grid didn't render its Pluto cards in the local Chromium session
  (pchips only) — recheck on the iPad.

## Build -28 (rs-2026-12-29-28) — light card on Home, sun icon, standby clock

Devin: "i dont like the home screen placment lets place it under the news and
make the width of the watch and news smaller to fit it ... change the icon to
a sun and when it gets to the lowest setting everything mutes ... stand by
idle like a dim clock and mention to tap to re activate the screen."

- **Home: the light control is now a card in the left column, under News**
  (`#home-light`, class `hcard hcard-sm hcard-light`, label "Light", value
  "Max"/"Medium"/"Low"/"Off", sub "Tap to cycle"). Built in `renderHome()`
  right after the Watch and News cards. Watch/News cards are shorter:
  `.hc-col .hcard-sm{flex:0.78 1 0}` and `.hcard-light{flex:0.62 1 0}` so all
  three stack in the column (242px wide, 115px each, no overflow).
  `syncPassengerUi()` keeps `#home-light-t` in step with `settings.light`.
- **Icon: sun, not the power glyph** — `#tp-light` is a circle + 8 rays.
  The floating top-right pill is otherwise unchanged (still on every screen
  except Home's card now carries it; the pill on Home was moved down the
  page in -27 and is still there).
- **Off (lowest) mutes everything**: `muteForStandby()` now also sets
  `.muted = true` on audio/video/videoEng. `playChannel()` re-applies
  `muted` if a channel is changed while standby is on (a new channel must
  not start making noise). Waking clears the mute and resumes.
- **Standby = dim clock**: `#dim-veil` now centers `#standby-face` — a big
  dim clock (`#standby-time`, 1s `setInterval` started by `applyLight()` when
  light === "off", stopped otherwise) plus `#standby-hint` "Tap to wake".
  Colour `rgba(255,255,255,.55)` on black = 6.3:1 (was .30 = 2.5:1, too dim
  to read — bumped after measuring). Tapping the veil still wakes to Max.
- Verified in Chromium: light card present + in the left column below News;
  cycle Max->Medium->Low->Off; clock shows + hint reads "Tap to wake";
  standby mutes audio (muted true) and waking clears it; sun icon is 1 circle
  + 8 rays; console clean.

### Still open

- Ride-2 magnet-noise remains unattributed. WATCH_TRIM still needs a car
  re-measure at the new ladder.
- Light-theme rail contrast (2.6:1 on `--ink-dim`) is still a pre-existing
  issue for the rail buttons — untouched.
- The TV grid didn't render its Pluto cards in the local Chromium session
  (pchips only) — recheck on the iPad.

## Build -29 (rs-2026-12-29-29) — home light card is half height; pill back except Home

Devin: "the pill was fine everywhere else. It was just the home screen, it
living in that random spot did not make sense. The home button should be the
same links/width as the Watch/News cards, but half as tall."

- **Floating pill restored** on every screen, with its label sync and click
  handler re-added (they were deleted along with the pill in the interim edit).
  New rule hides it on Home: `body.home-screen #light-panel{display:none;}` —
  the `home-screen` body class from -27 drives it.
- **Home light card**: same width as Watch/News (242px in the left column),
  HALF the height. First attempt (`flex:0.5` then `0.39`) lost to the later
  `.hc-col .hcard-sm{flex:0.78}` rule; fixed with `.hc-col .hcard-light` at
  **flex-grow 0.25** — tuned empirically in the browser (0.25 → 137/137/71,
  ratio 0.52; closest to half). Comment in the CSS explains the specificity.
- Verified in Chromium: pill hidden on Home, visible + working on Music/News/
  theater (cycles Max->Medium->Low->Off, veil + wake); light card 137/137/71;
  console clean.

### Still open

- Ride-2 magnet-noise remains unattributed. WATCH_TRIM still needs a car
  re-measure at the new ladder.
- Light-theme rail contrast (2.6:1 on `--ink-dim`) is still a pre-existing
  issue for the rail buttons — untouched.
- The TV grid didn't render its Pluto cards in the local Chromium session
  (pchips only) — recheck on the iPad.

## Build -30 (rs-2026-12-29-30) — fixed the crushed text in the half-height light card

Devin: "the text format look off for the new button on my ipad."

**Root cause:** two collisions in the shared card CSS.
1. `.hcard` carries `padding:clamp(14px,1.6vw,22px)` — 19px top AND bottom ate
   38 of the card's 71px, leaving ~33px for three text lines that need ~56px.
2. The shared `.hcard .hc-t` title is a `-webkit-box` with
   `-webkit-line-clamp:2`. Inside the short flex item its box collapsed to
   4-6px tall — the "Max"/"Medium" text rendered as a sliver.

**Fix (`.hc-col .hcard-light` rules, all outranking the shared rules):**
- Own padding `8px 18px` and `flex:0.3` (card is now 58px: 144/144/58 in the
  column — still about half height).
- Title: `display:block; -webkit-line-clamp:unset; overflow:visible;
  font-size:20px; line-height:1.15; margin-top:2px` — the clamp had to be
  explicitly unset because `-webkit-line-clamp:none` did NOT undo it.
- Subtitle hidden at this size (`.hc-col .hcard-light .hc-s{display:none}`).
- Verified: title 23px tall at top 25, "Light" label intact, no overflow,
  cycle still works (Max->Medium->...), console clean.

**Lesson:** a `-webkit-line-clamp` box inside a too-short flex item does not
just truncate — it collapses. Cards that shrink below the clamp's line budget
need `display:block; -webkit-line-clamp:unset; overflow:visible` on the
clamped child, not just a smaller font.

### Still open

- Ride-2 magnet-noise remains unattributed. WATCH_TRIM still needs a car
  re-measure at the new ladder.
- Light-theme rail contrast (2.6:1 on `--ink-dim`) is still a pre-existing
  issue for the rail buttons — untouched.
- The TV grid didn't render its Pluto cards in the local Chromium session
  (pchips only) — recheck on the iPad.

## Build -31 — music playback errors diagnosed; five stations moved off http

Devin: "find out why the music was making an error when playing — check Cloudflare."

### What was checked and cleared

- **Worker healthy.** `wrangler tail` on rideshare-api: every request
  `outcome: ok`, zero exceptions. `/health` sweep of all 54 music URLs:
  53/54 return 200/206 with an audio content-type. Cloudflare was not
  the fault. (The only `ok:false` was oldies2/amperwave returning a
  transient 503 to the probe — the browser plays it fine, verified.)
- Full browser sweep of the 54 music streams on the live https origin:
  49 play clean on the CORS engine element; the 5 "failures" are the
  three NO_CORS hosts (their CORS *probe* logs an error but the app's
  fallback path plays them — noise, not failure) plus two stations that
  played on retry.

### Root cause of the passenger-visible error

Five `.977` (streamtheworld) music rows used plain `http://` URLs on the
https site — mixed content. Chrome auto-upgrades them to https (console
warning, still plays), but **Safari/iPad does not upgrade subresource
audio reliably** → `ERR_FAILED` → "Channel unavailable". Stations:
hitz977, mix977, country977, oldies977, smoothjazz.

### Fix

- `channels.js`: the five URLs `http://` → `https://` (same hosts,
  verified each returns 206 audio/mpeg over https). `channels.js?v=9`.
- `app.html`: cache-buster v8 → v9, build stamp bump.
- Verified locally (8788): all five `canplay` with the crossOrigin
  engine element; zero mixed-content warnings in the console.

### Also found (not yet fixed)

- 4 music rows are missing from `GAIN_MAP.music`: `yacht-rock` (the
  default station!), `lazeta`, `wfmu`, `wnyc`. `volCanProcess()` returns
  false for anything unmapped, so these play RAW on the plain element —
  audible but not loudness-matched. Regenerate `gain.js` with
  tools/gen-gain-map.py to include them.
- The CORS console errors from the NO_CORS probe could be silenced by
  probing before wiring, cosmetic only.

## Build -31b — station logos in the music grid + gain-map gaps closed

Devin: "close the open items … three items identify the active channel, the
gray one we can remove … can we get images to load on the music side too,
instead of LF it's the logo the link came from."

### Open items closed

1. **Gain-map gaps.** Measured the four unmapped stations with ffmpeg
   ebur128 (target −11 LUFS): yacht-rock −10.2 → 0.0 (it was already
   level), lazeta −24.5 → +13.5, wfmu −19.4 → +8.4, wnyc −23.3 → +12.3.
   `gain.js` regenerated (surgical patch, Pluto tv map untouched), ?v=2.
   Note: wfmu still bypasses the engine (NO_CORS host) — its map entry
   is dormant until its host sends CORS.
2. **Console noise.** The NO_CORS CORS-probe errors seen during testing
   came from the test harness, not the app path — the app never wires
   NO_CORS hosts into Web Audio. No code change needed.

### Card indicators

The playing card had three signals: green ring/gradient (.playing), red
"● LIVE" ::after, and the gray note text swapped for "● now playing".
Removed the gray swap (isLive var deleted with it). Ring + LIVE badge
unchanged.

### Station logos

- All 54 music rows carry `logo:` URLs. Source: Radio Browser
  `/json/stations/byurl?url=` (21 hits), broadcaster favicons verified
  by HEAD/Range (13 more), Google's faviconV2 service for the rest.
- **Caveats (honest art, not invented):** kisscountry shows the generic
  Radiomast logo; hiphop100/elpatron/lamega/latin2 show the parent brand
  (iHeart / La Musica); 80s977 etc. share the 977music.com icon. Real
  per-station art can replace them later.
- Renderer: `renderCards` mounts `<img class="dot-img">` inside the
  accent badge; `.dot` is position:relative; on load the letters hide,
  on error the img is removed and the colored letters stay. Lazy,
  non-blocking, zero layout shift.
- Verified on 8788: 55 cards, ~50 logos loaded first paint, 0 failures,
  player unaffected.

### Still open

- Ride-2 magnet-noise remains unattributed; WATCH_TRIM car re-measure.
- Light-theme rail contrast (pre-existing).
- TV grid Pluto render check on the iPad.
- Real-iPad test tomorrow: mixed-content fix (−31), logos, new gain map.

## Build -32 — reset clears the dim veil, Light card emoji, more Discover stops, RP removed

Devin (iPad feedback): triple-tap reset "does not change the screen dim back";
wanted more Discover stops on Home; wanted a sun emoji on the Light button's
right blank side; RP stations not playing — remove them.

### Fixes

1. **Reset/dim bug.** `resetSession()` reset everything except the light
   level, so a dim/standby veil survived the triple-tap. It now calls
   `setLight("max")` first — both entry points (wordmark, theater corner)
   share the function. Verified: cycle to Off, tap light card back, veil
   returns to 0.
2. **Sun emoji.** `.hcard-light .hc-k` is a flex row; a ☀️
   (#home-light-e) sits right-aligned in the blank side, matching the
   widget emoji style. Measured ~19px from the card edge.
3. **Discover stops.** Rotation grew 25 → 32. Added: KiMo Theatre, ABQ
   Uptown, International Balloon Museum, Central Ave Neon Row, Old Town
   Plaza Park, Albuquerque Little Theatre, Twisters South Valley. Every
   img came from a Commons file search and was load-verified
   (HTTP 200 + image/*) before shipping — no invented art.
4. **Radio Paradise removed.** The five rp-* rows are gone from
   channels.js (49 music rows now) and the gain map pruned to 49 keys;
   station-count copy on the landing pages 55 → 50. DEFAULT_CHANNEL was
   yacht-rock already, so the reset path is unaffected.

### Still open

- Ride-2 magnet-noise remains unattributed; WATCH_TRIM car re-measure.
- Light-theme rail contrast (pre-existing).
- TV grid Pluto render check on the iPad.
- Real-iPad test: −31 mixed-content fix, logos, gain map, plus these.

## Website: app screenshots (2026-12-29)

Devin: "add mock up images of the app onto the website."

**What shipped.** Nine real captures of the running app, taken at the iPad 11"
landscape size (1194×834) with Chrome headless via CDP, then downscaled to
1000px-wide WebP in `shots/web/` (9 files, ~364 KB total — small enough for
GitHub Pages).

- `shots/web/{home,music,player,watch,map,discover,weather,news,about}.webp`
- `tools/capture-shots.py` — regenerates them. Drives Chrome headless, seeds a
  demo driver profile into `rs.profile.v1` so the About screen and the About-me
  widget are not empty, seeds an Albuquerque geolocation so Ride and Weather
  show real data, then walks the rail with `show()` and captures each screen.
  Run from the repo root: `python3 tools/capture-shots.py`.
- `.gitignore` — `shots/*.png` (the 2.7 MB originals stay local; only the WebP
  set is committed).

**index.html** — new `#screens` section between the hero and Features: a
big iPad-styled frame showing the selected screen, a caption line, and a
9-thumbnail strip (`aria-pressed` on the active one, arrow-key navigation
between them, click swaps `#shot-main` and `#shot-cap`). "Screens" added to the
nav, between Features and How it works.

**how-it-works.html** — the "What the rider sees" emoji cards were replaced
with the four real screens (Music, Watch, Ride, Discover) in `.shotcard`
frames — same copy, no emoji.

**Two layout bugs caught while verifying.** `.thumbs` with `margin:0 auto`
inside a grid parent sized to max-content on a 390px viewport (408px of
horizontal overflow) — fixed with `width:100%` plus `minmax(0,1fr)` on the
`.shots` track, and `repeat(auto-fill, …)` for a predictable column count.
Verified: 0 overflow at 390px, thumbs resolve to 4 columns at 104px.

**Checked.** All 9 images return 200 over `python3 -m http.server 8788`; zero
broken `naturalWidth`, zero horizontal overflow at 390 / 1280; thumbnail click
swaps the main image and caption; keyboard arrows work. No theme block exists
on the static pages (they are dark-only), so the light-theme rule does not
apply here. `sitemap.xml` lastmods bumped to 2026-12-29.

## Website v2: screens woven into the page design (2026-12-29)

Devin: "i wanted the screens to be more appropriately placed throughout the
design of the site, not just thrown on the homepage." The thumbnail gallery
came off; every shot now sits next to the copy it illustrates.

**index.html**
- Hero is two columns: headline + copy left, the home screen in an iPad frame
  right (`hero-art`; stacks below 880px).
- The six emoji feature cards became alternating screen/copy showcases in
  `.showcase` — Music, Watch, Ride, Discover, Weather, About. Kicker + h3 +
  paragraph beside the framed screenshot; art flips sides every row via
  `.show:nth-child(even) .show-art{order:2}` (single-column below 860px, order
  reset).
- Under the setup steps: "Step 3, up close" — the driver settings sheet with a
  short paragraph on what's in it.
- Final CTA is a two-column block with the player screen left of the
  "Give your passengers a better 20 minutes." copy (art drops below on mobile).
- Old `#screens` section, its script, and the nav link removed.

**guide.html** — `.fig` figure blocks pair copy with a smaller iPad frame:
Step 2 → home screen ("the app's resting state between rides"), Step 3 →
player (caption ties the volume slider to the volume-etiquette tip right
below), Step 4 → settings sheet. Steps 1 and 5 stay text-only — they're about
the mount and the reset gesture, not a screen.

**tools/capture-shots.py** — now also captures the settings sheet: dispatches
`pointerdown` on `#wordmark` and waits past the 1200 ms long-press timer.
`shots/web/settings.webp` (16 KB) joins the set; 10 WebP files now live.

**Known gap:** a screenshot cannot show Step 1 (physical mount) or the
triple-tap reset — those steps stay text-only on purpose. If we ever want the
reset step illustrated, a short screen recording would be the medium, not a
still.

Verified locally: 0 broken images, 0 horizontal overflow at 390px (index and
guide), every `/shots/web/*.webp` referenced by a page exists in the repo,
gallery selectors (`shot-main`, `shot-cap`, `#screens`) fully gone. Live
deploy confirmed: hero-art + showcase + how-settings serve on `/`, 5
`.fig-ipad` blocks on the guide, `settings.webp` 200.

## Adding all LITT Live stations (2026-12-29)

Devin: "add all the stations from littlive.com to the radio."

**What shipped.** 36 new music channels from LITT Live (the Dash Radio white-label
at littlive.com) — channels.js goes 67 → 103. Both pre-existing LITT rows
(`lofi-chill`, `yacht-rock`) were left untouched, so the station engine treats
them as the same family.

**Where the data came from.** littlive.com has no JSON API (`/api/stations` 404s),
but the /stations page embeds its entire catalog in a react-router streamed
payload: CSV-style `"token","token",...` records of the shape
`,"SID","Name","slug","Desc","logoA","logoB","dasURL","littURL",[...now-playing...]`.
Parsed with a sequential tokenizer (/tmp/ex13.py logic), deduped by stream port.
39 unique stations → 36 new after dropping the 2 already present.
`LITT Xtreme` is a separate object-form record (`"station_id"...,"stream_url"...`)
in the same payload.

**Streams.** Every station is a direct MP3 (128 kbps) at one of two hosts:
`das-sa39.cdnstream1.com/NNNN_128` and `littlive-live-a.cdnstream1.com/NNNN_128`,
plus `apnews.cdnstream1.com/apnews` and `radiocustoms.cdnstream1.com/shaqfu`
(AP News + Shaq Fu, not added — talk/news/explicit-radio don't fit the music grid).
Spot-checked HTTP 200 `audio/mpeg` on 5584, 6212, 11561, 6066, 5595.
OPTIONS probed both hosts with Origin `https://rideshare.t64.org`: both echo the
origin back (`Access-Control-Allow-Origin: https://rideshare.t64.org`), so the
Web Audio gain engine stays wired on every new channel. ids: `litt-<slug>`,
tag `LITT` (Latin/Decades/EDM where clearer), logos from
`dashradio-files.s3.amazonaws.com`.

**Not added, deliberate:**
- AP News + Shaq Fu (talk/explicit, wrong for the passenger grid).
- 4 premium-twin URLs (10614/10650/11562/10646) — duplicates of main stations.

**Gotchas for next time.** The payload has NO trailing commas between row objects
(the gen script emitted `}` `\n` `{` and node --check caught it — always check
generated rows against the real file). A few descriptions were missing in the
payload, so the back-walk picked up neighboring tokens; fixed by hand for
`litt-70s/80s/90s/60s/theculture/hiphopx`, whose notes are now hand-written.
Mojibake in some source descriptions (`â` artifacts) normalized to ASCII.

**Deploy.** `channels.js?v=12`, build rs-2026-12-29-38. Verified live: app.html
cache-busted fetch returns v=12 and 103 rows. Untouched: worker/, gain.js (all
new ids absent from the map default to 0 = no trim; LOUDNESS spot-check
recommended on first drive for the loudest LITT channels — hip-hop/dance lean hot).

## Build -39 (rs-2026-12-30-39) — Watch now/next guide, welcome walkthrough, music self-heal

Devin, from the ride notes: a writer riding in the back seat could see the genre of a
Pluto channel ("Pluto TV Action") but not what was actually playing until tapping, and
couldn't flip through channels. Three ride-capture items shipped together.

**Worker — new `/pluto/guide`.** `api.pluto.tv/v2/channels?start=…&stop=…` returns the
whole line-up's timeline (~5 MB/day, CORS-blocked) so the Worker fetches one 6-hour window,
caches it 10 min per country, and trims to `{now, next}` per channel id (title/start/stop
± episode desc/genre). **The catch:** the Worker's egress geolocates to the UK, which gives
Pluto's 194-channel UK line-up — the US ids from pluto.js do not exist in it. Pluto honours
`X-Forwarded-For` for geolocation (verified: a UK IP on the header flips the answer to the
194 list), so the handler forwards the caller's `cf-connecting-ip`. Cache is keyed by
`cf-ipcountry` so one region can't poison another. Deployed; verified a US id resolves
(e.g. `561d7d48…` → "Saving Private Ryan" / next "Inglourious Basterds (2009)").

**Watch guide (app.html).**
- Each Pluto tile can carry `Now: <title>` + a thin progress line + `Next: <title>`; the
  grid draws first (text only) and `guidePaint()` fills in behind the `/pluto/guide` answer.
  Batched 50 ids per call (`guideLoad`), 5-min client TTL.
- A horizontal **"On now"** strip above the hero: one card per channel (top 40 of the
  filter) led by the programme title so the rider can scan what's actually on and tap
  straight through.
- **Flip-through**: a `Flip` button in the player opens a preview card (channel, now, next,
  progress) with Prev / Next / Watch. The current channel keeps playing until Watch
  commits. Arrow keys + Enter/Esc too. Preview card is `pointer-events:none` except buttons.

**Welcome walkthrough (app.html).** Auto-playing, non-interactive overlay: dim + liquid-glass
bubble, tours Home (Music, Watch, Ride, Discover, News, Weather), auto-dismisses after 14 s.
Trigger chain: driver triple-tap (resetSession) **arms** → car halts (< 2 mph for 5 s)
**loads** → pulls away (> 10 mph for 2 s) **fires**. One-shot: unlatches after one play so
traffic lights can't re-trigger; an arm that never sees a halt expires after 15 min.
`welcomeTick(now)` is called from `onPosition()` (same smoothed `trip.speed` the trip widget
uses). Bubble is `pointer-events:auto` but the dim isn't, so a tap during the tour still
hits the screen underneath; an ✕ also dismisses. Tokens are in both theme blocks (light
uses an opaque white glass instead of the dark glass).

**Music self-heal (app.html).** Radio rows are plain MP3/AAC with nothing to re-attach them
when the socket drops / buffer starves / host closes after ~15–20 min (Yacht Rock drop) or
when the iPhone-hotspot starves the pipe ("magnet" noise — same signature). Added
`healNow()` on `stalled`/`waiting` (12 s watchdog) and `error`: pause → re-seat `src` →
play the SAME channel, 3 tries with a 4 s minimum gap, reset on a fresh channel or on
`playing`. Status line shows "Reconnecting…". **Not yet verified in the car** — the 15–20
min drop and the hotspot magnet effect both need a real-iPad run.

**Not verified from the desk (need the iPad):** the flip card layout at 1194×834, the
welcome bubble in light theme, the auto-dismiss timing, and whether the self-heal actually
fixes the Yacht Rock drop or the hotspot magnet noise. The guide IS verified end-to-end
(Worker response + US ids resolve).

**Deploy.** Worker deployed (Version 3f5524e4). Build rs-2026-12-30-39 pushed; Pages build
was queued at write time — confirm the stamp serves before calling it done.

## Build -40 (rs-2026-12-30-40) — Home greeting fix + Settings reorder

Devin at the desk: "afternoon is cutting into the other widgets at the top" and "reformat the
settings to make more sense flow wise".

**Home head.** `Good afternoon.` is the widest of the three greetings (411 px at 1194). The old
`.greet h1` ceiling of 4.4vw made it ~52 px and the right-hand widget group was `flex:0 1 auto`,
so it was allowed to shrink — the greeting won and pushed into About me / Weather / Trip.
Fix: `.greet` is now `flex:1 1 0; min-width:0`, the h1 ceiling drops to `3.75vw` (44.8 px at
1194), and `.home-head-r` is `flex:0 0 auto` so the widgets can never be squeezed. Measured
after the fix at 1194: greeting 411 px, widgets 179/179/203, 24 px gap, no truncation; at 1080:
40.5 px, 24 px gap. The ellipsis guard stays on the h1 in case a longer locale string appears.

**Settings (driver sheet) reordered.** Was: Platform → Experience → Sound → Data usage → Screen
→ About me → Stats → Awards → Network → Maintenance, with "Volume balancing" appended to the
Experience list by JS (so it rendered as an unlabelled toggle under nav visibility).
Now: **Platform → Experience (nav visibility) → Sound (master volume + Volume balancing) →
Screen → Data usage → About me (profile, then Stats and Awards as subheads) → Network →
Maintenance.** The three About-screen editors are one section with `SUBHEAD` dividers instead
of three top-level sections. Volume balancing is now a static row (`#vol-bal-tog`) wired once
and synced by `syncVolBal()` on open, instead of a row rebuilt inside `#exp-rows`.
CSS added: `#settings .subhead`. Verified in the browser: all 8 section headers in order,
Stats/Awards subheads render, toggles still save.

Deploy: pushed as rs-2026-12-30-40. GitHub Pages is still stuck in the same
Actions-degraded loop (run 52833706745 queued at 20:28Z, previous runs cancelled/errored
"Page build failed") — live site still serves rs-2026-12-29-38 at write time.

## Deploy moved to Cloudflare Pages (2026-12-30)

GitHub's Pages builder stalled: every build sat `queued` with no runner assigned (GH status
page: "Run start delays for Actions runners", Actions degraded_performance), and each new
push cancelled the previous queued build. Legacy `build_type` + `actions/deploy-pages`
workflow both stayed queued. To get the app off the old build:

- Created CF Pages project `rideshare` (account 7415aa11…, production branch main).
- Deployed the site folder with `wrangler pages deploy` (uploaded 40 files, 3.2 MB):
  app.html, index.html, guide.html, how-it-works.html, faq.html, posts.html, channels.js,
  pluto.js, gain.js, manifest, robots, sitemap, og-card, icons/, shots/.
- Added `www.rideshare.t64.org` as a custom domain on the Pages project; changed the
  Cloudflare DNS record for `www.rideshare.t64.org` from CNAME `dev-pruitt.github.io`
  (proxied false) to CNAME `rideshare-bet.pages.dev` (proxied true). `rideshare.t64.org`
  (apex) stays a proxied CNAME to github.io and 301s to www — untouched.
- **Cloudflare Pages strips `.html`**: `/app.html` → 308 → `/app`, `/guide.html` → `/guide`.
  All links still resolve (200 after redirect), the stale-build guard's `location.pathname`
  is `/app` and still self-fetches correctly, manifest `start_url: ./app.html` redirects
  fine. But the canonical URL for the Home Screen install is now `/app`.
- The repo also now has `.github/workflows/pages.yml` and Pages `build_type=workflow`
  (set during the failed attempt) — harmless while DNS points at Cloudflare; revert with
  `gh api -X PUT repos/<owner>/<repo>/pages -f build_type=legacy` if you ever go back to GH.

**Verified live at 21:16 UTC: build -40 on www.rideshare.t64.org.** Rollback: point the
www CNAME back at dev-pruitt.github.io (proxied false) and GH Pages resumes where it was.

## Build -42 (rs-2026-12-30-42) — Flip follows what's playing

Bug: the Flip button on the player always listed the Pluto TV line-up, even while a music
station was playing — so on the Music screen it was flipping TV channels.

Fix in `flipList()` (app.html): it now reads `state.channel.category`. Music rows flip
through the music rows in `channels.js` (86 stations, Twitch excluded); TV rows flip
through the Pluto line-up. The preview card also adapts: kicker "Flipping stations" vs
"Flipping channels", button "Listen" vs "Watch", the progress bar is hidden for music
(no now/next timeline), and `guideLoad()` is only called for `pluto-*` ids — the old code
asked the guide endpoint for music rows too.

Verified in the browser at 1194: a music station → Flip → 86-station list, Prev/Next step
through stations, Listen commits; a Pluto channel → Flip → "Flipping channels", now/next
+ progress, Watch commits. Both paths confirmed by reading back `#pl-name` after commit.

## Build -43 (rs-2026-12-30-43) — Flip gets an Exit button

The flip card could only be dismissed by pressing Flip again or Escape — on a
touchscreen there was no obvious way out. Added a fourth control `#tvf-x`
("✕ Exit") to the right of Prev / Next / Listen-Watch; it calls `flipClose()`
without committing, so the channel that is playing keeps playing. Styled
muted and `flex:0 0 auto` so the three primary buttons keep equal width; the
row wraps if the card gets narrow.

Verified at 1194: Flip → card shows four buttons → Exit closes the card, the
player stays on Litt Live Lofi, body class back to `hasrail`.

## Build -44 (rs-2026-12-30-44) — Preview the welcome walkthrough on demand

`/app?welcome=1` shows the welcome card 600 ms after load, so the driver can see it
without arming it through the wordmark (triple-tap → halt → pull away). Nothing is
stored and the flag is not remembered; a normal load is unchanged. The card itself is
unchanged: dim + glass bubble, 14 s auto-dismiss, ✕ to close early.

Checked in both themes at 1194: dark (glass over Home) and light (white bubble, dark
text, accent kicker) both read correctly.

## Build -45 (rs-2026-12-30-45) — Welcome is now a 3-tap tutorial

The old card was a paragraph wall of small print — unreadable in a dark car at speed.
Replaced with a guided tutorial that says one thing at a time:

1. **Intro**: the dimmed screen with a single huge word "Welcome" and "Tap anywhere
   to get started" (pulsing). Tap advances.
2. **Step 1 of 2**: the Music rail button is spotlit (a cut-out hole via a 9999px
   box-shadow, accent outline) and a big card sits to its right: "MUSIC — Tap here
   for radio".
3. **Step 2 of 2**: same for Watch: "WATCH — Tap here for free live TV".
4. Tap again → fades out. 14 s with no tap dismisses; ✕ closes early at any time.

`WELCOME_STEPS` is the whole content — add an entry to spotlight another rail button.
Positions are read from `getBoundingClientRect()` at paint time, so it tracks the
rail width. Still fires only via the arm chain (triple-tap → halt → pull away);
`?welcome=1` previews it. Verified at 1194: intro → Music → Watch → dismiss, dark
and light. The callout is intentionally dark in both themes so contrast is fixed.

## Build -46 (rs-2026-12-30-46) — Welcome tutorial: light theme

The welcome tutorial now themes off tokens on #welcome (-wlc-dim, -wlc-card,
-wlc-card-fg, -wlc-card-sub, -wlc-card-k, -wlc-ring), with a body[data-theme="light"]
override: white callout, #111214 text, --accent-ink kicker, lighter dim (0.62) over
the light home, accent-ink spotlight ring, and a white ✕ pill with a soft shadow.
Dark is unchanged (rgba(20,22,26,.94) card, white text, accent ring, .82 dim).

## Build -47 (rs-2026-12-30-47) — Settings: welcome tutorial + reset station

Settings → Experience gains two rows under the per-screen toggles:

- **Welcome tutorial** (`#welcome-tog`) — on by default. Off = resetSession() no longer
  calls welcomeArm(), so the tutorial never fires. The `?welcome=1` preview still works
  either way (it calls showWelcome() directly).
- **Reset station** (`#defchan-sel`) — every music row from channels.js (86), with the
  built-in default (LITT Live Yacht Rock) first and labelled "(default)". Stored as
  settings.defaultChannel ("" = built-in default). resetSession() now lands on that
  station (music category only, falls back to DEFAULT_CHANNEL if the id is gone).

Verified: toggling Welcome off writes `welcome:false`; picking Litt Live Lofi writes
`defaultChannel:"lofi-chill"`, and Reset now → Home with pl-name = Litt Live Lofi.
Dark + light both fine.

## Build -48 (rs-2026-12-30-48) — Light & sound popover on every screen

The corner button no longer cycles the light — it opens a popover with everything a
rider can set:

- **Light bar** — − / slider / + steps Max → Medium → Low. The slider is 3-stop.
- **Sound bar** — − / slider / + in 5% steps, capped at the driver's master ceiling.
  The rider's volume now lives here, so it is reachable on ANY screen (the player's
  own slider stayed, they share settings.passengerVol).
- **Mute** — a real mute (settings.muted): userVol() returns 0 while set; the bar
  shows "Muted"; touching the sound bar or +/− clears it.
- **Off** — the standby veil (same as the old "off" light level); toggles to "Wake".

The button is now labelled "Light & sound" and is present on every screen except
Home; on Home the "Light" card opens the same popover (kicker stays short so the
text fits the half-width card: LIGHT / Max / Tap to adjust). Outside tap closes it;
inside taps don't fall through. The popover has its own dark-on-light tokens via
the existing CSS vars + theater overrides (verified both themes at 1194).

## Build -49 (rs-2026-12-30-49) — Light & sound on Home + header collision fixes

Two follow-ups from the popover ship:

1. **Home card now matches the control.** Kicker reads "LIGHT & SOUND" and the title line is
   a live readout — `Max · 95%` (or `Max · Muted`), computed by lightCardText() and painted
   both at build time and from syncPassengerUi(). Same popover opens it.
2. **Header/content now clears the floating pill.** The pill sits at top:32 right:16 and the
   screen headers ran under it (the Ride screen's LIVE badge was half-covered, About's hero
   card ran under the pill). `.headrow` right padding 24px → 180px (24 + 16 margin + ~152
   pill), and `#about .wrap` top padding 40 → clamp(58px,9vh,80px) so the hero card starts
   below the pill. Verified: no element in any screen's header overlaps the pill; About hero
   top 91 vs pill bottom 76.

## Build -50 (rs-2026-12-30-50) — the pill lives in the header, not over content

Follow-up to -49: padding the headers out from under the fixed pill was a workaround.
Now the pill is IN FLOW.

- `#light-panel` is no longer position:fixed. Each screen carries a `<span class="lslot">`
  at the end of its header (grid, map, weather, news, discover) OR its own top row
  (`<div class="lrow">` on player and about, which have no .headrow).
- `dockLight()` runs from `show()` and moves the single #light-panel node into the active
  screen's slot. `.lslot{margin-left:auto}` pushes it to the right edge of the header;
  `.headrow .live + .lslot{margin-left:14px}` keeps it clear when a LIVE badge is present.
- Reverted the -49 workarounds: .headrow padding back to 24px right, #about .wrap padding
  back to normal. (No more 180px gutter / 58px top pad.)
- `#av-pop` is still position:fixed but now placed under the pill's own rect by
  placeAvPop() (bottom+8, right = viewport - pill right), re-placed on resize.
- Pill is hidden on Home (the Light card opens the popover) and in theater mode.

Verified at 1194: pill parent is .lslot on all 8 screens; zero text overlaps with the pill
on map/weather/discover/music/tv/news; About hero top == pill bottom (105) — the pill sits
in the row above the card, no overlap. Popover opens directly under the pill.

## Build -51 (rs-2026-12-30-51) — no volume bar; the Light & sound pill in full screen

The player's inline Volume row (volrow / #vol-pass / #vol-pass-val) is gone — the rider
volume now lives only in the Light & sound popover. Removed its markup, its CSS block
(.volrow, .volrow-l, .volrow-v, #vol-pass, the theater + light-theme colour rules), the
syncPassengerUi lines that wrote to it, and its input listener. Music and TV players both
use the same .meta markup, so both lost the bar; the four control buttons stay.

Full screen (theater): the pill is back, floating over the picture, but ONLY with the
other controls — `body.theater #light-panel` is position:fixed top:calc(safe-top+12px)
right:16px z-index:3, opacity 0 / pointer-events none; `body.theater.theater-ui #light-panel`
fades to 1 and accepts taps. Tapping the picture already runs showTheaterUi(), so the pill
appears and re-arms the 5 s timer like the other buttons. hideTheaterUi() also closes
#av-pop, so the popover never lingers after the controls fade.

Verified: player has no #vol-pass/#volrow, 4 control buttons; theater enters with the pill
at opacity 1, 5.6 s later theater-ui drops and opacity is 0; entering again, tapping the
popover's button opens it (positioned under the pill) and it closes again when the UI
hides.

## Build -52 (rs-2026-12-30-52) — the Light & sound pill auto-hides everywhere

Same cadence as the full-screen Watch controls: visible right after a touch, fades after
5 s of no interaction.

- `body.pill-hidden #light-panel{opacity:0; pointer-events:none}` plus a .18s opacity
  transition on #light-panel.
- PILL_HIDE_MS = 5000, pillTimer; pillShow() clears the class and re-arms the timer,
  pillHide() adds it. Listeners: pointerdown / keydown / touchstart / wheel (document,
  passive), and show() calls pillShow() on every screen change.
- The popover pins the pill up while it is open (openAvPop clears the timer + class);
  closeAvPop re-arms the fade. pillHide() bails while avPopOpen(), so an open popover is
  never orphaned.
- Theater keeps its own 5 s theater-ui timer; enterTheater clears pill-hidden and the pill
  timer, exitTheater calls pillShow().
- Home: #light-panel is display:none anyway (the Light card opens the popover).

Verified: Ride screen pill at opacity 1 on entry → pill-hidden + opacity 0 after 5.6 s →
pointerdown brings it back; opening the popover holds it past 6 s, outside-tap closes and
it stays visible; theater: pill shows with theater-ui, hides at 5.6 s with
pill-hidden=false; exiting theater lands the pill visible.

## Build -53 (rs-2026-12-30-53) — Home Light & sound card opens the popover again

Bug: tapping the Home "Light & sound" card toggled #av-pop open, but the popover
appeared off-screen (x = -360 at 1194 px). placeAvPop() measured #tp-light, which is
display:none on Home (home-screen hides #light-panel), so getBoundingClientRect()
returned all zeros → top:8, right:1194.

- openAvPop/toggleAvPop take an anchor element; the Home card passes `lb`, the pill passes
  `tp`. avAnchor is cleared on close.
- placeAvPop() uses avAnchorEl() (avAnchor → visible #home-light → #tp-light).
- Placement is now viewport-aware: right-align to the anchor; if that would cross the
  anchor's left edge (Home card at x=136), left-align to the anchor instead; flip above
  when there is no room below; clamp inside 8 px margins.
- openAvPop adds .open before placing so offsetWidth is measured while visible.

Verified at 1194: Home card → pop: [136,487,496,665], card [136,673,378,739], fully in
view; dark + light themes read correctly (glass/ink/border tokens). Mute → "Max · Muted",
light − → "Medium · 90%", vol − → "Max · 85%", outside tap closes. Pill path on Weather
still opens under the pill ([338,92,698,270], vw 1470), console clean.

## Website refresh for the -52 app (2026-12-30)

**Screenshots.** Re-ran `tools/capture-shots.py` — the WebP set in `shots/web/` was
from before Light & sound, so the player still showed the old volume slider.
`capture-shots.py` now also writes the 1000px WebP (was a manual step); all ten
images refreshed (49 + 70 + 15 + 73 + 55 + 58 + 38 + 31 + 27 + 21 KB).

**Copy brought up to date with the app.**
- 86 stations (was 55) on index + how-it-works (channels.js: 86 music rows).
- 475 Pluto TV channels (was "17 curated / 100+ Pluto"); the "YouTube tag" line is
  gone — the tag is Twitch now, and the Flip button + now/next guide are named.
- guide: volume is not on the player any more — it lives behind **Light & sound**
  (slider, mute, off switch) on every screen. The "Ten quick taps" troubleshoot
  line corrected to the real triple-tap reset.
- Settings copy now lists the welcome tutorial + reset station rows.

**Notes page fixed.** The "Read the post" cards linked to `<details>` blocks that
were collapsed, so the jump did nothing visible and the article text was hidden
from crawlers. Replaced with plain `<article class="post" id=…>` (always visible,
`scroll-margin-top` for the sticky nav, `:target` accent border), a three-pill
table of contents, and the card links removed. BlogPosting JSON-LD now carries
`url`, `datePublished`/`dateModified` and an author.

**SEO.** og:site_name + full Twitter card (title/description/image) on all five
pages; `meta author` on the landing; JSON-LD added where missing — WebSite +
Person + SoftwareApplication graph on index (free offer, licence, sameAs GitHub,
featureList), HowTo on how-it-works, TechArticle on guide; FAQPage kept.
sitemap.xml lastmods 2026-12-29 → 2026-12-30.

**Footer.** "Made by Devin Pruitt" + GitHub link (github.com/dev-pruitt/rideshare)
on all five pages.

**iPad motion.** A small rAF scroll script on index/how-it-works/guide translates
and rotates each `.ipad` / `.fig-ipad` / `.shotcard` by up to ±14 px and ±0.9°
as it crosses the viewport; disabled under prefers-reduced-motion.

Verified live: all five pages 200 with the footer + GitHub link, posts has 3
visible articles and the anchor jump lands (`#post-loudness`), 0 horizontal
overflow at 500/1280, JSON-LD parses on every page. App build unchanged at -52.

## Website motion pass (2026-12-30)

More life on the marketing pages, still zero dependencies and all of it off
under prefers-reduced-motion:

- **Ticker band** under the hero on the landing: a masked, CSS-only marquee of
  real line-up names (Litt Live Yacht Rock, KEXP 90.3, Pluto TV Action, CNN
  Headlines…), duplicated so the -50% loop is seamless. Decorative, aria-hidden.
- **Reveal on scroll** (`.rv` + IntersectionObserver): section heads, the
  showcase rows, the steps grid, the "no strings" grid, the final CTA, the
  guide figures and the how-it-works shot cards lift in once, staggered 70 ms.
  No opacity:0 in CSS without JS, so crawlers and no-JS keep the content.
- **iPad frames**: translation ±16 px, rotation ±1°, scale ±1.2% as they cross
  the viewport (was ±14 px / ±0.9°, no scale).
- **Hero**: copy drifts +0.10 × scroll and fades out; art drifts -0.06 × scroll.
- **Idle float**: the hero iPad bobs 9 px on a 7 s loop.
- **Pill dot**: the "Free · no accounts" dot now pulses a green halo.
- **Buttons**: lift 1 px on hover, settle on press.

Verified at 1280: ticker animation running (left -1751 → -1794 in 900 ms), 4 of
11 .rv revealed at 1200 px, hero copy transform 89.4 px at 1200, frame transform
translate3d(0,16px,0) rotate(-1deg) scale(0.988), no horizontal overflow.

## Website motion: GSAP + ScrollTrigger (2026-12-30)

Swapped the hand-rolled rAF scroll script for GSAP 3.15.1 + ScrollTrigger,
**vendored** in `vendor/` (46 KB + 73 KB, no CDN, no network dependency at
runtime — the site stays static and works offline once loaded).

What GSAP drives, from one `load` handler per page (index / how-it-works / guide):

- hero: `.hero-copy > *` rise in staggered .09s, then the copy drifts +11vh and
  fades while `.hero-art` drifts -5.5vh (scrub) — no more manual rAF loop
- every `.ipad` / `.fig-ipad` / `.shotcard`: fromTo y 26→-26, rotate -1.1→1.1,
  scale .972→1.014, scrub .6
- `.rv` blocks: `gsap.from` y 30 + opacity 0, `once: true` at top 88%
- the ticker: `xPercent -50` linear loop on GSAP's ticker (CSS keyframe gone)

Deliberate detail: **no element is hidden in CSS**. The `.rv{opacity:0}` gate
was removed — GSAP's `.from()` sets the start state, so if the vendor files
fail to load, or a crawler parses the page without JS, everything is visible.
Guarded by `if (!window.gsap || !window.ScrollTrigger) return;` and the
`prefers-reduced-motion` check on both pages.

Verified in BrowserOS neo (CDP, not Chrome): index 22 ScrollTriggers, ticker
matrix x = -51.7 after 1s, hero copy translateY 79.6 at scroll 900 and opacity
0, frame matrix at scale .998/rotate .0049; guide 6 triggers; how-it-works 8
triggers, `rv` opacity flips to 1 as blocks enter. No console errors.

Deploy: `vendor/` added to the Cloudflare Pages staging copy.

## Website motion, round 2: particles.js hero field + CTA shine (2026-12-30)

From the same awesome-repositories list, two more repos wired in:

**particles.js** (VincentGarreau) — vendored as `vendor/particles.min.js` (23 KB).
A field of 34 accent-green dots with faint links drifts behind the hero copy
(`#hero-particles`, opacity .55, pointer-events none, no hover/click handlers).
It is skipped entirely under prefers-reduced-motion.

Gotcha worth remembering: **the target element must be a plain container**, not
a `<canvas>`. particlesJS appends its own `<canvas class="particles-js-canvas-el">`
inside the element you name — putting that inside a `<canvas>` makes the new
canvas fallback content and the library measures 0×0 (that was the first bug:
`pJS.canvas.w === 0`, 0 particles). Switched `#hero-particles` to a `<div>` and
it sizes correctly (2288×1276 backing store, 28 particles at 1280).

**Hover.css-style shine** — a skewed white gradient sweeps across the primary
`.btn` on hover (`::after`, left -120% → 130%, .55 s). Ghost buttons keep no
shine. Pure CSS, no library needed for one effect.

Verified live in a BrowserOS neo tab: 28 particles, canvas 2288×1276,
22 ScrollTriggers still registered, ticker moving, `.btn::after` present.

## Build -53 (rs-2026-12-30-53) — Light bar direction fixed

The Light slider in the Light & sound popover was bound straight to
`LIGHT_ORDER = [max, medium, low, off]`, so **dragging right dimmed the screen**
and the `−` on the left made it brighter — the opposite of the volume bar sitting
right below it. (This is the app-level popover, so it was wrong on every screen
at once — that's the "backwards on all pages" report.)

Fix: the slider gets its own order, `LIGHT_SLIDER = [low, medium, max]` — left is
dim, right is bright, same as volume.

- `lightSliderValue()` maps settings.light → 0/1/2 (max = 2); "off" shows at 2.
- `−` (`avp-light-dn`) now steps down the value (dimmer); `+` (`avp-light-up`)
  steps up (brighter).
- Slider input maps index straight into LIGHT_SLIDER.
- Left→right now: Low · Medium · Max, and the readout follows.

Verified live in a neo tab on build -53: start Max/2 → dn Medium/1 → dn Low/0 →
up Medium/1. Clamped at both ends, slider 0 = Low, slider 2 = Max.

## Deploy: Cloudflare Pages via GitHub Actions (2026-12-31)

`Deploy Pages` now deploys to the **Cloudflare Pages** project `rideshare`
(`www.rideshare.t64.org`) on every push to `main` — GitHub Pages is no longer a target.

- Workflow `.github/workflows/pages.yml`: stages only the site files into `_site/`
  (6 html, channels/pluto/gain.js, manifest, robots, sitemap, og-card, icons/,
  shots/web/, vendor/) and runs `wrangler pages deploy _site --project-name=rideshare
  --branch=main` via `cloudflare/wrangler-action@v4.1.3` (wrangler 4.177.0, Node 24).
- Secrets: `CLOUDFLARE_API_TOKEN` (Pages:Edit on account 7415aa11…, created 2026-12-31,
  name "GitHub Actions - rideshare pages deploy") and `CLOUDFLARE_ACCOUNT_ID`.
- The repo is no longer published: `/PROJECT_NOTES.md`, `/tools/…`, `/worker/…` all
  return the landing page (Pages SPA fallback), not the file.
- Cloudflare auth for local work: global key in `~/.cloudflare-token` +
  `cloudflare.conflict127@aleeas.com` (X-Auth-Email/X-Auth-Key).

- **404 page** (`404.html`, 2026-12-31): dark theme matching the landing, `noindex,follow`,
  title "Page not found — Back Seat", buttons back to `/`, `/guide`, `/app`. Staged in the
  deploy; unknown paths now return a real **404** (Cloudflare Pages picks up `404.html`)
  instead of 200-with-landing.

## Build -54 (rs-2026-12-30-54) — top-left triple-tap reset works on the welcome screen

While the welcome tour is up, `#welcome` (fixed, inset 0, `z-index: 8000`) covered the
whole screen, so the driver-level reset corner was unreachable: every tap hit the tour's
own "tap anywhere" click handler and just advanced the tour.

- New invisible hotspot `#welcome .wlc-reset` inside the welcome overlay: top-left,
  120×100 px, `z-index: 6`, transparent (no theme tokens needed — nothing to theme).
- The full-screen `#fs-reset` triple-tap logic was extracted into a shared
  `tripleTap(el, onFire, onTap, guard)` helper (3 `pointerdown`s in a 1.4 s window).
  `#fs-reset` keeps its old behaviour (reset + wake the theater bar); `#wlc-reset` calls
  `dismissWelcome()` then `resetSession()`, guarded on `body.welcoming` (and not
  `welcoming-out` so a tap during the fade does not double-fire).
- A click on the hotspot stops propagation, so one tap there no longer advances the tour;
  taps anywhere else still advance it exactly as before.
- Verified: `node --check` clean, build stamp -54 serving live.

## Build -55 (rs-2026-12-30-55) — welcome corner: a single tap still advances the tour

Follow-up to -54: the `#wlc-reset` hotspot was swallowing its click, so one tap in the
top-left corner did nothing. Now `tripleTap(...)` takes a `keepClick` flag; the welcome
hotspot passes it, so its click bubbles to the tour's own "tap anywhere" handler and
advances. The third tap's click is still swallowed by `resetSession()`'s `swallowUntil`
capture listener, so a reset never also advances the tour.

## Screenshot tool now drives BrowserOS neo (no Chrome) — 2026-12-30

Chrome was removed from the machine (Chrome.app uninstalled, Playwright Chromium cache
deleted, chrome-devtools connector dropped). `tools/capture-shots.py` still hardcoded
`/Applications/Google Chrome.app/...` and could not run.

Rewrote it to use **BrowserOS neo** through its MCP `run` tool (HTTP, `http://127.0.0.1:9010/mcp`):

- New `NeoMCP` client — initialize + `mcp-session-id`, `tools/call run`, parses the SSE
  response into text + image parts. No third-party deps.
- One neo task per run (`neo.createTask('rideshare shots')`); the generated task id is read
  back from the first reply (`rideshare-shots-xxxx`) and used by the later `neo.task(id)` calls.
- neo refuses `file:` URLs, so the repo is served on a throwaway localhost port
  (`http.server` + `TCPServer(('127.0.0.1', 0))`) for the duration of the run.
- Seeding is done inside the page after load, then `page.reload()`: the demo profile goes to
  `localStorage['rs.profile.v1']` and `navigator.geolocation` is stubbed to Albuquerque
  (neo's profile has no geolocation permission, `context.grantPermissions` is refused).
  The stub is re-applied after the reload. (The old `JSON.stringify(init_js)` call also
  silently passed a function *object* to `evaluate` — the seed never ran; fixed by embedding
  the arrow-function source directly.)
- Screenshots: `return await page.screenshot()` returns the PNG buffer; the image content
  part is base64-decoded to `shots/<name>.png`; Pillow (optional) writes the 1000px WebP.
- Task closed at the end (`task.close()`).

Verified: full 10-screen pass against build -55, 20 files written (10 PNG + 10 WebP). About
shows the seeded profile, Weather and Ride use the Albuquerque location, Home/Settings/News
render. `shots/web/*.webp` refreshed to the current build.

Migration note: `tools/capture-shots.py` is the only tool that drove Chrome; nothing else in
the repo referenced it. Neo is the default browser for everything from here on.
