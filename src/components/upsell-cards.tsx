"use client";

import { useEffect, useState } from "react";
import { ADDONS, BUNDLES, type AddonKey } from "@/config/pricing";
import { addonsForBundle } from "@/domain/pricing";
import { formatDollars } from "@/domain/money";

export type BundleName = "classic" | "party" | "legend";

const EXTRAS: Record<AddonKey, { name: string; pitch: string; sample: string }> = {
  fake_out: {
    name: "Sock fake-out",
    pitch: "A decoy scratch. They think they got “ONE (1) USED SOCK,” then the JK stamp drops and the real card slides in.",
    sample: "sock",
  },
  song: {
    name: "Custom song about them",
    pitch: "A personalized track with their name and your inside jokes, playing on the reveal screen.",
    sample: "song",
  },
  announcer: {
    name: "Hype announcer",
    pitch: "A stadium announcer calls their name, loud, right before they scratch.",
    sample: "announcer",
  },
  trailer: {
    name: "Movie trailer",
    pitch: "A dramatic blockbuster trailer starring them, built from the note you write.",
    sample: "trailer",
  },
  pet: {
    name: "Pet delivers it",
    pitch: "Upload a photo of their pet, or yours, and the pet hands over the scratch card.",
    sample: "pet",
  },
};

function sum(keys: readonly AddonKey[]): number {
  return keys.reduce((total, key) => total + ADDONS[key], 0);
}

function saveLabel(bundle: BundleName, hasPetPhoto: boolean): string | null {
  if (bundle === "classic") return null;
  if (bundle === "party") return `Save ${formatDollars(sum(BUNDLES.party.addons) - BUNDLES.party.price)} vs ${formatDollars(sum(BUNDLES.party.addons))} separately`;
  const keys = addonsForBundle("legend", hasPetPhoto);
  const price = hasPetPhoto ? BUNDLES.legend.price : BUNDLES.legend.priceNoPet;
  return `Save ${formatDollars(sum(keys) - price)} vs ${formatDollars(sum(keys))} separately`;
}

