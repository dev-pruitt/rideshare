/**
 * rideshare-api — one Cloudflare Worker, three jobs.
 *
 *   1. GET  /health?urls=...        Stream health: probe a list of channel URLs
 *   2. GET  /nowplaying?url=...     ICY "artist - title" from an audio stream
 *   3. GET  /pluto/channels         Pluto TV channel catalogue (CORS-blocked otherwise)
 *
 * Deployed on the t64.org zone as a route, alongside the GitHub Pages site.
 * The Pages site stays static; this only serves JSON.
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
  const r = await icyTitle(target);
  return json(r);
}

/* ── 3 · Pluto TV catalogue ─────────────────────────────────────────── */
// api.pluto.tv answers only to pluto.tv (CORS), so the browser can't call it.
async function handlePluto() {
  try {
    const r = await fetch(
      "https://api.pluto.tv/v2/channels?limit=200",
      { headers: { "user-agent": "Mozilla/5.0", accept: "application/json" } }
    );
    if (!r.ok) return json({ error: "pluto " + r.status }, 502);
    const d = await r.json();
    const list = (Array.isArray(d) ? d : (d.channels || [])).map((c) => {
      const urls = (c.stitched && c.stitched.urls) || [];
      const hls = urls.find((u) => u.type === "hls") || urls[0];
      return {
        id: c._id || c.id,
        name: c.name,
        category: c.category,
        summary: c.summary,
        logo: (c.logo && c.logo.path) || (c.colorLogoPNG && c.colorLogoPNG.path) || null,
        stream: hls && hls.url ? hls.url : null,
      };
    }).filter((c) => c.stream);
    return json({ count: list.length, channels: list.slice(0, 100) });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 502);
  }
}

/* ── Router ─────────────────────────────────────────────────────────── */
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    try {
      switch (url.pathname) {
        case "/health":      return await handleHealth(url);
        case "/nowplaying":  return await handleNowPlaying(url);
        case "/pluto/channels": return await handlePluto();
        case "/":
          return json({ ok: true, jobs: ["health", "nowplaying", "pluto/channels"] });
        default:
          return json({ error: "not found" }, 404);
      }
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  },
};
