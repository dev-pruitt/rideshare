// notes.js — what Lumo changed while working on this app.
// Keep the newest entry first. Rendered in Settings -> "What I changed".
window.BUILD_NOTES = [
  {
    date: "2026-12-27",
    title: "Screens sit below the iPad status bar",
    body: "Every screen now starts a fixed 46px down instead of asking the browser for a safe-area inset (iPadOS reports that as zero in a Home Screen app, which is why the old attempts did nothing). The clock can no longer sit on top of the app."
  },
  {
    date: "2026-12-27",
    title: "iPad Home Screen layout",
    body: "The app now keeps clear of the iPad status bar: on a Home Screen app the browser reports no safe-area inset, so the header was sitting behind the clock. The top of every screen is pushed down 44px. The idle screensaver also has a now-playing card (station tile, name, Change) in the old empty top-left corner."
  },
  {
    date: "2026-12-27",
    title: "Every About field is editable",
    body: "The badge line, the four stat tiles and the award chips are now in Settings → About me alongside name and photo. Edit any of them and the About screen updates instantly. Clearing a field puts the original text back."
  },
  {
    date: "2026-12-27",
    title: "Light-mode contrast fixes",
    body: "Album tiles and station badges now pick black or white lettering from their background colour, so pale accents stay readable. Station initials no longer wash out in light mode."
  },
  {
    date: "2026-12-27",
    title: "Light + dark theme",
    body: "The whole screen now follows the device's light or dark mode, with an Appearance toggle in Settings (Auto / Dark / Light). Every colour was moved to a token so both themes stay readable."
  },
  {
    date: "2026-12-27",
    title: "Map works again",
    body: "The old map tiles stopped loading (the provider started requiring an API key). Switched to Esri's dark/light basemaps. 'Places nearby' was also empty because two of the lookup servers were dead; the working ones are in use now."
  },
  {
    date: "2026-12-27",
    title: "Uber logo corrected",
    body: "The wordmark was an approximation. It is now the real Uber mark, drawn inline so it follows the theme colour."
  },
  {
    date: "2026-12-27",
    title: "3-tap reset → lofi",
    body: "Tap the logo three times to reset the screen for the next rider: trip timer zeroed, map cleared, music back to lofi. Your About me profile is kept."
  },
  {
    date: "2026-12-27",
    title: "Auto-reset when parked",
    body: "Optional (Settings → Screen). Clears the ride timer after 5, 10 or 20 minutes without movement. Off by default — a tablet sitting still looks the same as a parked car."
  },
  {
    date: "2026-12-27",
    title: "Pluto TV + bigger libraries",
    body: "Watch now includes Pluto's US channels (477), Radio Browser pages past the first 50, and 38 YouTube picks with genre tags."
  }
];
