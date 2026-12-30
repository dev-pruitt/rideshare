/**
 * rideshare-api — one Cloudflare Worker, four jobs.
 *
 *   1. GET  /health?urls=...        Stream health: probe a list of channel URLs
 *   2. GET  /nowplaying?url=...     ICY "artist - title" from an audio stream
 *   3. GET  /pluto/channels         Pluto TV channel catalogue (CORS-blocked otherwise)
 *   4. GET  /pluto/proxy?id=...     Signed JWT stitcher URL + HLS rewrite (CORS)
 *   6. GET  /pluto/guide?ids=...     Pluto now/next timeline, trimmed for the back seat
 *                                    (forwards the caller's IP for US geolocation)
 *   5. GET  /news?q=...             Local news headlines (Google News RSS → JSON)
 *
 * Pluto auth: boot.pluto.tv/v4/start → sessionToken (JWT, ~8h) + stitcherParams.
 * Streams live at /v2/stitch/hls/channel/<id>/master.m3u8?...&jwt=<token>.
 * A bare /stitch/ URL (no jwt) returns a "no longer available" slate, and
 * /v2/stitch without the jwt is a 401. The session is cached in the isolate
 * and re-booted on a 401 or after 6h.
 *
 * Deployed on the t64.org zone as a route, alongside the GitHub Pages site.
 * The Pages site stays static; this only serves JSON, playlists and segments.
 */

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "cache-control": "no-store",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS },
  });
}

/* ── 0 · Outbound fetch guard (SSRF) ────────────────────────────────── */
// /health and /nowplaying fetch a URL the caller supplies, which makes them
// open fetch primitives: cloud metadata, loopback services, RFC1918 hosts and
// dotted internal names must never be reachable. Public radio hosts stay
// allowed because Radio Browser hands out arbitrary station domains.
function urlAllowed(raw) {
  let u;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") ||
      h.endsWith(".internal") || h.endsWith(".home.arpa")) return false;
  // single-label name (no dot) — intranet box, not a public host
  if (!h.includes(".")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
    const [a, b] = h.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0 || a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;   // carrier-grade NAT
    if (a >= 224) return false;                            // multicast / reserved
  }
  if (h.includes(":")) return false;                       // IPv6 literal
  return true;
}

