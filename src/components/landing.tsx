"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BRANDS, POOLS, brandsInPool, type PoolKey } from "@/config/catalog";
import { ADDONS, BUNDLES, GIFT_AMOUNTS, GIFT_FEES, type AddonKey } from "@/config/pricing";
import { isLastMinuteSeason } from "@/domain/schedule";
import { formatDollars } from "@/domain/money";
import { ScratchSurface, coverPoints } from "@/components/scratch-surface";

type Phase = "foil" | "sock" | "reveal";

const SEND_HREF = "/send/amount";

const ADDON_PITCH: Record<AddonKey, { name: string; pitch: string }> = {
  fake_out: {
    name: "Fake-out scratch",
    pitch: "They scratch first and think they got “One (1) Used Sock,” then the real card drops.",
  },
  song: {
    name: "Song about them",
    pitch: "A custom track featuring their name and inside jokes.",
  },
  announcer: {
    name: "Hype announcer",
    pitch: "An over-the-top intro that calls their name before the reveal.",
  },
  trailer: {
    name: "Movie trailer",
    pitch: "A dramatic blockbuster trailer starring them.",
  },
  pet: {
    name: "Pet delivers it",
    pitch: "Upload a pet photo and the pet hands over the surprise.",
  },
};

function readUtm(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "referral"]) {
    const value = params.get(key);
    if (value) utm[key] = value;
  }
  if (Object.keys(utm).length > 0) sessionStorage.setItem("sg_utm", JSON.stringify(utm));
  return utm;
}

function SockArt() {
  return (
    <svg className="sock" viewBox="0 0 120 150" aria-hidden="true">
      <path
        d="M46 8h36c7 0 12 5 12 12v62c0 6 4 10 10 14 12 6 18 16 14 28-5 14-20 20-36 16-14-3-22-8-32-18-8-8-12-12-22-12-8 0-14-6-14-14V20c0-7 5-12 12-12z"
        fill="#fffdf8"
        stroke="#16121c"
        strokeWidth="5"
      />
      <path d="M50 14h28v12H50z" fill="#ff5a36" />
      <path d="M50 32h28v8H50z" fill="#ff5a36" />
    </svg>
  );
}

function Confetti() {
  const bits = [
    ["-70px", "-80px", "#ff5a36"],
    ["64px", "-70px", "#ffc27a"],
    ["-90px", "10px", "#f6f0e6"],
    ["84px", "16px", "#d5e4ff"],
    ["-20px", "-100px", "#f6c6ea"],
    ["30px", "70px", "#ff5a36"],
    ["-50px", "64px", "#ffe7a8"],
    ["100px", "-20px", "#b7f0df"],
  ];
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map(([x, y, color]) => (
        <i key={`${x}${y}`} style={{ ["--x" as string]: x, ["--y" as string]: y, background: color }} />
      ))}
    </div>
  );
}