export function UpsellBoard({
  mode,
  chosen,
  hasPetPhoto,
  recipientName,
  onBundle,
  singles,
  selectedAddons,
  onToggle,
}: {
  mode: "choose" | "show";
  chosen?: BundleName | null;
  hasPetPhoto?: boolean;
  recipientName?: string;
  onBundle?: (name: BundleName) => void;
  singles?: boolean;
  selectedAddons?: ReadonlySet<string>;
  onToggle?: (key: AddonKey) => void;
}) {
  const [preview, setPreview] = useState<AddonKey | AddonKey[] | null>(null);
  const pet = Boolean(hasPetPhoto);
  const legendKeys = addonsForBundle("legend", pet);
  const legendPrice = pet ? BUNDLES.legend.price : BUNDLES.legend.priceNoPet;

  return (
    <div className="stack">
      <p className="lede">Extras are optional. Nothing is added until you tap. Removing one never raises the price.</p>
      <BundleCard
        name="Classic"
        price={BUNDLES.classic.price}
        chosen={chosen === "classic"}
        blurb="Just the scratch and the real card. No extras."
        lines={[]}
        mode={mode}
        onChoose={onBundle ? () => onBundle("classic") : undefined}
      />
      <BundleCard
        name="Party"
        price={BUNDLES.party.price}
        recommended
        chosen={chosen === "party"}
        saveText={saveLabel("party", pet)}
        blurb="The three that make the open feel like an event."
        lines={[...BUNDLES.party.addons]}
        mode={mode}
        onChoose={onBundle ? () => onBundle("party") : undefined}
        onPreview={() => setPreview([...BUNDLES.party.addons])}
      />
      <BundleCard
        name="Legend"
        price={chosen === "legend" ? legendPrice : BUNDLES.legend.price}
        chosen={chosen === "legend"}
        saveText={saveLabel("legend", chosen === "legend" ? pet : true)}
        blurb={
          pet
            ? "All five, including the pet hand-off."
            : `Without a pet photo, the pet stays off and Legend is ${formatDollars(BUNDLES.legend.priceNoPet)}.`
        }
        lines={chosen === "legend" ? legendKeys : BUNDLES.legend.addons}
        mode={mode}
        onChoose={onBundle ? () => onBundle("legend") : undefined}
        onPreview={() => setPreview(legendKeys)}
      />
      {singles || mode === "show" ? (
        <div className="stack">
          <p className="kicker">Or one at a time</p>
          {(Object.keys(EXTRAS) as AddonKey[]).map((key) => (
            <article className="addon-card" key={key}>
              <div>
                <h3>
                  {EXTRAS[key].name} · {formatDollars(ADDONS[key])}
                </h3>
                <p>{EXTRAS[key].pitch}</p>
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn-ghost" type="button" onClick={() => setPreview(key)}>
                    Preview what they see
                  </button>
                  {mode === "choose" && onToggle ? (
                    <button className="choice" type="button" aria-pressed={selectedAddons?.has(key) ?? false} onClick={() => onToggle(key)}>
                      {selectedAddons?.has(key) ? "Added" : "Add this"}
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}
      {preview ? <PreviewSheet keys={Array.isArray(preview) ? preview : [preview]} name={recipientName || "them"} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}

function BundleCard({
  name,
  price,
  recommended,
  chosen,
  saveText,
  blurb,
  lines,
  mode,
  onChoose,
  onPreview,
}: {
  name: string;
  price: number;
  recommended?: boolean;
  chosen?: boolean;
  saveText?: string | null;
  blurb: string;
  lines: readonly AddonKey[];
  mode: "choose" | "show";
  onChoose?: () => void;
  onPreview?: () => void;
}) {
  return (
    <article className={chosen ? "upsell is-on" : "upsell"}>
      <div className="upsell-top">
        <div>
          {recommended ? <span className="ribbon">Recommended</span> : <p className="kicker">{name}</p>}
          {recommended ? <h3>{name}</h3> : null}
          {chosen ? <p className="kicker">Added</p> : null}
        </div>
        <strong>{formatDollars(price)}</strong>
      </div>
      <p>{blurb}</p>
      {saveText ? <p className="save-line">{saveText}</p> : null}
      {lines.length > 0 ? (
        <ul className="upsell-lines">
          {lines.map((key) => (
            <li key={key}>
              <span>{EXTRAS[key].name}</span>
              <span>{formatDollars(ADDONS[key])}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="row">
        {mode === "choose" && onChoose ? (
          <button className={chosen ? "btn" : "btn-ghost"} type="button" aria-pressed={Boolean(chosen)} onClick={onChoose}>
            {chosen ? `${name} added` : `Add ${name}`}
          </button>
        ) : null}
        {onPreview ? (
          <button className="btn-ghost" type="button" onClick={onPreview}>
            Preview what they see
          </button>
        ) : null}
      </div>
    </article>
  );
}

function PreviewSheet({ keys, name, onClose }: { keys: readonly AddonKey[]; name: string; onClose: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sheet-back" role="presentation" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Preview what they see" onClick={(event) => event.stopPropagation()}>
        <div className="upsell-top">
          <h2 style={{ fontSize: 28 }}>What they see</h2>
          <button className="btn-ghost" type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="fine" style={{ textAlign: "left" }}>
          Samples only. Your checkout stays put.
        </p>
        {keys.map((key) => (
          <Sample key={key} addon={key} name={name} />
        ))}
      </div>
    </div>
  );
}

function Sample({ addon, name }: { addon: AddonKey; name: string }) {
  const who = name.trim() || "them";
  return (
    <article className="sample">
      <h3>{EXTRAS[addon].name}</h3>
      <p>{EXTRAS[addon].pitch}</p>
      {addon === "fake_out" ? <SockSample /> : null}
      {addon === "song" ? (
        <div className="stack">
          <p className="song-pill">“{who}” is in the chorus. This is the mock sting.</p>
          <audio controls preload="none" src="/mock/tone.mp3">
            A short mock tone.
          </audio>
        </div>
      ) : null}
      {addon === "announcer" ? (
        <div className="stack">
          <p className="announce">{who.toUpperCase()}!</p>
          <audio controls preload="none" src="/mock/tone.mp3">
            A short mock tone.
          </audio>
        </div>
      ) : null}
      {addon === "trailer" ? (
        <video className="sample-video" controls playsInline preload="metadata" src="/mock/clip.mp4">
          A short mock clip.
        </video>
      ) : null}
      {addon === "pet" ? (
        <p className="pet-card">Their pet photo walks the card in. You add the photo on the next screen, or send Legend at $30 without it.</p>
      ) : null}
    </article>
  );
}

function SockSample() {
  return (
    <div className="sock-face" style={{ minHeight: 0, padding: 12 }}>
      <p className="sock-label">ONE (1) USED SOCK</p>
      <span className="stamp" style={{ position: "relative", top: 0, right: 0 }}>
        JK!
      </span>
      <p className="fine" style={{ color: "#16121c" }}>
        Then the real card slides in underneath.
      </p>
    </div>
  );
}
