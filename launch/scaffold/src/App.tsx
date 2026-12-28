/*
 * Back Seat — landing page. Dark in-car look, the app's own tokens.
 * Glass on the controls (Liquid Glass UI, installed verbatim); panels are
 * plain markup. Per the layout rules: one height per row, glass buttons
 * ≥ 8px apart, icons only via aria-labelled buttons, words for choices.
 */
import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  MusicNote01Icon,
  Television,
  RouteIcon,
  Location01Icon,
  Sun03Icon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons'
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'

const FEATURES = [
  {
    icon: MusicNote01Icon,
    title: 'Music without the aux cable',
    body: (
      <>
        <strong className="text-[var(--accent)]">54 hand-picked stations</strong> across pop,
        hip-hop, country, jazz and more — plus thousands more on tap from open radio directories.
        The stream plays through your car's Bluetooth, like the car stereo itself.
      </>
    ),
  },
  {
    icon: Television,
    title: 'Watch: live TV & video',
    body: (
      <>
        <strong className="text-[var(--accent)]">17 curated channels</strong>,{' '}
        <strong className="text-[var(--accent)]">100+ Pluto TV live channels</strong> streamed
        straight through, and a YouTube tag — each category auto-advances, lean-back style.
      </>
    ),
  },
  {
    icon: RouteIcon,
    title: 'Trip tracker',
    body: 'Miles, minutes and live speed on the home screen — riders watch the ride unfold without asking "how much longer?"',
  },
  {
    icon: Location01Icon,
    title: 'Nearby places, handed to their phone',
    body: (
      <>
        A live map with real opening hours for food, coffee and stops nearby. One tap makes a QR
        code; the rider scans it and navigates on <em>their</em> phone. Yours stays on the mount.
      </>
    ),
  },
  {
    icon: Sun03Icon,
    title: 'Weather & local headlines',
    body: 'Current conditions on arrival screens, and local news filtered to your area.',
  },
  {
    icon: InformationCircleIcon,
    title: 'Your story, your screen',
    body: 'An About page riders actually see — write your own greeting, tips and house rules. Driver-only settings hide behind a long-press so passengers can\'t touch them.',
  },
]

const STEPS = [
  ['Mount an iPad', 'Any recent iPad on the seatback. The app installs to the Home Screen like a native app — full-screen, no browser chrome.'],
  ['Pair the audio', 'The iPad pairs to your car over Bluetooth like a phone would. Whatever the rider picks plays through your stereo.'],
  ['Set your preferences', 'Long-press the wordmark to open driver-only settings: platform badge (Uber / Lyft or neutral), idle behavior, network options.'],
  ['Drive', 'Riders tap a channel; the app returns to its home screen on idle. A 10-tap reset wipes the session between rides.'],
]

const NOS = [
  ['🚫', 'No ads', 'Nothing sells to your passengers'],
  ['🔓', 'No accounts', 'Riders just tap and play'],
  ['📦', 'No hardware kits', 'An iPad you already own'],
  ['📉', 'No ride quotas', 'No 100-rides-a-month obligation'],
  ['🆓', 'No fee', 'Free, open source (MIT)'],
  ['🛡️', 'No tracking', 'Nothing to sign in, nothing to leak'],
]

const FAQ = [
  ['What does this cost?', 'Nothing. Back Seat is free and open source. No subscriptions, no revenue share, nothing billed to you or your passengers.'],
  ['Do I need special hardware?', 'No. One iPad, a seatback mount, and Bluetooth in your head unit — gear most drivers already carry. No proprietary tablet, no wired harness, no activation appointment.'],
  ['Is it allowed in Uber / Lyft?', 'The app shows a neutral look by default; a driver setting can badge it Uber-green or Lyft-pink. Entertainment screens for passengers are common courtesy, not a platform monopoly — nothing here requires a partnership or violates the passenger-experience rules. Check your local guidelines as usual.'],
  ['How much data does it use?', 'Streaming radio runs roughly 50–100 MB per hour over cellular; video varies with quality. If you run a hotspot in the car, budget accordingly.'],
  ['What if a channel dies mid-shift?', 'Channels live in one data file the maintainer keeps verified; if a stream ever goes stale, the rider just taps another channel and you can report it. Nothing in the app hard-fails — places and weather degrade gracefully and music always plays.'],
  ['Can passengers mess with my settings?', 'No. Driver settings sit behind a long-press on the wordmark — invisible to a tapping rider. A 10-tap reset clears the whole session between rides in under three seconds.'],
]

function Nav() {
  return (
    <nav className="sticky top-0 z-10 border-b border-[var(--line)] bg-black/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <a href="/" className="text-[19px] font-extrabold tracking-tight text-[var(--accent)]">
          Back&nbsp;Seat
        </a>
        {/* 40px row: every control md, 8px+ apart. Middle links collapse below md
            (L-04 fix: four glass buttons overflow a 390px viewport). */}
        <div className="hidden items-center gap-2.5 md:flex">
          <GlassButton asChild>
            <a href="#features">Features</a>
          </GlassButton>
          <GlassButton asChild>
            <a href="#how">How it works</a>
          </GlassButton>
          <GlassButton asChild>
            <a href="/guide">Driver's guide</a>
          </GlassButton>
        </div>
        <div className="md:hidden">
          <GlassButton material="tinted" className="bg-[var(--accent)] text-black" asChild>
            <a href="/">Open the app</a>
          </GlassButton>
        </div>
        <div className="hidden md:block">
          <GlassButton material="tinted" className="bg-[var(--accent)] text-black" asChild>
            <a href="/">Open the app</a>
          </GlassButton>
        </div>
      </div>
    </nav>
  )
}