function SampleCard({
  phase,
  hintOpacity,
  onReveal,
  onProgress,
}: {
  phase: Phase;
  hintOpacity: number;
  onReveal: () => void;
  onProgress: (ratio: number) => void;
}) {
  if (phase === "sock") {
    return (
      <div className="sock-face enter" style={{ position: "relative" }} data-testid="try-scratch">
        <Confetti />
        <div className="sock-stage">
          <SockArt />
          <span className="stamp">JK!</span>
        </div>
        <p className="sock-label">ONE (1) USED SOCK</p>
        <div className="foil-card slim">
          <div className="foil-under" />
          <ScratchSurface onReveal={onReveal} testId="sock-scratch" />
          <div className="foil-hint" style={{ minHeight: 0, justifyContent: "center" }}>
            <p className="card-meta">The real one is under here</p>
          </div>
        </div>
      </div>
    );
  }
  if (phase === "reveal") {
    return (
      <div className="enter" style={{ position: "relative" }} data-testid="try-scratch">
        <Confetti />
        <p className="kicker">Sample reveal</p>
        <p className="mega">$50</p>
        <div className="brand-plaque holo">
          <span className="card-meta">You got</span>
          <strong>Lunch is on me</strong>
        </div>
        <p className="fine" style={{ textAlign: "left", marginTop: 10 }}>
          A sample. Real gifts use a brand from the pool you approve.
        </p>
      </div>
    );
  }
  return (
    <div className="foil-card" data-testid="try-scratch">
      <div className="foil-under sock-copy">
        <SockArt />
        <strong>ONE (1) USED SOCK</strong>
      </div>
      <ScratchSurface onReveal={onReveal} onProgress={onProgress} testId="try-scratch-canvas" />
      <div className="foil-hint" style={{ opacity: hintOpacity }}>
        <p className="card-meta">Try the foil</p>
        <div>
          <strong>Try it.</strong>
          <p>Drag your finger across the foil</p>
          <div className="thumb-cue" />
        </div>
        <p className="card-meta">Sample · No. 0001</p>
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    {
      title: "Pick the amount and pool",
      body: "Choose $25, $50, or $100. Pick a brand pool, then cross off any brands they would not use. At least 3 stay in the pool.",
    },
    {
      title: "Add a twist, if you want",
      body: "Optional: a fake-out scratch, a song about them, a hype announcer, a movie trailer, or a pet that delivers it. Skip this and they still get the full scratch.",
    },
    {
      title: "Text the link. They scratch and claim",
      body: "You get a private link right after checkout. No app. They scratch on their phone and claim a real gift-card code.",
    },
  ];
  return (
    <section className="landing-block" id="how">
      <p className="kicker">How it works</p>
      <h2>Three steps. Then they scratch.</h2>
      <div className="step-list">
        {steps.map((step, index) => (
          <article className="step-card" key={step.title}>
            <span className="step-num">{index + 1}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Upgrades() {
  return (
    <section className="landing-block" id="upgrades">
      <p className="kicker">Make it unforgettable</p>
      <h2>The upgrades</h2>
      <p className="lede">All optional. Nothing is added until you tap it in checkout. Removing one never raises the price.</p>
      <div className="addon-list" style={{ marginTop: 14 }}>
        {(Object.keys(ADDONS) as AddonKey[]).map((key) => (
          <article className="addon-card" key={key}>
            <div>
              <h3>{ADDON_PITCH[key].name}</h3>
              <p>{ADDON_PITCH[key].pitch}</p>
            </div>
            <strong>{formatDollars(ADDONS[key])}</strong>
          </article>
        ))}
      </div>
      <div className="bundle-list" style={{ marginTop: 14 }}>
        <article className="info-card">
          <p className="kicker">Classic</p>
          <strong>{formatDollars(BUNDLES.classic.price)}</strong>
          <p>No add-ons. Just the scratch and the card.</p>
        </article>
        <article className="info-card">
          <p className="ribbon">Recommended</p>
          <h3>Party</h3>
          <strong>{formatDollars(BUNDLES.party.price)}</strong>
          <p>Fake-out, song, and announcer.</p>
        </article>
        <article className="info-card">
          <p className="kicker">Legend</p>
          <strong>{formatDollars(BUNDLES.legend.price)}</strong>
          <p>All five. Without a pet photo, Legend is {formatDollars(BUNDLES.legend.priceNoPet)}.</p>
        </article>
      </div>
      <p className="fine" style={{ textAlign: "left", marginTop: 10 }}>
        Nothing is pre-selected. You choose in the send flow.
      </p>
    </section>
  );
}

function Pricing() {
  return (
    <section className="landing-block" id="pricing">
      <p className="kicker">What you pay</p>
      <h2>The amount is the gift.</h2>
      <p className="lede">The experience fee covers the scratch, the private link, and the claim. No other fees.</p>
      <div className="price-list" style={{ marginTop: 14 }}>
        {GIFT_AMOUNTS.map((cents) => {
          const fee = GIFT_FEES[cents];
          return (
            <article className="price-card" key={cents}>
              <p className="kicker">{cents === 5000 ? "Most sent" : "Card"}</p>
              <strong>{formatDollars(cents + fee)}</strong>
              <p>
                {formatDollars(cents)} card
                <br />+ {formatDollars(fee)} experience
              </p>
            </article>
          );
        })}
      </div>
      <p className="trust">Every card is worth the exact amount you pick. Zero chance element. No duds.</p>
    </section>
  );
}

function BrandPools() {
  const named = POOLS.filter((pool) => pool.key !== "surprise");
  return (
    <section className="landing-block" id="pools">
      <p className="kicker">{BRANDS.length} brands · text names, no logos</p>
      <h2>You approve the pool.</h2>
      <p className="lede">
        Pick a pool, then cross off brands they would not use. At least 3 stay, so the draw still has a surprise. Or choose Surprise me for any of {BRANDS.length}.
      </p>
      <div className="pool-list" style={{ marginTop: 14 }}>
        {named.map((pool) => {
          const brands = brandsInPool(pool.key as PoolKey);
          return (
            <article className="pool-card" key={pool.key}>
              <h3>{pool.name}</h3>
              <p>{brands.length} brands. Leave at least 3.</p>
              <div className="brand-chips">
                {brands.map((brand) => (
                  <span key={brand.slug}>{brand.displayName}</span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Faq() {
  const items = [
    {
      q: "Is this gambling, or a mystery value?",
      a: "No. You pick $25, $50, or $100, and the card is worth that exact amount. The only surprise is which brand from the pool you approved.",
    },
    {
      q: "What if they would not use a brand in the pool?",
      a: "Cross it off before you pay. At least 3 brands stay in the pool so there is still something to reveal.",
    },
    {
      q: "How does it get to them?",
      a: "You get a private link right after checkout. Text it, or use the share sheet. The link locks to their phone the first time they open it.",
    },
    {
      q: "Do they need an app or an account?",
      a: "No. It opens in their mobile browser. They scratch, tap Claim, and see a real gift-card code.",
    },
  ];
  return (
    <section className="landing-block" id="faq">
      <p className="kicker">Questions</p>
      <h2>Before you send one.</h2>
      <div className="faq-list">
        {items.map((item) => (
          <details className="faq" key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Landing() {
  const [phase, setPhase] = useState<Phase>("foil");
  const [cleared, setCleared] = useState(0);
  const [pastHero, setPastHero] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const late = useSyncExternalStore(
    () => () => undefined,
    () => isLastMinuteSeason(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles"),
    () => false,
  );

  useEffect(() => {
    const utm = readUtm();
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "landing_view", utm, props: { variant: late ? "last_minute" : "default" } }),
    });
  }, [late]);

  useEffect(() => {
    moved.current = false;
  }, [phase]);

  useEffect(() => {
    const node = heroRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const ratio = entry?.intersectionRatio ?? 1;
        setPastHero(ratio < 0.2);
      },
      { threshold: [0, 0.2, 0.5, 1] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function reveal() {
    if (moved.current) return;
    moved.current = true;
    setCleared(0);
    setPhase((current) => (current === "foil" ? "sock" : "reveal"));
  }

  const hintOpacity = Math.max(0, 1 - cleared / 0.18);

  return (
    <main className="app dark landing">
      <div className={pastHero ? "screen landing-screen has-sticky" : "screen landing-screen"}>
        <header className="topbar">
          <p className="wordmark">scratch·gift</p>
          <p className="kicker">{late ? "Too late to ship? Send a scratch." : "No app · text a link"}</p>
        </header>
        <section className="hero-grid" ref={heroRef}>
          <div className="hero-copy">
            <h1>
              Send a scratch-off <em>gift card.</em>
            </h1>
            <p className="lede">
              Text them a private link. They scratch the foil on their phone and claim a real code. You pick $25, $50, or $100. That amount is guaranteed. The brand is the surprise.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-block" href={SEND_HREF} data-testid="send-one">
                Send one · from $40
              </Link>
              <a className="btn-text" href="#how">
                How it works ↓
              </a>
            </div>
          </div>
          <div className="hero-card">
            <SampleCard phase={phase} hintOpacity={hintOpacity} onReveal={reveal} onProgress={setCleared} />
            {phase === "sock" ? <p className="fine" style={{ marginTop: 8 }}>That was the optional fake-out ($6). Scratch again for the sample reveal.</p> : null}
            {phase !== "reveal" ? (
              <button className="btn-text" type="button" onClick={() => reveal()}>
                Or tap to reveal
              </button>
            ) : null}
            {phase === "sock" ? (
              <button className="btn btn-block" type="button" onClick={() => reveal()}>
                Scratch again
              </button>
            ) : null}
            <button
              className="skip"
              type="button"
              onClick={() => {
                void coverPoints();
                setPhase("reveal");
              }}
            >
              Skip the demo
            </button>
          </div>
        </section>
        <HowItWorks />
        <Upgrades />
        <Pricing />
        <BrandPools />
        <Faq />
        <section className="landing-block" id="send">
          <p className="kicker">Ready</p>
          <h2>Send one they have to scratch.</h2>
          <p className="lede">You will have a private link as soon as checkout finishes. Text it. They do the rest.</p>
          <Link className="btn btn-block" href={SEND_HREF} style={{ marginTop: 16 }}>
            Send a Scratch Gift
          </Link>
        </section>
      </div>
      {pastHero ? (
        <div className="ad-sticky">
          <div className="ad-sticky-inner">
            <Link className="btn btn-block" href={SEND_HREF}>
              Send one · from $40
            </Link>
          </div>
        </div>
      ) : null}
    </main>
  );
}