/* ── 1 · Stream health ──────────────────────────────────────────────── */
// Probe each URL with a short GET and report status + content type.
// A channel is "ok" when it answers 200 with an audio/video-ish body.
async function probe(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(url, {
      method: "GET",
      headers: { "user-agent": "rideshare-health/1.0", range: "bytes=0-2047" },
      signal: ctl.signal,
      redirect: "follow",
    });
    const ct = (r.headers.get("content-type") || "").toLowerCase();
    const looksMedia =
      ct.includes("audio") || ct.includes("video") || ct.includes("mpegurl") ||
      ct.includes("octet-stream") || ct === "";
    return { ok: r.ok && looksMedia, status: r.status, type: ct.split(";")[0] };
  } catch (e) {
    return { ok: false, status: 0, error: String(e && e.name || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function handleHealth(url) {
  const urls = (url.searchParams.get("urls") || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!urls.length) return json({ error: "urls required" }, 400);
  if (urls.length > 60) return json({ error: "too many urls" }, 400);
  const bad = urls.find((u) => !urlAllowed(u));
  if (bad) return json({ error: "url not allowed", url: bad }, 400);
  const results = await Promise.all(urls.map(async (u) => ({ url: u, ...(await probe(u)) })));
  return json({ checked: results.length, results });
}

/* ── 2 · Now playing (ICY metadata) ─────────────────────────────────── */
// Streams carry "artist - title" inside the audio stream's ICY metadata,
// which the browser can't read. This reads the first metadata block.
async function icyTitle(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetch(url, {
      headers: { "Icy-MetaData": "1", "user-agent": "rideshare-meta/1.0" },
      signal: ctl.signal,
      redirect: "follow",
    });
    const metaint = parseInt(r.headers.get("icy-metaint") || "0", 10);
    if (!metaint) return { title: null, note: "no icy-metaint header" };
    const reader = r.body.getReader();
    let buf = new Uint8Array(0);
    // read up to metaint + 512 bytes (the metadata block follows the audio)
    while (buf.length < metaint + 512) {
      const { value, done } = await reader.read();
      if (done) break;
      const next = new Uint8Array(buf.length + value.length);
      next.set(buf); next.set(value, buf.length);
      buf = next;
    }
    try { await reader.cancel(); } catch (e) {}
    const head = buf.slice(metaint, metaint + 1)[0] * 16;
    if (!head) return { title: null, note: "empty metadata block" };
    const block = buf.slice(metaint + 1, metaint + 1 + head);
    const text = new TextDecoder().decode(block).replace(/\0+$/, "");
    const m = text.match(/StreamTitle='(.*?)';/);
    return { title: m ? m[1] : null, raw: m ? undefined : text.slice(0, 120) };
  } catch (e) {
    return { title: null, note: String(e && e.name || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function handleNowPlaying(url) {
  const target = url.searchParams.get("url");
  if (!target) return json({ error: "url required" }, 400);
  if (!urlAllowed(target)) return json({ error: "url not allowed" }, 400);
  const r = await icyTitle(target);
  return json(r);
}

/* ── 3 · Pluto TV (catalogue + auth) ───────────────────────────────── */
// As of early 2026 Pluto's stitcher needs a JWT: boot.pluto.tv/v4/start
// hands out a sessionToken (valid ~8h) + stitcherParams, and streams
// live at /v2/stitch/hls/channel/<id>/master.m3u8?...&jwt=<token>.
// Without it every channel is a "no longer available" slate (or 401).
// Sessions are cached in a module global (per Worker isolate) and
// re-booted when older than 6h.
const PLUTO_STITCHER = "https://cfd-v4-service-channel-stitcher-use1-1.prd.pluto.tv";
let plutoSession = null;   // { token, params, deviceId, at }

async function plutoBoot(force) {
  const now = Date.now();
  if (!force && plutoSession && now - plutoSession.at < 6 * 3600 * 1000) return plutoSession;
  const deviceId = crypto.randomUUID();
  const q = new URLSearchParams({
    appName: "web", appVersion: "8.0.0-111b2b9dc00bd0bea9030b30662159ed9e7c8bc6",
    deviceVersion: "122.0.0", deviceModel: "web", deviceMake: "chrome", deviceType: "web",
    clientID: deviceId, clientModelNumber: "1.0.0", serverSideAds: "false",
    drmCapabilities: "widevine:L3",
  });
  const r = await fetch("https://boot.pluto.tv/v4/start?" + q.toString(), {
    headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15" },
  });
  if (!r.ok) throw new Error("boot " + r.status);
  const d = await r.json();
  if (!d.sessionToken) throw new Error("no sessionToken");
  plutoSession = {
    token: d.sessionToken,
    params: d.stitcherParams || "",
    deviceId,
    at: now,
    channelsBase: (d.servers && d.servers.channels) || "https://service-channels.clusters.pluto.tv",
  };
  return plutoSession;
}

function plutoStitchUrl(sess, channelId) {
  const p = new URLSearchParams(sess.params);
  p.set("jwt", sess.token);
  p.set("masterJWTPassthrough", "true");
  p.set("includeExtendedEvents", "true");
  return `${PLUTO_STITCHER}/v2/stitch/hls/channel/${channelId}/master.m3u8?${p.toString()}`;
}

async function handlePluto() {
  try {
    const sess = await plutoBoot(false);
    // NOTE: the app no longer calls this — the Worker's egress is UK-geolocated
    // (CF colo DEN but Pluto geolocates the request to GB), so this returns the
    // 194-channel UK line-up instead of the 477-channel US one. The app loads
    // the US list from the static pluto.js file and streams by channel id.
    // Kept as a fallback / for inspecting what the Worker's session sees.
    const d = await fetch(sess.channelsBase + "/v2/channels", {
      headers: { "user-agent": "Mozilla/5.0", accept: "application/json", authorization: "Bearer " + sess.token },
    }).then((r) => r.ok ? r.json() : null).catch(() => null)
      || await fetch("https://api.pluto.tv/v2/channels?limit=1000", {
        headers: { "user-agent": "Mozilla/5.0", accept: "application/json" },
      }).then((r) => r.ok ? r.json() : []);
    const list = (Array.isArray(d) ? d : (d.channels || [])).map((c) => {
      const urls = (c.stitched && c.stitched.urls) || [];
      const hls = urls.find((u) => u.type === "hls") || urls[0];
      if (!hls || !hls.url) return null;
      const id = c._id || c.id;
      const stitched = hls.url;
      return {
        id, name: c.name, category: c.category, summary: c.summary,
        logo: (c.logo && c.logo.path) || (c.colorLogoPNG && c.colorLogoPNG.path) || null,
        // the browser gets a proxy URL; the upstream URL is built server-side
        stream: stitched, channelId: id,
      };
    }).filter(Boolean);
    // group counts so the app can build chips without walking the list
    const cats = {};
    for (const c of list) cats[c.category || "Other"] = (cats[c.category || "Other"] || 0) + 1;
    return json({ count: list.length, categories: cats, channels: list });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 502);
  }
}

/* ── 4 · Pluto stream proxy ─────────────────────────────────────────── */
// The browser can't fetch pluto.tv (CORS is pluto.tv-only, and streams need
// a JWT). The app asks for /pluto/proxy?id=<channelId>, this builds the
// signed /v2/stitch URL and rewrites every playlist URI back through us.
const PROXY_ORIGIN = "https://api.rideshare.t64.org";

// The proxy hop only ever needs Pluto's own hosts (playlists, keys, segments,
// subtitles). Anything else through ?url= would make this an open CORS proxy
// anyone on the internet can abuse. Deny by default.
const PROXY_ALLOW = [
  /^([a-z0-9-]+\.)+plutotv\.net$/i,
  /^([a-z0-9-]+\.)+pluto\.tv$/i,
];

function proxyAllowed(abs) {
  try { return PROXY_ALLOW.some((re) => re.test(new URL(abs).hostname)); }
  catch { return false; }
}

function proxyWrap(abs) {
  return PROXY_ORIGIN + "/pluto/proxy?url=" + encodeURIComponent(abs);
}

// Rewrite every URI in an m3u8 (plain lines and URI="..." attributes).
// BYTE-SAFE: playlists and especially AES-KEY paths contain arbitrary bytes
// (the key filename embeds the raw key itself). r.text() would corrupt them
// with UTF-8 replacement chars (observed: key URL ending in %EF%BF%BD — the
// browser then downloaded an m3u8 instead of the key and decryption died with
// fragParsingError → "Channel unavailable"). So the whole rewrite runs on
// latin1 bytes and re-encodes with byte-preserving percent-escapes.
function rewritePlaylist(text, base) {
  return text.split("\n").map((line) => {
    const t = line.trim();
    if (!t) return line;
    if (t.startsWith("#")) {
      return line.replace(/URI="([^"]+)"/g, (m, p1) => {
        try { return 'URI="' + proxyWrap(urlFromLatin1(p1, base)) + '"'; }
        catch (e) { return m; }
      });
    }
    try { return proxyWrap(urlFromLatin1(t, base)); }
    catch (e) { return line; }
  }).join("\n");
}

// Build a URL from possibly-binary characters without losing any of them:
// escape every char >= 0x80 as %XX of its char code (latin1), so the upstream
// fetch reproduces the exact original bytes. Already-%-escaped sequences pass
// through untouched.
function urlFromLatin1(raw, base) {
  let escaped = "";
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    if (c < 0x80 || raw[i] === "%") escaped += raw[i];
    else escaped += "%" + c.toString(16).padStart(2, "0");
  }
  return new URL(escaped, base).toString();
}

// Same protection for the upstream fetch itself: the playlist text we decoded
// may contain latin1 bytes that encodeURIComponent would mangle. Fetch with
// the decoded bytes re-encoded byte-for-byte.
async function fetchPreservingBytes(norm) {
  // norm came from urlFromLatin1, so percent-escapes already carry raw bytes;
  // decodeURIComponent would THROW on invalid UTF-8 sequences, and fetch()
  // percent-encodes raw high bytes in the URL as UTF-8 (wrong). Re-encode any
  // raw (unescaped) high character as its latin1 %XX before fetching.
  let fixed = "";
  for (let i = 0; i < norm.length; i++) {
    const c = norm.charCodeAt(i);
    if (c >= 0x80 && norm[i] !== "%") fixed += "%" + c.toString(16).padStart(2, "0");
    else fixed += norm[i];
  }
  return fixed;
}

async function handlePlutoProxy(url) {
  const id = url.searchParams.get("id");
  const target = url.searchParams.get("url");
  let norm;
  if (id) {
    try {
      const sess = await plutoBoot(false);
      norm = plutoStitchUrl(sess, id);
    } catch (e) { return json({ error: String(e && e.message || e) }, 502); }
  } else if (target) {
    if (!proxyAllowed(target)) {
      return json({ error: "host not allowed" }, 403);
    }
    norm = target;
  } else {
    return json({ error: "id or url required" }, 400);
  }
  let r;
  try {
    r = await fetch(await fetchPreservingBytes(norm), {
      headers: { "user-agent": "Mozilla/5.0", origin: "http://pluto.tv", referer: "http://pluto.tv/" },
      redirect: "follow",
    });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 502);
  }
  const ct = (r.headers.get("content-type") || "").toLowerCase();
  // CAUTION: Pluto's AES-KEY endpoint lies about its content-type — it sends
  // "application/vnd.apple.mpegurl" for a 16-byte binary key. Rewriting that
  // response as a playlist destroys the key and kills decryption
  // (fragParsingError → "Channel unavailable"). Trust .key extensions and
  // tiny bodies over the claimed type.
  const isKey = /\.key(\?|$)/i.test(norm.split("?")[0]) ||
                (ct.includes("mpegurl") && parseInt(r.headers.get("content-length") || "999999", 10) <= 64);
  const isPlaylist = !isKey && (ct.includes("mpegurl") || /\.m3u8(\?|$)/i.test(norm.split("?")[0]));
  if (r.status === 401 && id) {
    // JWT aged out mid-stream: re-boot once and retry
    try {
      const sess = await plutoBoot(true);
      norm = plutoStitchUrl(sess, id);
      r = await fetch(await fetchPreservingBytes(norm), { headers: { "user-agent": "Mozilla/5.0", origin: "http://pluto.tv" } });
    } catch (e) { /* fall through with the 401 */ }
  }
  if (!r.ok) return new Response("pluto " + r.status, { status: r.status, headers: CORS });
  if (isPlaylist) {
    const text = await r.text();
    return new Response(rewritePlaylist(text, norm), {
      status: 200,
      headers: { "content-type": "application/vnd.apple.mpegurl; charset=utf-8", ...CORS },
    });
  }
  if (isKey) {
    // Keys are 16 bytes — buffering costs nothing.
    const buf = await r.arrayBuffer();
    return new Response(buf, { status: 200, headers: { "content-type": "application/octet-stream", ...CORS } });
  }
  // STREAM segments through instead of buffering: passing r.body (a
  // ReadableStream) straight into the response means bytes flow to the rider
  // as they arrive from Pluto, cutting time-to-first-byte by the full
  // download time of each ~400 KB segment (previously 0.5–1.2 s of added
  // latency per segment — the suspected cause of "struggling" buffering).
  // Also pass through the upstream status so range requests/206s behave.
  const headers = { "content-type": ct || "video/mp2t", ...CORS };
  const cl = r.headers.get("content-length");
  if (cl) headers["content-length"] = cl;
  if (r.headers.get("content-range")) headers["content-range"] = r.headers.get("content-range");
  if (r.headers.get("accept-ranges")) headers["accept-ranges"] = r.headers.get("accept-ranges");
  return new Response(r.body, { status: r.status, headers });
}