function Hero() {
  return (
    <header className="border-b border-[var(--line)] px-6 py-24 md:py-36">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-bold tracking-[0.32em] text-[var(--accent)] uppercase">
          For rideshare drivers
        </p>
        <h1 className="mt-4 max-w-3xl text-[clamp(2.5rem,6.5vw,5.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em]">
          Your back seat,
          <br />
          running <span className="text-[var(--accent)]">itself</span>.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-[var(--dim)] md:text-xl">
          Back Seat is a passenger screen for one iPad in your car. Riders pick their own music or
          TV — you never have to DJ, negotiate the aux, or sell ad slots to fill the silence.
        </p>
        <div className="mt-9 flex flex-wrap gap-3.5">
          {/* one 48px row: both actions lg, the main action tinted-accent */}
          <GlassButton size="lg" material="tinted" className="bg-[var(--accent)] text-black" asChild>
            <a href="/">Open the app</a>
          </GlassButton>
          <GlassButton size="lg" asChild>
            <a href="/guide">Set it up in your car</a>
          </GlassButton>
        </div>
        <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 text-[13px] text-[var(--dim)]">
          <span className="size-1.5 rounded-full bg-[var(--accent)]" />
          Free · no ads · no accounts · runs in Safari on an iPad you already own
        </div>
      </div>
    </header>
  )
}

function Features() {
  return (
    <section id="features" className="border-b border-[var(--line)] px-6 py-20 md:py-28">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          Built for the 20 minutes that matter
        </h2>
        <p className="mt-2 max-w-lg text-[var(--dim)]">
          Everything a rider touches, and everything a driver controls, in one screen.
        </p>
        <div className="mt-10 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <GlassCard key={f.title} className="p-6">
              <HugeiconsIcon icon={f.icon} className="size-6 text-[var(--accent)]" />
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">{f.body}</p>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  )
}

function How() {
  return (
    <section id="how" className="border-b border-[var(--line)] px-6 py-20 md:py-28">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          One iPad. Four steps. Done.
        </h2>
        <p className="mt-2 max-w-lg text-[var(--dim)]">
          No hardware kits to buy, no dash harnesses, no per-ride contracts.
        </p>
        <div className="mt-10 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, body], i) => (
            <GlassCard key={title} className="p-6">
              <span className="text-sm font-extrabold tracking-[0.1em] text-[var(--accent)]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--dim)]">{body}</p>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  )
}

function NoStrings() {
  return (
    <section className="border-b border-[var(--line)] px-6 py-20 md:py-28">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          Experience first. No strings.
        </h2>
        <p className="mt-2 max-w-xl text-[var(--dim)]">
          Every incumbent in this space is an ad network that happens to own a screen. Back Seat
          inverts it: the passenger's ride is the product, not the inventory.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NOS.map(([emoji, title, sub]) => (
            <GlassCard key={title} className="flex items-start gap-3 p-5">
              <span aria-hidden className="text-xl leading-none">
                {emoji}
              </span>
              <div>
                <p className="font-bold">{title}</p>
                <p className="text-[13px] text-[var(--dim)]">{sub}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  )
}

function Faq({ active, onActive }: { active: string; onActive: (v: string) => void }) {
  return (
    <section id="faq" className="border-b border-[var(--line)] px-6 py-20 md:py-28">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          Driver questions, straight answers
        </h2>
        {/* one choice among the questions: the traveling lens is GlassTabs' verb */}
        <GlassTabs
          aria-label="FAQ topics"
          className="mt-8 flex-wrap"
          value={active}
          onValueChange={onActive}
          options={FAQ.map(([q], i) => ({ value: String(i), label: q }))}
        />
        <GlassCard className="mt-6 p-7" surface="hybrid">
          <h3 className="text-lg font-semibold">{FAQ[Number(active)][0]}</h3>
          <p className="mt-3 leading-relaxed text-[var(--dim)]">{FAQ[Number(active)][1]}</p>
        </GlassCard>
      </div>
    </section>
  )
}

function Final() {
  return (
    <section className="px-6 py-24 text-center md:py-32">
      <div className="mx-auto max-w-2xl">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          Give your passengers a better 20 minutes.
        </h2>
        <p className="mt-3 text-[var(--dim)]">
          Open the app on your iPad, install it to the Home Screen, and take your first equipped
          ride.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3.5">
          <GlassButton size="lg" material="tinted" className="bg-[var(--accent)] text-black" asChild>
            <a href="/">Open the app</a>
          </GlassButton>
          <GlassButton size="lg" asChild>
            <a href="/guide">Read the driver's guide</a>
          </GlassButton>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const [faq, setFaq] = useState('0')
  return (
    <div className="min-h-dvh bg-black text-white">
      <Nav />
      <Hero />
      <Features />
      <How />
      <NoStrings />
      <Faq active={faq} onActive={setFaq} />
      <Final />
      <footer className="border-t border-[var(--line)] px-6 py-10 text-[13.5px] text-[var(--dim)]">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-5">
          <div>Back Seat — a passenger screen for rideshare. Open source, MIT.</div>
          <div>
            <a className="hover:text-white" href="/guide">
              Driver's guide
            </a>{' '}
            ·{' '}
            <a className="hover:text-white" href="mailto:support@t64.org">
              support@t64.org
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
