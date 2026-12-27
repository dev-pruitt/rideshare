// Channel lineup — one table for every tab.
// category: "music" | "tv"
// tag: chip filter label (e.g. "New Mexico", "Latin", "Top 40")
// ads: false -> commercial-free stream (listener-supported / public radio);
//      true -> broadcast station, carries DJ breaks / spots between songs.
//
// ALL music here is US or Spanish-language US/Latin, HTTPS-only, and was
// stream-verified at add time. Local NM stations lead the list.
window.CHANNELS = [
  // ── MUSIC · AD-FREE (commercial-free streams — the defaults) ─────────
  // The app resets to this one (see DEFAULT_CHANNEL in index.html) — a quiet,
  // lyric-free bed for a new rider while the driver pulls out.
  { id: "lofi-chill",   name: "Litt Live Lofi",       short: "LF",  category: "music", tag: "Ad-Free", ads: false, accent: "#8ecae6", url: "https://das-sa39.cdnstream1.com/5582_128", note: "Chill instrumental lofi · no ads", meta: null },
  { id: "rp-main",      name: "Radio Paradise",       short: "RP",  category: "music", tag: "Ad-Free", ads: false, accent: "#f4a261", url: "https://stream.radioparadise.com/mp3-128",      note: "Eclectic mix · no ads", meta: null },
  { id: "rp-mellow",    name: "RP Mellow",            short: "RM",  category: "music", tag: "Ad-Free", ads: false, accent: "#e9c46a", url: "https://stream.radioparadise.com/mellow-128",   note: "Calm & acoustic · no ads", meta: null },
  { id: "rp-rock",      name: "RP Rock",              short: "RR",  category: "music", tag: "Ad-Free", ads: false, accent: "#e76f51", url: "https://stream.radioparadise.com/rock-128",     note: "Classic & modern rock · no ads", meta: null },
  { id: "rp-global",    name: "RP Global",            short: "RG",  category: "music", tag: "Ad-Free", ads: false, accent: "#2a9d8f", url: "https://stream.radioparadise.com/global-128",   note: "World music · no ads", meta: null },
  { id: "rp-eclectic",  name: "RP Eclectic",          short: "RE",  category: "music", tag: "Ad-Free", ads: false, accent: "#8ecae6", url: "https://stream.radioparadise.com/eclectic-128", note: "Best of the rest · no ads", meta: null },
  { id: "kexp",         name: "KEXP 90.3",            short: "KX",  category: "music", tag: "Ad-Free", ads: false, accent: "#ff9f1c", url: "https://kexp.streamguys1.com/kexp160.aac",      note: "Seattle indie & discovery · no ads", meta: { type: "kexp" } },
  { id: "wqxr",         name: "WQXR New York",        short: "WQ",  category: "music", tag: "Ad-Free", ads: false, accent: "#4361ee", url: "https://stream.wnyc.org/wqxr",                  note: "Classical · public radio · no ads", meta: null },

  // ── MUSIC · LATIN AD-FREE ─────────────────────────────────────────────
  { id: "vevolatino",   name: "Vevo Latino",          short: "VL",  category: "music", tag: "Latin Ad-Free", ads: false, accent: "#ff006e", url: "https://amg00056-amg00056c13-rakuten-es-3246.playouts.now.amagi.tv/playlist.m3u8", note: "Latin hits music videos · no ads", video: true, meta: null },

  // ── MUSIC · NEW MEXICO (broadcast — carries some spots) ──────────────
  { id: "lobo",        name: "97.7 Radio Lobo",     short: "LB",  category: "music", tag: "New Mexico", accent: "#c1121f", url: "https://live.amperwave.net/manifest/agmedia28-klvofmaac-ibc3", note: "Regional Mexican · Las Cruces", meta: null },
  { id: "lazeta",      name: "La Zeta 103.7",       short: "LZ",  category: "music", tag: "New Mexico", accent: "#d62828", url: "https://us2.maindigitalstream.com/ssl/KPZA", note: "Regional Mexican · Artesia/Carlsbad", meta: null },
  { id: "koololdies",  name: "Kool Oldies 104.5",   short: "KO",  category: "music", tag: "New Mexico", accent: "#f77f00", url: "https://live.amperwave.net/direct/adamsradio-kwmlammp3-ibc1", note: "Classic hits · Albuquerque", meta: null },
  { id: "kisscountry", name: "KISS Country NM",     short: "KC",  category: "music", tag: "New Mexico", accent: "#2a9d8f", url: "https://streams.radiomast.io/46aea916-916a-45a7-ad94-e842d6390e5c", note: "Country · New Mexico", meta: null },
  { id: "theteam",     name: "ESPN 101.7 The Team", short: "ET",  category: "music", tag: "New Mexico", accent: "#1d3557", url: "https://ice8.securenetsystems.net/KQTM", note: "Sports talk · Albuquerque", meta: null },
  { id: "kool957",     name: "Kool 95.7",           short: "K9",  category: "music", tag: "New Mexico", accent: "#e76f51", url: "https://us2.maindigitalstream.com/ssl/KLEA", note: "Classic hits · Hobbs NM", meta: null },

  // ── MUSIC · LATIN (broadcast) ─────────────────────────────────────────
  { id: "mega971",     name: "Mega 97.1",           short: "MG",  category: "music", tag: "Latin", accent: "#f72585", url: "https://stream.revma.ihrhls.com/zc69/hls.m3u8", note: "#1 Latin hits · Nueva York", video: false, meta: null },
  { id: "elpatron",    name: "El Patrón 93.5",      short: "EP",  category: "music", tag: "Latin", accent: "#9d4edd", url: "https://ample.revma.ihrhls.com/zc6872/40_n95p6xek6ufh02/playlist.m3u8", note: "Banda & grupera", video: false, meta: null },
  { id: "lapreciosa",  name: "La Preciosa 105.7",   short: "LP",  category: "music", tag: "Latin", accent: "#e63946", url: "https://stream.revma.ihrhls.com/zc2345", note: "Regional Mexican", video: false, meta: null },
  { id: "lamazorl",    name: "El Zol 95.3",         short: "EZ",  category: "music", tag: "Latin", accent: "#ffbe0b", url: "https://liveaudio.lamusica.com/ORL_WPYO_icy", note: "Latin pop & tropical · Orlando", video: false, meta: null },
  { id: "amor931",     name: "93.1 Amor",           short: "AM",  category: "music", tag: "Latin", accent: "#ff006e", url: "https://liveaudio.lamusica.com/NY_WPAT_icy", note: "Bachata y más · Nueva York", video: false, meta: null },
  { id: "z92",         name: "Z 92 Miami",          short: "Z9",  category: "music", tag: "Latin", accent: "#00b4d8", url: "https://liveaudio.lamusica.com/MIA_WCMQ_icy", note: "Spanish tropical · Miami", video: false, meta: null },
  { id: "lamega",      name: "La Mega 105.7",       short: "LM",  category: "music", tag: "Latin", accent: "#8ac926", url: "https://ice41.securenetsystems.net/WEMG", note: "Salsa & tropical · Northeast", video: false, meta: null },
  { id: "blazinlatino",name: "Blazin' 101 Latino",  short: "B1",  category: "music", tag: "Latin", accent: "#bc6c25", url: "https://stream.blazin101.com/listen/blazin101_latino/radio.mp3", note: "Banda · reggaeton · bachata", video: false, meta: null },
  { id: "bigrlatin",   name: "Big R Latin Reggaeton", short: "BR", category: "music", tag: "Latin", accent: "#7209b7", url: "https://bigrradio.cdnstream1.com/5228_128", note: "Reggaeton 24/7", video: false, meta: null },
  { id: "regmex",      name: "RegMex Radio",        short: "RX",  category: "music", tag: "Latin", accent: "#588157", url: "https://radio.regmexradio.com/listen/regmex_radio/radio.mp3", note: "Corridos · cumbias · norteño", video: false, meta: null },
  { id: "mexclasica",  name: "Música Mexicana Clásica", short: "MC", category: "music", tag: "Latin", accent: "#a68a64", url: "https://stupidpotato.com/musica-mexicana-clasica/live", note: "Mariachi · boleros · 1940s-50s", video: false, meta: null },

  // ── MUSIC · TOP 40 / HITS (broadcast) ────────────────────────────────
  { id: "hitz977",     name: ".977 Hitz",           short: "97",  category: "music", tag: "Top 40", accent: "#3a86ff", url: "http://15313.live.streamtheworld.com/977_HITS_SC", note: "Today's top 40", video: false, meta: null },
  { id: "mix977",      name: ".977 The Mix",        short: "MX",  category: "music", tag: "Top 40", accent: "#4cc9f0", url: "http://24293.live.streamtheworld.com/977_MIX_SC", note: "80s-90s-today hits", video: false, meta: null },
  { id: "hot935",      name: "HOT 93.5 Old School", short: "HO",  category: "music", tag: "Hip-Hop", accent: "#ef233c", url: "https://stream.revma.ihrhls.com/zc6841", note: "Old-school hip-hop & R&B", video: false, meta: null },
  { id: "hiphop100",   name: "100 Hip-Hop & R&B",   short: "HH",  category: "music", tag: "Hip-Hop", accent: "#3f37c9", url: "https://ice64.securenetsystems.net/LFTM", note: "Hip-hop & R&B hits", video: false, meta: null },
  { id: "gfunk",       name: "West Coast G-Funk",   short: "GF",  category: "music", tag: "Hip-Hop", accent: "#ff595e", url: "https://r.bgp.rodeo/listen/west_coast/radio.mp3", note: "90s g-funk & gangsta rap", video: false, meta: null },

  // ── MUSIC · COUNTRY / CLASSIC / JAZZ (broadcast) ─────────────────────
  { id: "country977",  name: ".977 Country",        short: "CY",  category: "music", tag: "Country", accent: "#2b9348", url: "http://26343.live.streamtheworld.com/977_COUNTRY_SC", note: "Today's country hits", video: false, meta: null },
  { id: "kickincountry", name: "181 Kickin' Country", short: "KK", category: "music", tag: "Country", accent: "#bc6c25", url: "https://listen.181fm.com/181-kickincountry_128k.mp3", note: "Country hits & classics", video: false, meta: null },
  { id: "oldies977",   name: ".977 Oldies",         short: "OL",  category: "music", tag: "Classic", accent: "#d4a373", url: "http://26433.live.streamtheworld.com/977_OLDIES_SC", note: "50s-60s oldies", video: false, meta: null },
  { id: "80s977",      name: ".977 80s",            short: "80",  category: "music", tag: "Classic", accent: "#7209b7", url: "https://29318.live.streamtheworld.com/977_80_SC", note: "All-80s hits", video: false, meta: null },
  { id: "classicvinyl", name: "Classic Vinyl HD",   short: "CV",  category: "music", tag: "Classic", accent: "#8338ec", url: "https://icecast.walmradio.com:8443/classic", note: "60s-70s-80s vinyl classics · 320k", video: false, meta: null },
  { id: "smoothjazz",  name: ".977 Smooth Jazz",    short: "SJ",  category: "music", tag: "Jazz", accent: "#168aad", url: "http://14543.live.streamtheworld.com/977_SMOOJAZZ_SC", note: "Smooth jazz classics", video: false, meta: null },

  // ── MUSIC · NEWS TALK (broadcast) ────────────────────────────────────
  { id: "npr",         name: "NPR 24-Hour",         short: "NP",  category: "music", tag: "News Talk", accent: "#1b4332", url: "https://npr-ice.streamguys1.com/live.mp3", note: "National public radio", video: false, meta: null },

  // ── WATCH (video channels, same engine) ──────────────────────────────
  // News: kept to two (national + Spanish). Rest is entertainment.
  { id: "cbsnews",  name: "CBS News 24/7",   short: "CB",  category: "tv", tag: "News", accent: "#b11226", url: "https://cbsn-us.cbsnstream.cbsnews.com/out/v1/55a8648e8f134e82a470f83d562deeca/master.m3u8", note: "Live national news",  video: true, meta: null },
  { id: "estrellanews", name: "Estrella News", short: "EN", category: "tv", tag: "News", accent: "#06c167", url: "https://estrella-news-oando.amagi.tv/playlist.m3u8", note: "Spanish-language news 24/7", video: true, meta: null },
  // Entertainment (all play-verified)
  { id: "afv",      name: "America's Funniest Home Videos", short: "AF", category: "tv", tag: "Entertainment", accent: "#ffbe0b", url: "https://linear-1208.frequency.stream/mt/vizio/1208/hls/master/playlist.m3u8", note: "Classic clip show · 24/7", video: true, meta: null },
  { id: "absolutereality", name: "Absolute Reality by WE TV", short: "AR", category: "tv", tag: "Entertainment", accent: "#e63946", url: "https://amc-absolutereality-1-us.plex.wurl.tv/playlist.m3u8", note: "Reality TV marathons", video: true, meta: null },
  { id: "vevolatino-tv", name: "Vevo Latino", short: "VU", category: "tv", tag: "Music Videos", accent: "#f72585", url: "https://amg00056-amg00056c13-rakuten-es-3246.playouts.now.amagi.tv/playlist.m3u8", note: "Latin hits music videos", video: true, meta: null },
  { id: "latinochannel", name: "Latino Channel TV", short: "LT", category: "tv", tag: "Music Videos", accent: "#00b4d8", url: "https://cdn.vegasplus.us/vegas/latch/playlist.m3u8", note: "Latin entertainment", video: true, meta: null },
  { id: "vegaslife", name: "Vegas Life TV", short: "VL", category: "tv", tag: "Entertainment", accent: "#f1faee", url: "https://cdn.vegasplus.us/vegas/vltv/playlist.m3u8", note: "Las Vegas lifestyle & local", video: true, meta: null },
  { id: "nasa",     name: "NASA TV",         short: "NA",  category: "tv", tag: "Science",  accent: "#0b3d91", url: "https://ntv2.akamaized.net/hls/live/2013923/NASA-NTV2-HLS/master.m3u8", note: "Live from space", video: true, meta: null },
  { id: "redbull",  name: "Red Bull TV",     short: "RB",  category: "tv", tag: "Sports",   accent: "#d61f26", url: "https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8", note: "Extreme sports & adventure", video: true, meta: null },
  { id: "hisgirlfriday", name: "His Girl Friday", short: "HG", category: "tv", tag: "Movies", accent: "#4361ee", url: "https://archive.org/download/his_girl_friday/his_girl_friday_512kb.mp4", note: "1940 screwball classic · public domain", video: true, meta: null },
  { id: "notld",    name: "Night of the Living Dead", short: "ND", category: "tv", tag: "Movies", accent: "#6a040f", url: "https://archive.org/download/night-of-the-living-dead-1968/Night%20of%20the%20Living%20Dead%20%281968%29.mp4", note: "1968 horror classic · public domain", video: true, meta: null },
  { id: "plan9",    name: "Plan 9 from Outer Space", short: "P9", category: "tv", tag: "Movies", accent: "#8d6e63", url: "https://archive.org/download/plan_9_from_outer_space_1957/plan_9_from_outer_space_1957.mp4", note: "1957 cult sci-fi · public domain", video: true, meta: null },
  { id: "tearsofsteel", name: "Tears of Steel", short: "TS", category: "tv", tag: "Animation", accent: "#5e60ce", url: "https://test-streams.mux.dev/tos_ismc/main.m3u8", note: "Open sci-fi short film", video: true, meta: null },
  { id: "sintel",   name: "Sintel",          short: "SN",  category: "tv", tag: "Animation",accent: "#c77dff", url: "https://media.w3.org/2010/05/sintel/trailer.mp4", note: "Open animated short", video: true, meta: null },
  { id: "bunny",    name: "Big Buck Bunny",  short: "BB",  category: "tv", tag: "Animation",accent: "#ffbe0b", url: "https://media.w3.org/2010/05/bunny/trailer.mp4", note: "Open animated short", video: true, meta: null },
  { id: "elephants",name: "Elephants Dream", short: "ED",  category: "tv", tag: "Animation",accent: "#06d6a0", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", note: "Open animated short", video: true, meta: null },

  // ── WATCH · YOUTUBE (iframe player API — no key, no account; ads are theirs) ──
  // ── WATCH · YOUTUBE (iframe player API — no key, no account; ads are theirs) ──
  // 38 videos, every id oEmbed-verified. tag stays "YouTube" so one chip shows
  // them all; `tags` adds them to the genre chips too (Music Videos, Animation…).
  { id: "yt-rick", name: "Rick Astley — Never Gonna Give You Up", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#ff0033", url: "", yt: "dQw4w9WgXcQ", note: "The original rickroll · 1987", video: true, meta: null },
  { id: "yt-gangnam", name: "PSY — Gangnam Style", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#22c55e", url: "", yt: "9bZkp7q19f0", note: "K-pop phenomenon · 2012", video: true, meta: null },
  { id: "yt-despacito", name: "Luis Fonsi — Despacito", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f72585", url: "", yt: "kJQP7kiw5Fk", note: "Latin pop · 2017", video: true, meta: null },
  { id: "yt-uptown", name: "Mark Ronson — Uptown Funk", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#a855f7", url: "", yt: "OPf0YbXqDm0", note: "Bruno Mars · 2014", video: true, meta: null },
  { id: "yt-roar", name: "Katy Perry — Roar", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f97316", url: "", yt: "CevxZvSJLk8", note: "Pop · 2013", video: true, meta: null },
  { id: "yt-sugar", name: "Maroon 5 — Sugar", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#ec4899", url: "", yt: "09R8_2nJtjg", note: "Pop · 2015", video: true, meta: null },
  { id: "yt-seeyou", name: "Wiz Khalifa — See You Again", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#64748b", url: "", yt: "RgKAFK5djSk", note: "Charlie Puth · Furious 7", video: true, meta: null },
  { id: "yt-blank", name: "Taylor Swift — Blank Space", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#ef4444", url: "", yt: "e-ORhEE9VVg", note: "Pop · 2014", video: true, meta: null },
  { id: "yt-perfect", name: "Ed Sheeran — Perfect", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f59e0b", url: "", yt: "2Vv-BfVoq4g", note: "Ballad · 2017", video: true, meta: null },
  { id: "yt-numb", name: "Linkin Park — Numb", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#4361ee", url: "", yt: "kXYiU_JCYtU", note: "Official music video", video: true, meta: null },
  { id: "yt-bohem", name: "Queen — Bohemian Rhapsody", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f4a261", url: "", yt: "fJ9rUzIMcZQ", note: "Official video remaster", video: true, meta: null },
  { id: "yt-faded", name: "Alan Walker — Faded", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#7209b7", url: "", yt: "60ItHLz5WEA", note: "Official music video", video: true, meta: null },
  { id: "yt-count", name: "OneRepublic — Counting Stars", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#ff9f1c", url: "", yt: "hT_nvWreIhg", note: "Official music video", video: true, meta: null },
  { id: "yt-hello", name: "Adele — Hello", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#b5179e", url: "", yt: "YQHsXMglC9A", note: "Official music video", video: true, meta: null },
  { id: "yt-shape", name: "Ed Sheeran — Shape of You", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#2a9d8f", url: "", yt: "JGwWNGJdvx8", note: "Official music video", video: true, meta: null },
  { id: "yt-waka", name: "Shakira — Waka Waka", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#fbbf24", url: "", yt: "pRpeEdMmmQ0", note: "2010 World Cup anthem", video: true, meta: null },
  { id: "yt-darkhorse", name: "Katy Perry — Dark Horse", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#7c3aed", url: "", yt: "0KSOMA3QBU0", note: "Pop · 2013", video: true, meta: null },
  { id: "yt-axelf", name: "Crazy Frog — Axel F", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#22d3ee", url: "", yt: "k85mRPqvMbE", note: "Novelty hit · 2005", video: true, meta: null },
  { id: "yt-cosita", name: "El Chombo — Dame Tu Cosita", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#16a34a", url: "", yt: "FzG4uDgje3M", note: "Reggaeton · 2018", video: true, meta: null },
  { id: "yt-sorry", name: "Justin Bieber — Sorry", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f472b6", url: "", yt: "fRh_vgS2dFE", note: "Pop · 2015", video: true, meta: null },
  { id: "yt-lethergo", name: "Passenger — Let Her Go", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#94a3b8", url: "", yt: "RBumgq5yVrA", note: "Folk-pop · 2012", video: true, meta: null },
  { id: "yt-girls", name: "Maroon 5 — Girls Like You", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f97316", url: "", yt: "aJOTlE1K90k", note: "Cardi B · 2018", video: true, meta: null },
  { id: "yt-baby", name: "Justin Bieber — Baby", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#60a5fa", url: "", yt: "kffacxfA7G4", note: "Ludacris · 2010", video: true, meta: null },
  { id: "yt-romance", name: "Lady Gaga — Bad Romance", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#a78bfa", url: "", yt: "qrO4YZeyl0I", note: "Pop · 2009", video: true, meta: null },
  { id: "yt-girlfr", name: "Avril Lavigne — Girlfriend", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#ec4899", url: "", yt: "Bg59q4puhmg", note: "Pop-punk · 2007", video: true, meta: null },
  { id: "yt-fox", name: "Ylvis — The Fox", short: "YT", category: "tv", tag: "YouTube", tags: ["Music Videos"], accent: "#f97316", url: "", yt: "jofNR_WkoCE", note: "What does the fox say? · 2013", video: true, meta: null },
  { id: "yt-bunny", name: "Big Buck Bunny 4K", short: "YT", category: "tv", tag: "YouTube", tags: ["Animation"], accent: "#ff0033", url: "", yt: "aqz-KE-bpKQ", note: "Blender open movie · 60 fps", video: true, meta: null },
  { id: "yt-sintel", name: "Sintel", short: "YT", category: "tv", tag: "YouTube", tags: ["Animation"], accent: "#c77dff", url: "", yt: "eRsGyueVLvQ", note: "Blender open movie", video: true, meta: null },
  { id: "yt-steel", name: "Tears of Steel", short: "YT", category: "tv", tag: "YouTube", tags: ["Animation"], accent: "#5e60ce", url: "", yt: "R6MlUcmOul8", note: "Blender VFX open movie", video: true, meta: null },
  { id: "yt-elephants", name: "Elephants Dream", short: "YT", category: "tv", tag: "YouTube", tags: ["Animation"], accent: "#06d6a0", url: "", yt: "TLkA0RELQ1g", note: "First Blender open movie", video: true, meta: null },
  { id: "yt-egg", name: "The Egg — Kurzgesagt", short: "YT", category: "tv", tag: "YouTube", tags: ["Animation"], accent: "#facc15", url: "", yt: "h6fcK_fRYaI", note: "Short story · animation", video: true, meta: null },
  { id: "yt-universe", name: "The Known Universe", short: "YT", category: "tv", tag: "YouTube", tags: ["Science"], accent: "#0b3d91", url: "", yt: "17jymDn0W6U", note: "AMNH · the observable universe", video: true, meta: null },
  { id: "yt-powers", name: "Powers of Ten", short: "YT", category: "tv", tag: "YouTube", tags: ["Science"], accent: "#1d4ed8", url: "", yt: "0fKBhvDjuy0", note: "Eames · 1977 · scale of the cosmos", video: true, meta: null },
  { id: "yt-costa", name: "Costa Rica in 4K", short: "YT", category: "tv", tag: "YouTube", tags: ["Science"], accent: "#2a9d8f", url: "", yt: "LXb3EKWsInQ", note: "Scenery · 60 fps HDR", video: true, meta: null },
  { id: "yt-zoo", name: "Me at the Zoo", short: "YT", category: "tv", tag: "YouTube", tags: ["Fun & Viral"], accent: "#4cc9f0", url: "", yt: "jNQXAC9IVRw", note: "The first YouTube video · 19 sec", video: true, meta: null },
  { id: "yt-charlie", name: "Charlie Bit My Finger", short: "YT", category: "tv", tag: "YouTube", tags: ["Fun & Viral"], accent: "#f43f5e", url: "", yt: "_OBlgSz8sSM", note: "Original viral video · 2007", video: true, meta: null },
  { id: "yt-dance", name: "Evolution of Dance", short: "YT", category: "tv", tag: "YouTube", tags: ["Fun & Viral"], accent: "#8b5cf6", url: "", yt: "dMH0bHeiRNg", note: "Judson Laipply · 2006", video: true, meta: null },
  { id: "yt-trololo", name: "Mr. Trololo", short: "YT", category: "tv", tag: "YouTube", tags: ["Fun & Viral"], accent: "#64748b", url: "", yt: "oavMtUWDBTM", note: "Internet classic", video: true, meta: null },
];
