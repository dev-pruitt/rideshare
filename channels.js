// Channel lineup — one table for every tab.
// category: "music" | "tv"
// meta: how the now-playing line is fetched (optional; omit for static labels)
//   somafm  -> https://somafm.com/songs/<id>.json (CORS *)
//   kexp    -> https://api.kexp.org/v2/plays/?format=json&limit=1 (CORS *)
//   none    -> shows `note` only
window.CHANNELS = [
  // ── MUSIC ────────────────────────────────────────────────────────────
  { id: "rp-main",    name: "Radio Paradise",       short: "RP",  category: "music", accent: "#f4a261", url: "https://stream.radioparadise.com/mp3-128",    note: "Eclectic main mix",       meta: null },
  { id: "rp-mellow",  name: "RP Mellow Mix",        short: "MM",  category: "music", accent: "#e9c46a", url: "https://stream.radioparadise.com/mellow-128", note: "Calm & acoustic",         meta: null },
  { id: "rp-rock",    name: "RP Rock Mix",          short: "RK",  category: "music", accent: "#e76f51", url: "https://stream.radioparadise.com/rock-128",   note: "Classic & modern rock",   meta: null },
  { id: "rp-global",  name: "RP Global Mix",        short: "GL",  category: "music", accent: "#2a9d8f", url: "https://stream.radioparadise.com/global-128", note: "World music",             meta: null },
  { id: "rp-eclectic",name: "RP Eclectic Mix",      short: "EC",  category: "music", accent: "#8ecae6", url: "https://stream.radioparadise.com/eclectic-128", note: "Best of the rest",       meta: null },

  { id: "groovesalad", name: "Groove Salad",        short: "GS",  category: "music", accent: "#4cc9f0", url: "https://ice1.somafm.com/groovesalad-128-mp3", note: "Chilled ambient beats", meta: { type: "somafm", id: "groovesalad" } },
  { id: "lush",        name: "Lush",                short: "LU",  category: "music", accent: "#b5179e", url: "https://ice1.somafm.com/lush-128-mp3",        note: "Sensuous vocals",       meta: { type: "somafm", id: "lush" } },
  { id: "indiepop",    name: "Indie Pop Rocks!",    short: "IP",  category: "music", accent: "#f72585", url: "https://ice2.somafm.com/indiepop-128-mp3",    note: "Indie pop favorites",   meta: { type: "somafm", id: "indiepop" } },
  { id: "u80s",        name: "Underground 80s",     short: "80",  category: "music", accent: "#7209b7", url: "https://ice1.somafm.com/u80s-128-mp3",        note: "80s new wave & synth",  meta: { type: "somafm", id: "u80s" } },
  { id: "seventies",   name: "70s Soul",            short: "70",  category: "music", accent: "#d4a373", url: "https://ice1.somafm.com/seventies-128-mp3",   note: "Soul & funk classics",  meta: { type: "somafm", id: "seventies" } },
  { id: "beatblender", name: "Beat Blender",        short: "BB",  category: "music", accent: "#3a86ff", url: "https://ice1.somafm.com/beatblender-128-mp3", note: "Deep house grooves",    meta: { type: "somafm", id: "beatblender" } },
  { id: "poptron",     name: "PopTron",             short: "PT",  category: "music", accent: "#ff006e", url: "https://ice1.somafm.com/poptron-128-mp3",     note: "Electropop",            meta: { type: "somafm", id: "poptron" } },
  { id: "secretagent", name: "Secret Agent",        short: "SA",  category: "music", accent: "#ffbe0b", url: "https://ice1.somafm.com/secretagent-128-mp3", note: "Spy jazz & exotica",    meta: { type: "somafm", id: "secretagent" } },
  { id: "illstreet",   name: "Ill Street Lounge",   short: "IS",  category: "music", accent: "#8338ec", url: "https://ice1.somafm.com/illstreet-128-mp3",   note: "Lounge & downtempo",    meta: { type: "somafm", id: "illstreet" } },
  { id: "spacestation",name: "Space Station Soma",  short: "SS",  category: "music", accent: "#4361ee", url: "https://ice1.somafm.com/spacestation-128-mp3",note: "Ambient & space music", meta: { type: "somafm", id: "spacestation" } },
  { id: "dronezone",   name: "Drone Zone",          short: "DZ",  category: "music", accent: "#4ea8de", url: "https://ice1.somafm.com/dronezone-128-mp3",   note: "Atmospheric ambient",   meta: { type: "somafm", id: "dronezone" } },
  { id: "deepspaceone",name: "Deep Space One",      short: "DS",  category: "music", accent: "#5e60ce", url: "https://ice1.somafm.com/deepspaceone-128-mp3",note: "Deep ambient techno",   meta: { type: "somafm", id: "deepspaceone" } },
  { id: "fluid",       name: "Fluid",               short: "FL",  category: "music", accent: "#00b4d8", url: "https://ice1.somafm.com/fluid-128-mp3",       note: "Instrumental hip-hop",  meta: { type: "somafm", id: "fluid" } },
  { id: "dubstep",     name: "Dub Step Beyond",     short: "DB",  category: "music", accent: "#3f37c9", url: "https://ice1.somafm.com/dubstep-128-mp3",     note: "Dubstep & bass",        meta: { type: "somafm", id: "dubstep" } },
  { id: "metal",       name: "Metal Detector",      short: "MD",  category: "music", accent: "#ef233c", url: "https://ice1.somafm.com/metal-128-mp3",       note: "Heavy metal",           meta: { type: "somafm", id: "metal" } },
  { id: "reggae",      name: "Reggae",              short: "RG",  category: "music", accent: "#2b9348", url: "https://ice1.somafm.com/reggae-128-mp3",      note: "Roots & dub",           meta: { type: "somafm", id: "reggae" } },
  { id: "7soul",       name: "Seven Inch Soul",     short: "7S",  category: "music", accent: "#bc6c25", url: "https://ice1.somafm.com/7soul-128-mp3",       note: "Vintage soul 45s",      meta: { type: "somafm", id: "7soul" } },
  { id: "bootliquor",  name: "Boot Liquor",         short: "BL",  category: "music", accent: "#a68a64", url: "https://ice1.somafm.com/bootliquor-128-mp3",  note: "Americana & country",   meta: { type: "somafm", id: "bootliquor" } },
  { id: "folkfwd",     name: "Folk Forward",        short: "FF",  category: "music", accent: "#588157", url: "https://ice1.somafm.com/folkfwd-128-mp3",     note: "Indie folk",            meta: { type: "somafm", id: "folkfwd" } },
  { id: "covers",      name: "Covers",              short: "CV",  category: "music", accent: "#c9184a", url: "https://ice1.somafm.com/covers-128-mp3",      note: "Covers of every kind",  meta: { type: "somafm", id: "covers" } },
  { id: "brfm",        name: "BAGeL Radio",         short: "BR",  category: "music", accent: "#7209b7", url: "https://ice1.somafm.com/brfm-128-mp3",        note: "Alt rock & indie",      meta: { type: "somafm", id: "brfm" } },
  { id: "thetrip",     name: "The Trip",            short: "TR",  category: "music", accent: "#9d4edd", url: "https://ice1.somafm.com/thetrip-128-mp3",     note: "Progressive & psych",   meta: { type: "somafm", id: "thetrip" } },
  { id: "digitalis",   name: "Digitalis",           short: "DG",  category: "music", accent: "#6a4c93", url: "https://ice1.somafm.com/digitalis-128-mp3",   note: "Indie & dream pop",     meta: { type: "somafm", id: "digitalis" } },
  { id: "missioncontrol",name: "Mission Control",   short: "MC",  category: "music", accent: "#1982c4", url: "https://ice1.somafm.com/missioncontrol-128-mp3", note: "NASA audio mix",     meta: { type: "somafm", id: "missioncontrol" } },
  { id: "defcon",      name: "DEF CON Radio",       short: "DC",  category: "music", accent: "#ff595e", url: "https://ice1.somafm.com/defcon-128-mp3",      note: "Hacker music",          meta: { type: "somafm", id: "defcon" } },
  { id: "christmas",   name: "Christmas Lounge",    short: "XL",  category: "music", accent: "#8ac926", url: "https://ice1.somafm.com/christmas-128-mp3",   note: "Holiday lounge",        meta: { type: "somafm", id: "christmas" } },

  { id: "fip",         name: "FIP",                 short: "FIP", category: "music", accent: "#e63946", url: "https://icecast.radiofrance.fr/fip-hifi.aac", note: "Eclectic — Paris",  meta: null },
  { id: "fipjazz",     name: "FIP Jazz",            short: "JZ",  category: "music", accent: "#f1c40f", url: "https://icecast.radiofrance.fr/fipjazz-hifi.aac", note: "Jazz all day",   meta: null },
  { id: "fipgroove",   name: "FIP Groove",          short: "GV",  category: "music", accent: "#9b5de5", url: "https://icecast.radiofrance.fr/fipgroove-hifi.aac", note: "Soul & funk",   meta: null },
  { id: "fiprock",     name: "FIP Rock",            short: "FR",  category: "music", accent: "#d62828", url: "https://icecast.radiofrance.fr/fiprock-hifi.aac", note: "Rock",           meta: null },
  { id: "fipelectro",  name: "FIP Electro",         short: "FE",  category: "music", accent: "#00f5d4", url: "https://icecast.radiofrance.fr/fipelectro-hifi.aac", note: "Electronic",  meta: null },
  { id: "mouv",        name: "Mouv'",               short: "MV",  category: "music", accent: "#f15bb5", url: "https://icecast.radiofrance.fr/mouv-hifi.aac", note: "Hip-hop & rap", meta: null },

  { id: "kexp",        name: "KEXP 90.3",           short: "KX",  category: "music", accent: "#ff9f1c", url: "https://kexp.streamguys1.com/kexp160.aac", note: "Seattle indie radio", meta: { type: "kexp" } },
  { id: "kcrw",        name: "KCRW 89.9",           short: "KC",  category: "music", accent: "#06d6a0", url: "https://streams.kcrw.com/e24_mp3", note: "Santa Monica — eclectic", meta: null },
  { id: "wfmu",        name: "WFMU Freeform",       short: "WF",  category: "music", accent: "#ef476f", url: "https://stream0.wfmu.org/freeform-128k", note: "Freeform radio", meta: null },

  // ── WATCH (video channels, same engine) ──────────────────────────────
  { id: "cbsnews",    name: "CBS News 24/7",      short: "CB",  category: "tv", accent: "#b11226", url: "https://cbsn-us.cbsnstream.cbsnews.com/out/v1/55a8648e8f134e82a470f83d562deeca/master.m3u8", note: "Live news (HLS)", video: true, meta: null },
  { id: "nasa",       name: "NASA TV",            short: "NA",  category: "tv", accent: "#0b3d91", url: "https://ntv2.akamaized.net/hls/live/2013923/NASA-NTV2-HLS/master.m3u8", note: "Live from space (HLS)", video: true, meta: null },
  { id: "sintel",     name: "Sintel (short)",      short: "SN",  category: "tv", accent: "#c77dff", url: "https://media.w3.org/2010/05/sintel/trailer.mp4", note: "Open film trailer", video: true, meta: null },
  { id: "bunny",      name: "Big Buck Bunny",     short: "BB",  category: "tv", accent: "#ffbe0b", url: "https://media.w3.org/2010/05/bunny/trailer.mp4", note: "Open film trailer", video: true, meta: null }
];
