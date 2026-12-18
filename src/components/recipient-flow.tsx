"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { formatDollars } from "@/domain/money";
import { ScratchSurface, coverPoints } from "@/components/scratch-surface";

interface Sealed {
  kind: "sealed" | "too_early" | "cancelled";
  giverName: string;
  recipientFirstName: string;
  occasion: string;
  openAt: string | null;
}

interface Brand {
  name: string;
  amountCents: number;
  background: string;
  color: string;
  howTo: string;
}

interface Addon {
  key: string;
  label: string;
  status: string;
  line: string | null;
}

interface Experience {
  kind: "experience";
  status: string;
  giverName: string;
  recipientFirstName: string;
  occasion: string;
  note: string | null;
  addons: Addon[];
  brand: Brand | null;
  claimed: boolean;
  failed: boolean;
  giftNumber: string;
}

type Phase = "sealed" | "pet" | "note" | "announcer" | "fake" | "scratch" | "beat" | "wrapping" | "code" | "failed" | "early" | "opened" | "holding" | "cancelled";

function addonLive(experience: Experience | null, key: string): boolean {
  return Boolean(experience?.addons.some((addon) => addon.key === key && addon.status !== "failed_refunded"));
}

async function post(url: string, body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await response.json()) as Record<string, unknown>;
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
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

