"use client";

import { useState } from "react";
import Link from "next/link";
import { ScratchSurface } from "@/components/scratch-surface";

export function ReplayCard() {
  const [revealed, setRevealed] = useState(false);
  return (
    <main className="dark grain">
      <div className="screen">
        <p className="wordmark">scratch·gift</p>
        <p className="kicker">Replay · no camera</p>
        <h1>Someone got scratched.</h1>
        <p>Your turn. Scratch it and see what they saw. No names, no amount, no code.</p>
        <div className="foil">
          {revealed ? (
            <div className="prize">
              <strong>A scratch.</strong>
              <p>The real one stayed private.</p>
            </div>
          ) : (
            <ScratchSurface onReveal={() => setRevealed(true)} testId="replay-canvas" />
          )}
        </div>
        {revealed ? null : (
          <button className="btn-ghost" type="button" onClick={() => setRevealed(true)}>
            Or tap to reveal
          </button>
        )}
        <p>Shared with permission. The real gift link is never public.</p>
        <Link className="btn" href="/send/amount">
          Who would fall for this? Send one
        </Link>
      </div>
    </main>
  );
}
