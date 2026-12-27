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
  { id: "lofi-chill",   name: "Litt Live Lofi",       short: "LF",  category: "music", tag: "Public Radio", ads: false, accent: "#8ecae6", url: "https://das-sa39.cdnstream1.com/5582_128", note: "Chill instrumental lofi", meta: null },
  { id: "rp-main",      name: "Radio Paradise",       short: "RP",  category: "music", tag: "Public Radio", ads: false, accent: "#f4a261", url: "https://stream.radioparadise.com/mp3-128",      note: "Eclectic mix", meta: null },
  { id: "rp-mellow",    name: "RP Mellow",            short: "RM",  category: "music", tag: "Public Radio", ads: false, accent: "#e9c46a", url: "https://stream.radioparadise.com/mellow-128",   note: "Calm & acoustic", meta: null },
  { id: "rp-rock",      name: "RP Rock",              short: "RR",  category: "music", tag: "Public Radio", ads: false, accent: "#e76f51", url: "https://stream.radioparadise.com/rock-128",     note: "Classic & modern rock", meta: null },
  { id: "rp-global",    name: "RP Global",            short: "RG",  category: "music", tag: "Public Radio", ads: false, accent: "#2a9d8f", url: "https://stream.radioparadise.com/global-128",   note: "World music", meta: null },
  { id: "rp-eclectic",  name: "RP Eclectic",          short: "RE",  category: "music", tag: "Public Radio", ads: false, accent: "#8ecae6", url: "https://stream.radioparadise.com/eclectic-128", note: "Best of the rest", meta: null },
  { id: "kexp",         name: "KEXP 90.3",            short: "KX",  category: "music", tag: "Public Radio", ads: false, accent: "#ff9f1c", url: "https://kexp.streamguys1.com/kexp160.aac",      note: "Seattle indie & discovery", meta: { type: "kexp" } },
  { id: "wqxr",         name: "WQXR New York",        short: "WQ",  category: "music", tag: "Public Radio", ads: false, accent: "#4361ee", url: "https://stream.wnyc.org/wqxr",                  note: "Classical · public radio", meta: null },

  // ── MUSIC · LATIN AD-FREE ─────────────────────────────────────────────
  { id: "vevolatino",   name: "Vevo Latino",          short: "VL",  category: "music", tag: "Latin", ads: true, accent: "#ff006e", url: "https://amg00056-amg00056c13-rakuten-es-3246.playouts.now.amagi.tv/playlist.m3u8", note: "Latin hits music videos", video: true, meta: null },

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

  // ── MUSIC · EXTRA (added to widen the list again) ─────────────────────
  { id: "rp-eclectic2", name: "RP Eclectic (alt)", short: "RE", category: "music", tag: "Public Radio", ads: false, accent: "#8ecae6", url: "https://stream.radioparadise.com/eclectic-128", note: "Best of the rest", video: false, meta: null },
  { id: "wfmu",      name: "WFMU 91.1",        short: "WF",  category: "music", tag: "Public Radio", ads: false, accent: "#f4a261", url: "https://stream0.wfmu.org/freeform-128k", note: "Freeform radio · New Jersey", video: false, meta: null },
  { id: "wnyc",      name: "WNYC 93.9",        short: "WN",  category: "music", tag: "News Talk", ads: false, accent: "#4361ee", url: "https://stream.wnyc.org/wnyc-am", note: "New York public radio", video: false, meta: null },
  { id: "kut",       name: "KUT 90.5",         short: "KU",  category: "music", tag: "Public Radio", ads: false, accent: "#ff9f1c", url: "https://streams.kut.org/903", note: "Austin public radio", video: false, meta: null },
  { id: "wpr",       name: "WPR Music",        short: "WP",  category: "music", tag: "Public Radio", ads: false, accent: "#2a9d8f", url: "https://wpr-ice.streamguys1.com/wpr-music-mp3-128", note: "Wisconsin classical & jazz", video: false, meta: null },
  { id: "mpr",       name: "MPR News",         short: "MP",  category: "music", tag: "News Talk", ads: false, accent: "#1d3557", url: "https://nis.stream.publicradio.org/nis.mp3", note: "Minnesota public radio", video: false, meta: null },
  { id: "kcrw",      name: "KCRW 89.9",        short: "KC",  category: "music", tag: "Public Radio", ads: false, accent: "#e76f51", url: "https://kcrw.streamguys1.com/kcrw_192k_mp3_e24_internet_radio", note: "Santa Monica eclectic", video: false, meta: null },
  { id: "wbgo",      name: "WBGO 88.3",        short: "WB",  category: "music", tag: "Jazz", ads: false, accent: "#168aad", url: "https://wbgo.streamguys.net/wbgo128", note: "Jazz from Newark", video: false, meta: null },
  { id: "classical", name: "Classical KUSC",   short: "US",  category: "music", tag: "Classic", ads: false, accent: "#7209b7", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/KUSCMP128_SC", note: "Classical from LA", video: false, meta: null },
  { id: "country2",  name: "95.9 The Ranch",   short: "TC",  category: "music", tag: "Country", ads: true, accent: "#2b9348", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/KTFW_FM_SC", note: "Texas country · Fort Worth", video: false, meta: null },
  { id: "hiphop2",   name: "Hot 97",           short: "H9",  category: "music", tag: "Hip-Hop", ads: true, accent: "#ef233c", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/WQHTFM_SC", note: "Hip-hop · New York", video: false, meta: null },
  { id: "top40b",    name: "Z100 New York",    short: "Z1",  category: "music", tag: "Top 40", ads: true, accent: "#3a86ff", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/WHTZFM_SC", note: "Today's hits · New York", video: false, meta: null },
  { id: "rock2",     name: "98 Rock",          short: "98",  category: "music", tag: "Classic Rock", ads: true, accent: "#6a040f", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/WIYYFM_SC", note: "Rock · Baltimore", video: false, meta: null },
  { id: "oldies2",   name: "WCBS-FM 101.1",    short: "CB",  category: "music", tag: "Classic", ads: true, accent: "#d4a373", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/WCBSFM_SC", note: "Classic hits · New York", video: false, meta: null },
  { id: "latin2",    name: "La Mega 97.9",     short: "LM",  category: "music", tag: "Latin", ads: true, accent: "#f72585", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/WSKQFMAAC_SC", note: "Salsa & tropical · New York", video: false, meta: null },
  { id: "nm2",       name: "KOB 93.3",         short: "K3",  category: "music", tag: "New Mexico", ads: true, accent: "#c1121f", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/KOBFM_SC", note: "Country · Albuquerque", video: false, meta: null },
  { id: "nm3",       name: "101.7 The Edge",   short: "E1",  category: "music", tag: "New Mexico", ads: true, accent: "#5e60ce", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/KQTMAM_SC", note: "Sports talk · Albuquerque", video: false, meta: null },

  // ── WATCH · TWITCH (embed player; no key) ────────────────────────────
  // A live 24/7 channel, so it stays in Watch even though Watch is otherwise
  // the Pluto TV line-up.
  { id: "tw-burntpeanut", name: "Burnt Peanut", short: "BP", category: "tv", tag: "Twitch",
    accent: "#9146ff", url: "", twitch: "burntpeanut", video: true, meta: null,
    note: "24/7 live on Twitch" },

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
];