/* ── 5 · APD area command lookup ───────────────────────────────────── */
// The city's ArcGIS service has no CORS headers, so the browser cannot ask it
// directly. This returns the APD AreaCommand ("Valley", "Foothills", …) for a
// point, plus the city's own violent-crime context page. Nothing is scored or
// ranked here — just the boundary the point falls in.
const APD_AREA = "https://abqgis01.cabq.gov/arcgis/rest/services/ABQData/APD/MapServer/1/query";

async function apdAreaFor(lat, lon) {
  const q = new URLSearchParams({
    geometry: lon + "," + lat, geometryType: "esriGeometryPoint", inSR: "4326",
    spatialRel: "esriSpatialRelIntersects", outFields: "AreaCommand",
    returnGeometry: "false", f: "json",
  });
  const r = await fetch(APD_AREA + "?" + q.toString(), { headers: { "user-agent": "Mozilla/5.0" } });
  const d = await r.json();
  const f = (d.features || [])[0];
  return f && f.attributes ? f.attributes.AreaCommand : null;
}

async function handleApdArea(url) {
  const lat = parseFloat(url.searchParams.get("lat"));
  const lon = parseFloat(url.searchParams.get("lon"));
  if (!isFinite(lat) || !isFinite(lon)) return json({ error: "lat and lon required" }, 400);
  try {
    const area = await apdAreaFor(lat, lon);
    return json({
      area: area,
      // the city's own crime-data hub (authoritative, and always current)
      source: "https://www.cabq.gov/police/",
      data: "https://data.cabq.gov/publicsafety/policeincidents/",
    });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 502);
  }
}

