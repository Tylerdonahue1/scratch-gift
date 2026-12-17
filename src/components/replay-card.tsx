"use client";

import { useState } from "react";
import Link from "next/link";
import { ScratchSurface } from "@/components/scratch-surface";

export function ReplayCard() {
  const [revealed, setRevealed] = useState(false);
  return (
    <main className="app dark">
      <div className="screen">
        <div className="grow">
          <p className="wordmark">scratch·gift</p>
          <p className="kicker">Replay · no camera</p>
          <h1>Someone got scratched.</h1>
          <p className="lede">Your turn. Scratch it and see the motion they felt. No names, no amount, no code.</p>
          <div className="foil-card" style={{ marginTop: 16 }}>
            {revealed ? (
              <div className="foil-under" style={{ color: "#16121c", background: "#f6f0e6", justifyContent: "center" }}>
                <strong style={{ fontFamily: "var(--font-fraunces), Georgia, serif", fontSize: 42 }}>A scratch.</strong>
                <p>The real one stayed private.</p>
              </div>
            ) : (
              <>
                <div className="warm-under">
                  <p className="whisper">A scratch.</p>
                  <p className="card-meta">The real gift stayed private</p>
                </div>
                <ScratchSurface onReveal={() => setRevealed(true)} testId="replay-canvas" />
              </>
            )}
          </div>
          {revealed ? null : (
            <button className="btn-text" type="button" onClick={() => setRevealed(true)}>
              Or tap to reveal
            </button>
          )}
          <p className="fine" style={{ textAlign: "left" }}>
            Shared with permission. The real gift link is never public.
          </p>
        </div>
        <div className="dock">
          <Link className="btn btn-block" href="/send/amount">
            Who would fall for this? Send one
          </Link>
        </div>
      </div>
    </main>
  );
}
