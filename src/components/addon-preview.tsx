"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ScratchSurface } from "@/components/scratch-surface";
import { formatDollars } from "@/domain/money";
import { startSample, type SampleKind } from "@/components/sample-audio";

export const TRAILER_STYLES = [
  { id: "action", label: "Action Blockbuster", kicker: "THIS SUMMER", title: "UNSTOPPABLE", tint: "#ff5a36" },
  { id: "scifi", label: "Sci-Fi Epic", kicker: "IN A WORLD BEYOND", title: "SIGNAL", tint: "#7ec8ff" },
  { id: "romcom", label: "90s Rom-Com", kicker: "THIS SEASON", title: "MEET CUTE", tint: "#ffb7d5" },
  { id: "heist", label: "Heist Thriller", kicker: "ONE LAST JOB", title: "THE TAKE", tint: "#f0c14a" },
  { id: "drama", label: "Prestige Drama", kicker: "A FILM BY YOU", title: "THE QUIET PART", tint: "#d7c4a3" },
] as const;

export type TrailerStyleId = (typeof TRAILER_STYLES)[number]["id"];

export function trailerStyle(id: string | undefined) {
  return TRAILER_STYLES.find((style) => style.id === id) ?? TRAILER_STYLES[0];
}

function whoName(name: string): string {
  const trimmed = name.trim();
  return trimmed && trimmed !== "them" ? trimmed : "Alex";
}

function PhoneFrame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="phone-frame">
      <p className="kicker">Sample demo · {label}</p>
      <div className="phone-bezel">
        <div className="phone-notch" />
        <div className="phone-screen">{children}</div>
      </div>
    </div>
  );
}

function SamplePlayer({ kind }: { kind: SampleKind }) {
  const [playing, setPlaying] = useState(false);
  const [ratio, setRatio] = useState(0);
  const [handle, setHandle] = useState<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => handle?.stop();
  }, [handle]);

  function toggle() {
    if (playing) {
      handle?.stop();
      setHandle(null);
      setPlaying(false);
      return;
    }
    setRatio(0);
    const next = startSample(kind, (value) => {
      setRatio(value);
      if (value >= 1) setPlaying(false);
    });
    setHandle(next);
    setPlaying(true);
  }

  return (
    <div className="sample-player">
      <button className="btn" type="button" data-testid="sample-play" onClick={toggle}>
        {playing ? "Pause" : "Play sample"}
      </button>
      <div className="sample-track" aria-hidden="true">
        <i style={{ width: `${Math.round(ratio * 100)}%` }} />
      </div>
      <p className="fine">Sample preview · synthesized, not the finished track</p>
    </div>
  );
}

function Equalizer({ paused }: { paused?: boolean }) {
  return (
    <div className={paused ? "eq is-paused" : "eq"} aria-hidden="true">
      {Array.from({ length: 7 }, (_, index) => (
        <i key={index} style={{ animationDelay: `${index * 0.08}s` }} />
      ))}
    </div>
  );
}

export function SockPreview() {
  const [phase, setPhase] = useState<"foil" | "kidding" | "real">("foil");
  const [resetKey, setResetKey] = useState(0);

  function reset() {
    setPhase("foil");
    setResetKey((value) => value + 1);
  }

  return (
    <div className="stack">
      <PhoneFrame label="what they scratch first">
        {phase === "foil" ? (
          <div className="foil-card preview-foil">
            <div className="foil-under sock-copy">
              <strong>1 Gently Used Gym Sock</strong>
            </div>
            <ScratchSurface resetKey={resetKey} testId="preview-scratch" onReveal={() => setPhase("kidding")} />
            <div className="foil-hint">
              <p className="card-meta">Scratch the sample</p>
              <strong>Try it.</strong>
            </div>
          </div>
        ) : null}
        {phase === "kidding" ? (
          <div className="sock-face preview-beat">
            <p className="sock-label">1 GENTLY USED GYM SOCK</p>
            <p className="kidding">Kidding.</p>
            <button className="btn" type="button" onClick={() => setPhase("real")}>
              Show the real card
            </button>
          </div>
        ) : null}
        {phase === "real" ? (
          <div className="preview-real">
            <p className="card-meta">Then this</p>
            <strong>Their real gift card</strong>
            <p>Same link. One more scratch. The brand is the only surprise.</p>
          </div>
        ) : null}
      </PhoneFrame>
      <button className="btn-ghost" type="button" data-testid="preview-reset" onClick={reset}>
        Try again
      </button>
      <Ask
        give="Nothing extra. Just add it."
        get="They scratch a fake used-sock prize first, get the Kidding twist, then scratch their real gift card."
      />
    </div>
  );
}