/* ── 5 · News ────────────────────────────────────────────────────────── */
// Google News RSS is not CORS-readable from the page, and third-party RSS→JSON
// relay services rate-limit (429) — so the Worker fetches the feed itself and
// returns a trimmed JSON list. Only the fields the app renders are returned.
function decodeEntities(s) {
  return String(s || "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

// A headline is "local" when it names New Mexico, a NM city, or a local road.
const LOCAL_RE = /albuquerque|new mexico|santa fe|las cruces|rio rancho|bernalillo|\bNM\b|\bABQ\b|kirtland|los alamos|roswell|farmington|gallup|clovis|hobbs|taos|mesilla|sandia|socorro|silver city|alamogordo|espa[nñ]ola|artesia|carlsbad|state police|\bAPD\b|balloon fiesta|i-25|i-40|eubank|sunport|bottomless lakes|san juan river/i;

async function handleNews(url) {
  // Google News RSS answers 503 from Cloudflare's egress, so read the local
  // newsrooms' own feeds instead: KRQE (CBS 13) and KOB 4 both publish RSS.
  // Both are New Mexico-wide, and we merge + sort by publish time.
  const FEEDS = [
    ["https://www.krqe.com/feed/", "KRQE News 13"],
    ["https://www.kob.com/feed/", "KOB 4"],
  ];
  const seen = new Set();
  const items = [];
  for (const [feed, source] of FEEDS) {
    try {
      const r = await fetch(feed, {
        headers: { "user-agent": "Mozilla/5.0", "accept": "application/rss+xml, application/xml" },
      });
      if (!r.ok) continue;
      const xml = await r.text();
      const blocks = xml.split("<item>").slice(1);
      for (const b of blocks) {
        const pick = (tag) => {
          const m = b.match(new RegExp("<" + tag + ">(.*?)</" + tag + ">", "s"));
          return m ? m[1].replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1").trim() : "";
        };
        const title = decodeEntities(pick("title"));
        if (!title || seen.has(title)) continue;
        // KOB runs national wire copy too — keep only New Mexico stories.
        if (!LOCAL_RE.test(title)) continue;
        seen.add(title);
        items.push({
          title,
          link: pick("link"),
          pubDate: pick("pubDate"),
          source,
        });
      }
    } catch (e) { /* one feed down: keep the other */ }
  }
  items.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  return json({ ok: true, count: items.length, items: items.slice(0, 30) });
}

/* ── 6 · Local events (Bing News RSS → JSON) ────────────────────────── */
// The Discover screen's "What's happening" list used to go through
// api.rss2json.com, a third-party relay that 429s under load. This is the
// same shape as /news: fetch the feed here, trim to the fields the app
// renders, return JSON. Bing News RSS answers 200 with an XML body (it
// returns 206 for range requests, which is why /health marks it !ok).
//
// Query is a city name; the city comes from the app's reverse geocode.
// No allowlist needed — it is a search query, not a URL.
const EVENTS_KEEP = /event|festival|concert|show|live|tour|parade|market|fair|fest|comedy|theater|theatre|screening|party|exhibit|museum|art|music|dance|game|race|walk|run|open mic|holiday|christmas|halloween|community|free/i;

async function handleEvents(url) {
  const city = (url.searchParams.get("city") || "").replace(/[^A-Za-z .'-]/g, "").trim().slice(0, 60) || "Albuquerque";
  const q = encodeURIComponent(city + " events festival concert");
  const feed = "https://www.bing.com/news/search?q=" + q + "&format=RSS";
  let items = [];
  try {
    const r = await fetch(feed, {
      headers: { "user-agent": "Mozilla/5.0", "accept": "application/rss+xml, application/xml" },
    });
    if (r.ok || r.status === 206) {
      const xml = await r.text();
      const blocks = xml.split("<item>").slice(1);
      for (const b of blocks) {
        const pick = (tag) => {
          const m = b.match(new RegExp("<" + tag + ">(.*?)</" + tag + ">", "s"));
          return m ? m[1].replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1").trim() : "";
        };
        const title = decodeEntities(pick("title"));
        if (!title) continue;
        items.push({ title, link: pick("link"), pubDate: pick("pubDate") });
      }
    }
  } catch (e) { /* feed down → empty list, the app shows its empty state */ }
  // Newest first; keep what looks like an event, but never return nothing if
  // the filter is too strict for a quiet week.
  items.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  const looksEvent = items.filter((it) => EVENTS_KEEP.test(it.title));
  const out = (looksEvent.length ? looksEvent : items).slice(0, 12);
  return json({ ok: true, city, count: out.length, items: out });
}

/* ── 7 · Area: place name + state crime context ────────────────────── */
// The safety card used to be an Albuquerque-only template with fixed
// numbers. This resolves the device's actual place (Census geocoder, no
// key) and, for the state, the FBI Crime Data Explorer's monthly rates,
// summed into an annual rate per 100,000. The numbers only change monthly,
// so the result is cached per state for 12 h (the FBI API's shared DEMO
// key allows ~30 calls/hour).
const CENSUS_GEO = "https://geocoding.geo.census.gov/geocoder/geographies/coordinates";
const FBI_CDE = "https://api.usa.gov/crime/fbi/cde/summarized/state";
const fbiCache = {};

async function censusArea(lat, lon) {
  const q = new URLSearchParams({
    x: String(lon), y: String(lat),
    benchmark: "Public_AR_Current", vintage: "Current_Current",
    layers: "States,Counties,Incorporated Places", format: "json",
  });
  const r = await fetch(CENSUS_GEO + "?" + q.toString(),
    { headers: { "user-agent": "rideshare-app/1.0" } });
  if (!r.ok) throw new Error("census " + r.status);
  const d = await r.json();
  const g = (d.result && d.result.geographies) || {};
  const st = (g.States || [])[0] || {};
  const co = (g.Counties || [])[0] || {};
  const pl = (g["Incorporated Places"] || [])[0] || {};
  return {
    state: st.NAME || "", abbr: st.STUSAB || "",
    county: co.BASENAME || "",
    place: pl.BASENAME || "",
  };
}

// FBI answers per month, per 100,000: an annual rate is the sum of 12.
function sumYear(series, year) {
  let total = 0, n = 0;
  for (const [m, v] of Object.entries(series || {})) {
    if (m.endsWith("-" + year)) { total += v; n++; }
  }
  return n === 12 ? total : null;
}

async function fbiRates(abbr, key) {
  const hit = fbiCache[abbr];
  const now = Date.now();
  if (hit && now - hit.t < 12 * 3600 * 1000) return hit.data;

  const out = { year: 0, violent: null, property: null, homicide: null,
                usViolent: null, usProperty: null, usHomicide: null };
  const slugs = [["violent-crime", "violent"], ["property-crime", "property"], ["homicide", "homicide"]];
  let year = 0;
  for (const [slug, field] of slugs) {
    let done = false;
    for (const y of [2025, 2024, 2023]) {
      const u = FBI_CDE + "/" + abbr + "/" + slug + "?from=01-" + y + "&to=12-" + y + "&API_KEY=" + key;
      const r = await fetch(u, { headers: { "user-agent": "rideshare-app/1.0" } });
      if (r.status === 429) throw new Error("fbi rate limited");
      if (!r.ok) throw new Error("fbi " + r.status);
      const d = await r.json();
      const rates = (d && d.offenses && d.offenses.rates) || {};
      const stateKeys = Object.keys(rates).filter(k => / Offenses$/.test(k) && k !== "United States Offenses");
      const sv = sumYear(stateKeys.length ? rates[stateKeys[0]] : null, y);
      const uv = sumYear(rates["United States Offenses"], y);
      if (sv != null && uv != null) {
        out[field] = sv; out["us" + field.charAt(0).toUpperCase() + field.slice(1)] = uv;
        if (!year) year = y;
        done = true;
        break;
      }
    }
    if (!done) return null;   // no complete year for this state
  }
  out.year = year;
  fbiCache[abbr] = { t: now, data: out };
  return out;
}

async function handleArea(url, env) {
  const lat = parseFloat(url.searchParams.get("lat"));
  const lon = parseFloat(url.searchParams.get("lon"));
  if (!isFinite(lat) || !isFinite(lon)) return json({ error: "lat and lon required" }, 400);
  let area;
  try { area = await censusArea(lat, lon); }
  catch (e) { return json({ error: String(e && e.message || e) }, 502); }
  let apd = null;
  if (area.abbr === "NM") { try { apd = await apdAreaFor(lat, lon); } catch (e) {} }
  let stats = null;
  try { stats = await fbiRates(area.abbr, (env && env.USAGOV_KEY) || "DEMO_KEY"); } catch (e) {}
  return json({ ...area, apd, stats });
}

/* ── 6 · Pluto now/next guide ───────────────────────────────────────── */
// GET /pluto/guide?ids=<id>,<id>  →  { updatedAt, channels: { "<id>": { now: {...}, next: {...}, at: {...} } } }
// (plus a per-channel timeline when the caller passes ?timeline=1).
//
// The timeline lives on api.pluto.tv/v2/channels?start=...&stop=... — a full
// day's schedule for the WHOLE line-up is ~5 MB (the ~9-hour window is the
// practical cap before Pluto stops honouring stop). The browser cannot fetch
// it (CORS is pluto.tv-only), so the Worker fetches ONE window and trims it
// down to what the back seat needs: title, start, stop, and the episode
// one-liner. A window is cached in the isolate for 10 minutes and shared by
// every request, so the 27 MB/day bill lands on the Worker, not the tablet.
const GUIDE_MS = 10 * 60 * 1000;
const guideCache = {};   // country -> { t, byId: { id: [programme,...] } }

async function guideWindow(hours, clientIp, country) {
  const now = Date.now();
  const ck = country || "XX";
  const hit = guideCache[ck];
  if (hit && now - hit.t < GUIDE_MS) return hit;
  // back up an hour so a programme that started just before now is still found
  const start = new Date(now - 60 * 60 * 1000).toISOString();
  const stop = new Date(now + Math.min(hours || 6, 9) * 3600 * 1000).toISOString();
  const u = "https://api.pluto.tv/v2/channels?start=" + encodeURIComponent(start) +
            "&stop=" + encodeURIComponent(stop);
  // The Worker's own egress geolocates to the UK, which gives Pluto's 194-channel
  // UK line-up — the US ids from pluto.js do not exist in it. Pluto honours
  // X-Forwarded-For for geolocation (verified: a UK IP on the header flips the
  // answer to the 194 list), so the caller's real IP is forwarded to get the
  // 477-channel US list the tablet is actually looking at.
  const h = { "user-agent": "Mozilla/5.0", accept: "application/json" };
  if (clientIp) h["x-forwarded-for"] = clientIp;
  const r = await fetch(u, { headers: h });
  if (!r.ok) throw new Error("pluto guide " + r.status);
  const d = await r.json();
  const byId = {};
  (Array.isArray(d) ? d : []).forEach((c) => {
    const id = c._id || c.id;
    if (!id || !Array.isArray(c.timelines)) return;
    byId[id] = c.timelines.map((t) => ({
      title: t.title || "",
      start: t.start, stop: t.stop,
      desc: (t.episode && (t.episode.description || "")) || "",
      genre: (t.episode && t.episode.genre) || "",
    }));
  });
  guideCache[ck] = { t: now, byId };
  return guideCache[ck];
}

function guideSlice(list, nowMs) {
  if (!list || !list.length) return { now: null, next: null };
  let now = null, next = null;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const a = Date.parse(p.start), b = Date.parse(p.stop);
    if (!isFinite(a) || !isFinite(b)) continue;
    if (a <= nowMs && nowMs < b) { now = p; next = list[i + 1] || null; break; }
    if (a > nowMs) { next = p; break; }
  }
  return { now, next };
}

async function handlePlutoGuide(url, request) {
  const raw = (url.searchParams.get("ids") || "").trim();
  const ids = raw ? raw.split(",").map((s) => s.trim()).filter(Boolean) : null;
  const wantTimeline = url.searchParams.get("timeline") === "1";
  if (ids && ids.length > 60) return json({ error: "too many ids (max 60)" }, 400);
  let win;
  const ip = (request && request.headers.get("cf-connecting-ip")) || "";
  const country = (request && request.headers.get("cf-ipcountry")) || "";
  try { win = await guideWindow(parseFloat(url.searchParams.get("hours")) || 6, ip, country); }
  catch (e) { return json({ error: String(e && e.message || e) }, 502); }
  const nowMs = Date.now();
  const out = {};
  const list = ids || Object.keys(win.byId);
  list.forEach((id) => {
    const rows = win.byId[id] || [];
    if (!rows.length) return;
    const s = guideSlice(rows, nowMs);
    out[id] = wantTimeline ? { list: rows } : s;
  });
  return json({ updatedAt: new Date(nowMs).toISOString(), count: Object.keys(out).length, channels: out });
}

/* ── Router ─────────────────────────────────────────────────────────── */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    try {
      switch (url.pathname) {
        case "/health":      return await handleHealth(url);
        case "/nowplaying":  return await handleNowPlaying(url);
        case "/pluto/channels": return await handlePluto();
        case "/pluto/proxy":  return await handlePlutoProxy(url);
        case "/pluto/guide":  return await handlePlutoGuide(url, request);
        case "/apd/area":     return await handleApdArea(url);
        case "/news":         return await handleNews(url);
        case "/events":       return await handleEvents(url);
        case "/area":         return await handleArea(url, env);
        case "/":
          return json({ ok: true, jobs: ["health", "nowplaying", "pluto/channels", "pluto/proxy", "pluto/guide", "apd/area", "news", "events", "area"] });
        default:
          return json({ error: "not found" }, 404);
      }
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  },
};
