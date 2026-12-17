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

export function Landing() {
  const [phase, setPhase] = useState<Phase>("foil");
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
    setPhase((current) => (current === "foil" ? "sock" : "reveal"));
  }

  return (
    <main className="dark grain">
      <div className="screen">
        <p className="wordmark">scratch·gift</p>
        <p className="kicker">{late ? "Too late to ship? Send a scratch." : "Valentine's · Feb 14"}</p>
        <h1>Scratch this one.</h1>
        <p className="lede">Every card is worth exactly $50. The brand is the surprise.</p>
        <div className="foil" style={{ marginTop: 22 }} data-testid="try-scratch">
          {phase === "foil" ? <div className="prize"><p>For you · from Tyler</p><strong>Try it.</strong><p>Drag your finger across the foil</p></div> : null}
          {phase === "sock" ? (
            <div className="prize">
              <p className="kicker">ONE (1) USED SOCK</p>
              <span className="stamp">JK!</span>
              <p>Kidding. That is the optional fake-out ($6). Scratch again for the real thing.</p>
            </div>
          ) : null}
          {phase === "reveal" ? (
            <div className="prize">
              <p className="kicker">Sample reveal</p>
              <strong>Lunch is on me</strong>
              <p>Every card is worth exactly $50. The brand is the surprise.</p>
            </div>
          ) : null}
          {phase !== "reveal" ? <ScratchSurface key={phase} onReveal={reveal} testId="try-scratch-canvas" /> : null}
        </div>
        {phase !== "reveal" ? (
          <button className="btn-ghost" type="button" onClick={() => reveal()} style={{ marginTop: 12 }}>
            Or tap to reveal
          </button>
        ) : null}
        <div className="dock">
          <div className="total">
            <span>$50 card + $20 scratch & experience · $25 cards: $40</span>
            <strong>Send one · $70</strong>
          </div>
          <Link className="btn" href="/send/amount" data-testid="send-one" style={{ textDecoration: "none" }}>
            Send
          </Link>
        </div>
        <p className="kicker" style={{ marginTop: 28 }}>
          {BRANDS.length} brands · text tiles · no logos
        </p>
        <button
          className="btn-ghost"
          type="button"
          onClick={() => {
            void coverPoints();
            setPhase("reveal");
          }}
        >
          Skip the demo
        </button>
      </div>
    </main>
  );
}