export function RecipientFlow({ token, sealed }: { token: string; sealed: Sealed }) {
  const [phase, setPhase] = useState<Phase>(sealed.kind === "sealed" ? "sealed" : sealed.kind === "too_early" ? "early" : "cancelled");
  const [experience, setExperience] = useState<Experience | null>(null);
  const [claimState, setClaimState] = useState<string | null>(null);
  const [code, setCode] = useState<{ code: string; pin: string | null } | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scratchFade, setScratchFade] = useState(0);
  const inApp = useSyncExternalStore(
    () => () => undefined,
    () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|Line\//i.test(navigator.userAgent),
    () => false,
  );

  const name = experience?.recipientFirstName ?? sealed.recipientFirstName;
  const giver = experience?.giverName ?? sealed.giverName;
  const joke = experience?.addons.find((addon) => addon.key === "fake_out")?.line;

  function skip() {
    if (phase === "code" || phase === "wrapping" || phase === "failed") return;
    setPhase("scratch");
  }

  async function open() {
    const body = await post(`/api/g/${token}/open`, {});
    if (body.kind === "too_early") return setPhase("early");
    if (body.kind === "already_opened") return setPhase("opened");
    if (body.kind === "holding") return setPhase("holding");
    if (body.kind === "cancelled") return setPhase("cancelled");
    const next = body as unknown as Experience;
    setExperience(next);
    if (next.claimed) return setPhase("code");
    if (next.failed) return setPhase("failed");
    if (next.status === "revealed") return setPhase("beat");
    if (next.status === "claiming") return setPhase("wrapping");
    if (next.addons.some((addon) => addon.key === "pet" && addon.status !== "failed_refunded")) return setPhase("pet");
    if (next.note) return setPhase("note");
    if (next.addons.some((addon) => addon.key === "announcer" && addon.status !== "failed_refunded")) return setPhase("announcer");
    if (next.addons.some((addon) => addon.key === "fake_out" && addon.status !== "failed_refunded")) return setPhase("fake");
    setPhase("scratch");
  }

  async function scratch(points: { t: number; x: number; y: number }[]) {
    const body = await post(`/api/g/${token}/scratch`, { points });
    const next = body.experience as Experience | undefined;
    if (next) setExperience(next);
    if (body.revealed) setPhase("beat");
  }

  useEffect(() => {
    if (phase !== "pet" && phase !== "beat" && phase !== "wrapping") return;
    const wait = phase === "pet" ? 900 : 700;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (phase === "pet") setPhase(experience?.note ? "note" : "scratch");
      if (phase === "wrapping") setPhase(claimState === "failed" ? "failed" : "code");
    }, reduced ? 0 : wait);
    return () => window.clearTimeout(timer);
  }, [phase, experience?.note, claimState]);

  async function claim() {
    const body = await post(`/api/g/${token}/claim`, {});
    const status = String(body.status ?? "failed");
    setClaimState(status);
    if (status === "pending") {
      window.setTimeout(() => void claim(), 1600);
      setPhase("wrapping");
      return;
    }
    setPhase(status === "failed" ? "failed" : "wrapping");
  }

  async function revealCode() {
    const body = await post(`/api/g/${token}/code`, {});
    if (typeof body.code === "string") {
      const next = { code: body.code, pin: typeof body.pin === "string" ? body.pin : null };
      setCode(next);
      const copiedOk = await copyText(next.pin ? `${next.code} PIN ${next.pin}` : next.code);
      setCopied(copiedOk);
    }
  }

  return (
    <main className="app dark">
      <div className="screen">
        <div className="grow">
          <header className="topbar">
            <p className="wordmark">scratch·gift</p>
            {phase === "code" || phase === "wrapping" || phase === "failed" || phase === "beat" ? (
              <span />
            ) : (
              <button className="skip" type="button" data-testid="skip-to-card" onClick={skip}>
                Skip to my card
              </button>
            )}
          </header>
          {inApp ? <p className="banner">Open this link in Safari or Chrome. In-app browsers hide the scratch.</p> : null}
          {phase === "sealed" ? <SealedCard giver={giver} name={name} /> : null}
          {phase === "early" ? (
            <div className="enter">
              <h1>Sealed.</h1>
              <p className="lede">This opens {sealed.openAt ? new Date(sealed.openAt).toLocaleString() : "later"}. Come back then.</p>
            </div>
          ) : null}
          {phase === "opened" ? (
            <div className="enter">
              <p className="kicker">Opened</p>
              <h1>This one is already open.</h1>
              <p className="lede">{name} opened it on another phone. No code shows here.</p>
            </div>
          ) : null}
          {phase === "holding" ? <h1>This gift is on a short hold.</h1> : null}
          {phase === "cancelled" ? <h1>This gift was cancelled.</h1> : null}
          {phase === "pet" ? (
            <div className="enter">
              <h1>Your pet has it.</h1>
              <p className="lede">A short beat, then the card.</p>
            </div>
          ) : null}
          {phase === "note" ? (
            <div className="enter">
              <p className="kicker">Before the scratch</p>
              <h1>A note from {giver}.</h1>
              <div className="note-card">
                <p className="note" style={{ margin: 0 }}>{experience?.note}</p>
                <p className="sig">— {giver}</p>
              </div>
            </div>
          ) : null}
          {phase === "announcer" ? (
            <div className="enter">
              <p className="kicker">Announcer</p>
              <h1>{name}!</h1>
              <p className="lede">The room is ready. The foil is next.</p>
            </div>
          ) : null}
          {phase === "fake" ? (
            <div className="enter">
              <h1>Kidding.</h1>
              <p className="lede">That was the fake-out. The real card is one more scratch.</p>
              <div className="foil-card" style={{ marginTop: 12, background: "#fffdf8" }}>
                <div className="foil-under" style={{ background: "#fffdf8", alignItems: "center" }}>
                  <div className="sock-stage">
                    <SockArt />
                    <span className="stamp">JK!</span>
                  </div>
                  <p className="sock-copy">
                    <strong>{joke ?? "ONE (1) USED SOCK"}</strong>
                    The real one is under here.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
          {phase === "scratch" ? (
            <div className="enter">
              <p className="kicker">{addonLive(experience, "fake_out") ? "Layer 2" : `For ${name}`}</p>
              <h1>{addonLive(experience, "fake_out") ? "One more." : "Scratch it."}</h1>
              <p className="lede">For {name}, from {giver}. Drag a thumb across the foil.</p>
              <div className="foil-card" style={{ marginTop: 12 }}>
                <div className="warm-under">
                  <p className="whisper">{experience?.note || `For ${name}`}</p>
                  <p className="card-meta">Scratch to reveal{experience?.giftNumber ? ` · No. ${experience.giftNumber}` : ""}</p>
                </div>
                <ScratchSurface
                  onPoints={(points) => void scratch(points)}
                  onReveal={() => void scratch(coverPoints())}
                  onProgress={setScratchFade}
                />
                <div className="foil-hint" style={{ opacity: Math.max(0, 1 - scratchFade / 0.18) }}>
                  <p className="card-meta">For {name}</p>
                  <div>
                    <strong>Scratch.</strong>
                    <p>Drag your thumb across the foil</p>
                    <div className="thumb-cue" />
                  </div>
                  <p className="card-meta">{experience?.giftNumber ? `No. ${experience.giftNumber}` : "A real card"}</p>
                </div>
              </div>
            </div>
          ) : null}
          {phase === "beat" && experience?.brand ? <Reveal brand={experience.brand} giver={giver} experience={experience} /> : null}
          {phase === "wrapping" ? (
            <div className="enter">
              <h1>Wrapping your {experience?.brand?.name} card…</h1>
              <p className="lede">Usually 1 to 3 seconds.</p>
            </div>
          ) : null}
          {phase === "failed" ? (
            <div className="enter">
              <h1>It will be right here in a few minutes.</h1>
              <p className="lede">We will email {giver} while the card is on the way.</p>
            </div>
          ) : null}
          {phase === "code" && experience?.brand ? (
            <CodeCard
              brand={experience.brand}
              giver={giver}
              code={code}
              email={email}
              sent={sent}
              copied={copied}
              song={addonLive(experience, "song")}
              onEmail={setEmail}
              onSend={() => {
                void post(`/api/g/${token}/code`, { email }).then(() => setSent(true));
              }}
            />
          ) : null}
        </div>
        {phase === "sealed" ? (
          <div className="dock">
            <button className="btn btn-block" type="button" data-testid="tap-to-open" onClick={() => void open()}>
              Tap to open
            </button>
            <p className="fine">Sound on. The foil crackles.</p>
          </div>
        ) : null}
        {phase === "note" ? (
          <div className="dock">
            <button className="btn btn-block" type="button" onClick={() => setPhase(addonLive(experience, "announcer") ? "announcer" : addonLive(experience, "fake_out") ? "fake" : "scratch")}>
              Continue
            </button>
          </div>
        ) : null}
        {phase === "announcer" ? (
          <div className="dock">
            <button className="btn btn-block" type="button" onClick={() => setPhase(addonLive(experience, "fake_out") ? "fake" : "scratch")}>
              Scratch
            </button>
          </div>
        ) : null}
        {phase === "fake" ? (
          <div className="dock">
            <button className="btn btn-block" type="button" onClick={() => setPhase("scratch")}>
              Scratch again
            </button>
          </div>
        ) : null}
        {phase === "scratch" ? (
          <div className="dock">
            <button className="btn-ghost btn-block" type="button" onClick={() => void scratch(coverPoints())}>
              Or tap to reveal
            </button>
          </div>
        ) : null}
        {phase === "beat" && experience?.brand ? <ClaimDock brand={experience.brand} onClaim={() => void claim()} /> : null}
        {phase === "code" && experience?.brand && !code ? (
          <div className="dock">
            <button className="btn btn-block" type="button" data-testid="show-code" onClick={() => void revealCode()}>
              Show + copy code
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function SealedCard({ giver, name }: { giver: string; name: string }) {
  return (
    <div className="enter">
      <p className="kicker">From {giver}</p>
      <h1>For {name}.</h1>
      <div className="sealed-card holo">
        <p className="card-meta">Sealed · do not peek</p>
        <strong>Scratch gift</strong>
      </div>
    </div>
  );
}

function Reveal({ brand, giver, experience }: { brand: Brand; giver: string; experience: Experience }) {
  const song = experience.addons.find((addon) => addon.key === "song" && addon.status !== "failed_refunded");
  return (
    <div className="enter" style={{ position: "relative" }}>
      <div className="confetti" aria-hidden="true">
        <i style={{ ["--x" as string]: "-80px", ["--y" as string]: "-40px", background: "#ff5a36" }} />
        <i style={{ ["--x" as string]: "70px", ["--y" as string]: "-60px", background: "#ffc27a" }} />
        <i style={{ ["--x" as string]: "-40px", ["--y" as string]: "50px", background: "#f6f0e6" }} />
        <i style={{ ["--x" as string]: "90px", ["--y" as string]: "20px", background: "#d5e4ff" }} />
      </div>
      <p className="kicker">You got</p>
      <p className="mega">{formatDollars(brand.amountCents)}</p>
      <div className="brand-plaque holo" data-testid="reveal">
        <span className="card-meta">You got</span>
        <strong>{brand.name}</strong>
      </div>
      <p className="lede" style={{ marginTop: 12 }}>
        Picked by {giver}.
      </p>
      {song ? <p className="song-pill">{song.line || "Their song is with this card"}</p> : null}
      <p className="kicker">Code shows after you claim</p>
    </div>
  );
}

function ClaimDock({ brand, onClaim }: { brand: Brand; onClaim: () => void }) {
  const [showClaim, setShowClaim] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShowClaim(true), reduced ? 0 : 280);
    return () => window.clearTimeout(timer);
  }, []);
  if (!showClaim) return null;
  return (
    <div className="dock">
      <button className="btn btn-block" type="button" data-testid="claim" onClick={onClaim}>
        Claim your {formatDollars(brand.amountCents)}
      </button>
    </div>
  );
}

function CodeCard({
  brand,
  giver,
  code,
  email,
  sent,
  copied,
  song,
  onEmail,
  onSend,
}: {
  brand: Brand;
  giver: string;
  code: { code: string; pin: string | null } | null;
  email: string;
  sent: boolean;
  copied: boolean;
  song: boolean;
  onEmail: (value: string) => void;
  onSend: () => void;
}) {
  return (
    <div className="stack enter">
      <h1>
        {formatDollars(brand.amountCents)} {brand.name}.
      </h1>
      <article className="ticket">
        <div className="ticket-top">
            <span className="kicker">Your code</span>
          <span className="kicker">{code?.pin ? "Has a PIN" : "Hidden"}</span>
        </div>
        {code ? (
          <p className="code" data-testid="card-code">
            <span>{code.code}</span>
            {code.pin ? <span className="code-pin">PIN {code.pin}</span> : null}
          </p>
        ) : (
          <p className="mask" aria-hidden="true">
            •••••• ••••
          </p>
        )}
        <div className="perforation" />
        <p style={{ margin: 0 }}>Works online and in store</p>
      </article>
      {copied ? <p className="ok">Copied</p> : null}
      <ol className="howto">
        <li>Open {brand.name} in the app or online.</li>
        <li>Choose gift card at checkout.</li>
        <li>Paste the code{code?.pin ? " and PIN" : ""}.</li>
      </ol>
      <label className="field">
        <span>Email me a copy</span>
        <input value={email} onChange={(event) => onEmail(event.target.value)} inputMode="email" autoComplete="email" autoCapitalize="none" />
      </label>
      <button className="btn-ghost btn-block" type="button" onClick={onSend}>
        {sent ? "Sent" : "Email me a copy"}
      </button>
      {song ? (
        <p className="song-pill">
          Extras · yours to keep{song ? " · their song" : ""}
        </p>
      ) : null}
      <p className="fine" style={{ textAlign: "left" }}>
        Next: send {giver} your reaction when you are ready.
      </p>
    </div>
  );
}
