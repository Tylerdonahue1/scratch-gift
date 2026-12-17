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

export function RecipientFlow({ token, sealed }: { token: string; sealed: Sealed }) {
  const [phase, setPhase] = useState<Phase>(sealed.kind === "sealed" ? "sealed" : sealed.kind === "too_early" ? "early" : "cancelled");
  const [experience, setExperience] = useState<Experience | null>(null);
  const [claimState, setClaimState] = useState<string | null>(null);
  const [code, setCode] = useState<{ code: string; pin: string | null } | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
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
    const wait = phase === "pet" ? 2000 : 1500;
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
    if (typeof body.code === "string") setCode({ code: body.code, pin: typeof body.pin === "string" ? body.pin : null });
  }

  return (
    <main className="dark grain">
      <div className="screen" style={{ position: "relative" }}>
        <button className="skip" type="button" data-testid="skip-to-card" onClick={skip}>
          Skip to my card
        </button>
        <p className="wordmark">sg</p>
        {inApp ? <p>Open this link in Safari or Chrome. In-app browsers hide the scratch.</p> : null}
        {phase === "sealed" ? <SealedCard giver={giver} name={name} onOpen={() => void open()} /> : null}
        {phase === "early" ? (
          <div>
            <h1>Sealed.</h1>
            <p>This opens {sealed.openAt ? new Date(sealed.openAt).toLocaleString() : "later"}. Come back then.</p>
          </div>
        ) : null}
        {phase === "opened" ? (
          <div>
            <p className="kicker">Opened</p>
            <h1>This one is already open.</h1>
            <p>{name} opened it on another phone. No code shows here.</p>
          </div>
        ) : null}
        {phase === "holding" ? <h1>This gift is on a short hold.</h1> : null}
        {phase === "cancelled" ? <h1>This gift was cancelled.</h1> : null}
        {phase === "pet" ? (
          <div>
            <h1>Your pet has it.</h1>
            <p>About two seconds, then the card.</p>
          </div>
        ) : null}
        {phase === "note" ? (
          <div>
            <p className="note">{experience?.note}</p>
            <p>— {giver}</p>
            <button className="btn" type="button" onClick={() => setPhase(addonLive(experience, "announcer") ? "announcer" : addonLive(experience, "fake_out") ? "fake" : "scratch")}>
              Continue
            </button>
          </div>
        ) : null}
        {phase === "announcer" ? (
          <div>
            <p className="kicker">Announcer</p>
            <h1>{name}!</h1>
            <button className="btn" type="button" onClick={() => setPhase(addonLive(experience, "fake_out") ? "fake" : "scratch")}>
              Scratch
            </button>
          </div>
        ) : null}
        {phase === "fake" ? (
          <div>
            <div className="foil">
              <div className="prize">
                <p className="kicker">{joke ?? "ONE (1) USED SOCK"}</p>
                <span className="stamp">JK!</span>
                <p>The real one is under here.</p>
              </div>
              <ScratchSurface onReveal={() => setPhase("scratch")} />
            </div>
            <button className="btn-ghost" type="button" onClick={() => setPhase("scratch")}>
              Scratch again
            </button>
          </div>
        ) : null}
        {phase === "scratch" ? (
          <div>
            <p>For {name}, from {giver}</p>
            <div className="foil">
              <div className="prize">
                <p className="kicker">What is under here</p>
              </div>
              <ScratchSurface onPoints={(points) => void scratch(points)} onReveal={() => void scratch(coverPoints())} />
            </div>
            <button className="btn-ghost" type="button" onClick={() => void scratch(coverPoints())}>
              Or tap to reveal
            </button>
          </div>
        ) : null}
        {phase === "beat" && experience?.brand ? <Reveal brand={experience.brand} giver={giver} onClaim={() => void claim()} /> : null}
        {phase === "wrapping" ? (
          <div>
            <h1>Wrapping your {experience?.brand?.name} card…</h1>
            <p>Usually 1 to 3 seconds.</p>
          </div>
        ) : null}
        {phase === "failed" ? (
          <div>
            <h1>It will be right here in a few minutes.</h1>
            <p>We will email {giver} while the card is on the way.</p>
          </div>
        ) : null}
        {phase === "code" && experience?.brand ? (
          <CodeCard
            brand={experience.brand}
            code={code}
            email={email}
            sent={sent}
            onEmail={setEmail}
            onShow={() => void revealCode()}
            onSend={() => {
              void post(`/api/g/${token}/code`, { email }).then(() => setSent(true));
            }}
          />
        ) : null}
      </div>
    </main>
  );
}

function SealedCard({ giver, name, onOpen }: { giver: string; name: string; onOpen: () => void }) {
  return (
    <div>
      <p className="kicker">From {giver}</p>
      <h1>For {name}.</h1>
      <div className="foil">
        <div className="prize">
          <p className="kicker">Sealed · do not peek</p>
          <strong>Scratch gift</strong>
        </div>
      </div>
      <button className="btn" type="button" data-testid="tap-to-open" onClick={onOpen} style={{ marginTop: 16 }}>
        Tap to open
      </button>
      <p>Sound on. It crackles.</p>
    </div>
  );
}

function Reveal({ brand, giver, onClaim }: { brand: Brand; giver: string; onClaim: () => void }) {
  const [showClaim, setShowClaim] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShowClaim(true), reduced ? 0 : 1500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div>
      <p className="kicker">You got</p>
      <div className="tile" data-testid="reveal" style={{ background: brand.background, color: brand.color }}>
        <span>{formatDollars(brand.amountCents)}</span>
        {brand.name}
      </div>
      <p>Picked by {giver}.</p>
      <p className="kicker">Recording stopped · code shows after claim</p>
      {showClaim ? (
        <button className="btn" type="button" data-testid="claim" onClick={onClaim}>
          Claim your {formatDollars(brand.amountCents)}
        </button>
      ) : null}
    </div>
  );
}

function CodeCard({
  brand,
  code,
  email,
  sent,
  onEmail,
  onShow,
  onSend,
}: {
  brand: Brand;
  code: { code: string; pin: string | null } | null;
  email: string;
  sent: boolean;
  onEmail: (value: string) => void;
  onShow: () => void;
  onSend: () => void;
}) {
  return (
    <div className="stack">
      <div className="tile" style={{ background: brand.background, color: brand.color }}>
        {formatDollars(brand.amountCents)} {brand.name}
      </div>
      {code ? (
        <p className="code" data-testid="card-code">
          {code.code}
          {code.pin ? ` · PIN ${code.pin}` : ""}
        </p>
      ) : (
        <button className="btn" type="button" data-testid="show-code" onClick={onShow}>
          Show + copy code
        </button>
      )}
      <p>{brand.howTo}</p>
      <label className="field">
        <span>Email me a copy</span>
        <input value={email} onChange={(event) => onEmail(event.target.value)} inputMode="email" />
      </label>
      <button className="btn-ghost" type="button" onClick={onSend}>
        {sent ? "Sent" : "Email me a copy"}
      </button>
    </div>
  );
}
