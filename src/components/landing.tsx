"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BRANDS } from "@/config/catalog";
import { isLastMinuteSeason } from "@/domain/schedule";
import { ScratchSurface, coverPoints } from "@/components/scratch-surface";

type Phase = "foil" | "sock" | "reveal";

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

export function Landing() {
  const [phase, setPhase] = useState<Phase>("foil");
  const [cleared, setCleared] = useState(0);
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

  function reveal() {
    if (moved.current) return;
    moved.current = true;
    setCleared(0);
    setPhase((current) => (current === "foil" ? "sock" : "reveal"));
  }

  const hintOpacity = Math.max(0, 1 - cleared / 0.18);
  const send = (
    <Link className="btn btn-block" href="/send/amount" data-testid="send-one">
      Send one · $70
    </Link>
  );

  return (
    <main className="app dark">
      <div className="screen">
        <div className="grow">
          <header className="topbar">
            <p className="wordmark">scratch·gift</p>
            <p className="kicker">{late ? "Too late to ship? Send a scratch." : "Valentine's · Feb 14"}</p>
          </header>
          {phase === "sock" ? (
            <div className="enter">
              <h1>Kidding.</h1>
              <p className="lede">That&apos;s the optional fake-out ($6). Scratch again for the real thing.</p>
            </div>
          ) : phase === "reveal" ? (
            <div className="enter">
              <h1>There it is.</h1>
              <p className="lede">Every card is worth exactly $50. The brand is the surprise.</p>
            </div>
          ) : (
            <div>
              <h1>
                Scratch
                <br />
                <em>this one.</em>
              </h1>
              <p className="lede">Every card is worth exactly $50. The brand is the surprise.</p>
            </div>
          )}

          {phase === "foil" ? (
            <div className="foil-card" style={{ marginTop: 18 }} data-testid="try-scratch">
              <div className="foil-under sock-copy">
                <SockArt />
                <strong>ONE (1) USED SOCK</strong>
              </div>
              <ScratchSurface onReveal={reveal} onProgress={setCleared} testId="try-scratch-canvas" />
              <div className="foil-hint" style={{ opacity: hintOpacity }}>
                <p className="card-meta">For you · from Tyler</p>
                <div>
                  <strong>Try it.</strong>
                  <p>Drag your finger across the foil</p>
                  <div className="thumb-cue" />
                </div>
                <p className="card-meta">Sample · No. 0001</p>
              </div>
            </div>
          ) : null}

          {phase === "sock" ? (
            <div className="sock-face enter" style={{ marginTop: 18, position: "relative" }} data-testid="try-scratch">
              <Confetti />
              <div className="sock-stage">
                <SockArt />
                <span className="stamp">JK!</span>
              </div>
              <p className="sock-label">ONE (1) USED SOCK</p>
              <div className="foil-card slim">
                <div className="foil-under" />
                <ScratchSurface onReveal={reveal} testId="sock-scratch" />
                <div className="foil-hint" style={{ minHeight: 0, justifyContent: "center" }}>
                  <p className="card-meta">The real one is under here</p>
                </div>
              </div>
            </div>
          ) : null}

          {phase === "reveal" ? (
            <div className="enter" style={{ marginTop: 18, position: "relative" }} data-testid="try-scratch">
              <Confetti />
              <p className="kicker">Sample reveal</p>
              <p className="mega">$50</p>
              <div className="brand-plaque holo">
                <span className="card-meta">You got</span>
                <strong>Lunch is on me</strong>
              </div>
            </div>
          ) : null}

          {phase !== "reveal" ? (
            <button className="btn-text" type="button" onClick={() => reveal()}>
              Or tap to reveal
            </button>
          ) : null}

          <ol className="steps">
            <li>
              <b>01</b>
              Pick $25, $50, or $100
            </li>
            <li>
              <b>02</b>
              They scratch the foil
            </li>
            <li>
              <b>03</b>
              A real code, exact amount
            </li>
          </ol>
          <p className="fine" style={{ marginTop: 12 }}>
            {BRANDS.length} brands · text tiles · no logos
          </p>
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
        <div className="dock">
          {phase === "sock" ? (
            <button className="btn btn-block" type="button" onClick={() => reveal()}>
              Scratch again
            </button>
          ) : (
            send
          )}
          {phase === "sock" ? (
            <Link className="btn-text" href="/send/amount" data-testid="send-one">
              Ready already? Send one · $70
            </Link>
          ) : (
            <p className="fine">$50 card + $20 scratch & experience · $25 cards: $40</p>
          )}
        </div>
      </div>
    </main>
  );
}
