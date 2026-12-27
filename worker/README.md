# rideshare-api — the Cloudflare Worker

One small Worker on the `t64.org` zone that does the three jobs a static site can't.

| Job | Endpoint | Why it needs a server |
|---|---|---|
| **Stream health** | `GET /health?urls=<url>,<url>` | Probes channels and reports dead ones; needs to run on a schedule and keep a result |
| **Now playing** | `GET /nowplaying?url=<stream>` | Reads `icy-metaint` metadata out of the audio stream the browser can't parse |
| **Pluto** | `GET /pluto/channels` | `api.pluto.tv` only answers to `pluto.tv` — CORS blocks our origin |

Every response is JSON with `access-control-allow-origin: *`. All three are best-effort:
the static site works exactly as it does today if the Worker is missing.

## Deploy

Requires a Cloudflare login (or `CLOUDFLARE_API_TOKEN` in the environment).

```bash
cd worker
npx wrangler deploy --account-id <your-account-id>
```

Then set the route in the Cloudflare dashboard (zone **t64.org**):

- `api.rideshare.t64.org/*` → Worker `rideshare-api`

(Or add it to `wrangler.toml` as `routes = [{ pattern = "api.rideshare.t64.org/*", custom_domain = true }]`.)

Finally, in `index.html`:

```js
var WORKER_BASE = "https://api.rideshare.t64.org";
```

That single line turns on:

- ICY now-playing titles for every station that doesn't have a JSON feed (Radio Paradise, WQXR, all the broadcast stations)
- the health data behind the Music grid
- the Pluto channel list for the Watch tab

## Local test

```bash
node --experimental-vm-modules /tmp/wtest.mjs   # covers health / nowplaying / pluto with stubbed fetch
```

## Health schedule (optional)

The Worker exposes `/health` but doesn't run on a timer. To check nightly, add a
Cron Trigger in `wrangler.toml`:

```toml
[triggers]
crons = ["0 9 * * *"]   # 09:00 UTC daily
```

and handle the `scheduled` event in `src/index.js` by probing every channel URL
from a copy of `channels.js`. Until then, health is on demand.

## Security notes

- No secrets in the Worker. Pluto and Radio Browser are keyless.
- The `/nowplaying` endpoint fetches a URL supplied in the query string. It only
  performs a GET and returns the ICY title, but it is an SSRF-shaped endpoint —
  restrict it to known stream hosts if this ever goes public.