export function SongPreview({ name }: { name: string }) {
  const who = whoName(name);
  const lines = [`${who}, this one is yours`, "Scratch slow, the chorus knows", `We saved the last line for ${who}`];
  return (
    <div className="stack">
      <PhoneFrame label="plays before they scratch">
        <div className="song-screen">
          <p className="card-meta">Play {who}&apos;s song before you scratch</p>
          <div className="cover-art" aria-hidden="true">
            <span>{who.slice(0, 1)}</span>
          </div>
          <strong>{who}&apos;s song</strong>
          <Equalizer />
          <div className="lyric-list">
            {lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </PhoneFrame>
      <SamplePlayer kind="song" />
      <Ask
        give="Their name, 2–3 inside jokes or details, and a music style (pop anthem, acoustic, hip-hop)."
        get="A custom song written about them that plays right before they scratch their gift card."
      />
    </div>
  );
}

export function AnnouncerPreview({ name, amountCents }: { name: string; amountCents: number }) {
  const who = whoName(name).toUpperCase();
  const amount = formatDollars(amountCents);
  return (
    <div className="stack">
      <PhoneFrame label="right before the foil">
        <div className="stadium">
          <div className="spot" />
          <p className="card-meta">Ladies and gentlemen</p>
          <p className="hype-line">Stepping up to a {amount} gift card</p>
          <p className="announce">{who}!</p>
          <Equalizer />
        </div>
      </PhoneFrame>
      <SamplePlayer kind="hype" />
      <Ask
        give="Their name, plus a nickname or pronunciation, and one hype line (like “survived finals week”)."
        get="A booming stadium announcer calling their name right before they scratch."
      />
    </div>
  );
}

export function TrailerPreview({
  name,
  styleId,
  favoriteMovie,
  onStyle,
}: {
  name: string;
  styleId?: string;
  favoriteMovie?: string;
  onStyle?: (id: TrailerStyleId) => void;
}) {
  const [localStyle, setLocalStyle] = useState<TrailerStyleId>(trailerStyle(styleId).id);
  const style = trailerStyle(styleId || localStyle);
  const who = whoName(name).toUpperCase();

  function pick(id: TrailerStyleId) {
    setLocalStyle(id);
    onStyle?.(id);
  }

  return (
    <div className="stack">
      <div className="row style-row">
        {TRAILER_STYLES.map((item) => (
          <button
            key={item.id}
            className="choice"
            type="button"
            data-testid={`trailer-style-${item.id}`}
            aria-pressed={style.id === item.id}
            onClick={() => pick(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <PhoneFrame label={`${style.label} sample`}>
        <div className="trailer-screen" style={{ background: style.tint }}>
          <div className="letterbox" />
          <p className="card-meta">{style.kicker}</p>
          <strong>{style.title}</strong>
          <p className="star-line">STARRING {who}</p>
          {favoriteMovie?.trim() ? <p>In the spirit of {favoriteMovie.trim()}</p> : null}
          <div className="letterbox bottom" />
        </div>
      </PhoneFrame>
      <SamplePlayer kind="trailer" />
      <Ask
        give="1 photo of them, a movie style or a movie they love, and 1–2 quick details."
        get="A custom movie trailer starring them that plays right before they unlock their gift card."
      />
    </div>
  );
}

export function PetPreview({ name }: { name: string }) {
  const who = whoName(name);
  const [run, setRun] = useState(0);
  return (
    <div className="stack">
      <PhoneFrame label="on their phone, not in real life">
        <div className="pet-stage" key={run}>
          <div className="pet-walker" aria-hidden="true">
            <span className="pet-body" />
            <span className="pet-card-prop" />
          </div>
          <p className="pet-bubble">Special delivery for {who}!</p>
          <p className="fine">100% digital. Their pet walks onto the screen with the scratch card.</p>
        </div>
      </PhoneFrame>
      <button className="btn-ghost" type="button" data-testid="pet-replay" onClick={() => setRun((value) => value + 1)}>
        Replay
      </button>
      <Ask
        give="1 photo of their pet, and the pet's name if you want."
        get="A custom animated clip of their pet trotting onto their phone screen to deliver their digital scratch card."
      />
    </div>
  );
}

function Ask({ give, get }: { give: string; get: string }) {
  return (
    <div className="ask">
      <p>
        <b>What you give us: </b>
        {give}
      </p>
      <p>
        <b>What they get: </b>
        {get}
      </p>
    </div>
  );
}
