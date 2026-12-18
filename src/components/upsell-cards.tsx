"use client";

import { useEffect, useState } from "react";
import { ADDONS, ADDON_KEYS, BUNDLES, type AddonKey } from "@/config/pricing";
import { formatDollars } from "@/domain/money";
import { AnnouncerPreview, PetPreview, SongPreview, SockPreview, TrailerPreview, type TrailerStyleId } from "@/components/addon-preview";

export type BundleName = "classic" | "party" | "legend";

const BLURBS: Record<AddonKey, string> = {
  fake_out: "You add nothing else. They scratch a fake sock, then the real card.",
  song: "You share a few details. They hear a song about them before the scratch.",
  announcer: "You give a name and one hype line. A stadium voice calls them in.",
  trailer: "You pick a movie style. A trailer starring them plays first.",
  pet: "100% digital. Their pet walks onto the phone with the scratch card.",
};

function sum(keys: readonly AddonKey[]): number {
  return keys.reduce((total, key) => total + ADDONS[key], 0);
}

function person(name?: string): string {
  return name?.trim() ?? "";
}

export function extraTitle(key: AddonKey, name?: string): string {
  const who = person(name);
  if (key === "fake_out") return who ? `Prank ${who} with a Used Sock fake-out` : "Prank them with a Used Sock fake-out";
  if (key === "song") return who ? `Write a custom song about ${who}` : "Write a custom song about them";
  if (key === "announcer") return who ? `Hype announcer calling ${who}'s name` : "Hype announcer calling their name";
  if (key === "trailer") return who ? `Movie trailer starring ${who}` : "Movie trailer starring them";
  return who ? `Their pet delivers it on screen for ${who}` : "Their pet delivers it (on-screen video)";
}

export function UpsellBoard({
  mode,
  chosen,
  hasPetPhoto,
  recipientName,
  giftCents,
  trailerStyle,
  favoriteMovie,
  onTrailerStyle,
  onBundle,
  selectedAddons,
  onToggle,
}: {
  mode: "choose" | "show";
  chosen?: BundleName | null;
  hasPetPhoto?: boolean;
  recipientName?: string;
  giftCents?: number | null;
  trailerStyle?: string;
  favoriteMovie?: string;
  onTrailerStyle?: (id: TrailerStyleId) => void;
  onBundle?: (name: BundleName) => void;
  singles?: boolean;
  selectedAddons?: ReadonlySet<string>;
  onToggle?: (key: AddonKey) => void;
}) {
  const [preview, setPreview] = useState<AddonKey | AddonKey[] | null>(null);
  const partyAlone = sum(BUNDLES.party.addons);
  const legendAlone = sum(BUNDLES.legend.addons);
  const partySave = partyAlone - BUNDLES.party.price;
  const legendSave = legendAlone - BUNDLES.legend.price;
  const legendPrice = chosen === "legend" && !hasPetPhoto ? BUNDLES.legend.priceNoPet : BUNDLES.legend.price;
  const choosing = mode === "choose" && Boolean(onBundle);

  return (
    <div className="stack">
      {choosing ? (
        <p className="lede">Optional. Nothing is on the gift until you tap it. A bundle always beats adding the same extras one by one.</p>
      ) : (
        <p className="lede">Sock, song, announcer, trailer, pet. Skip them and they still scratch a real card.</p>
      )}
      <div className="bundle-row">
        <BundleShortcut
          name="Party Pack"
          price={BUNDLES.party.price}
          saveText={`Save ${formatDollars(partySave)} vs ${formatDollars(partyAlone)}`}
          detail="Sock fake-out, custom song, hype announcer"
          recommended
          chosen={chosen === "party"}
          testId="bundle-party"
          onChoose={choosing ? () => onBundle?.("party") : undefined}
          onPreview={() => setPreview([...BUNDLES.party.addons])}
        />
        <BundleShortcut
          name="Full Legend"
          price={legendPrice}
          saveText={`Save ${formatDollars(legendSave)} vs ${formatDollars(legendAlone)}`}
          detail={chosen === "legend" && !hasPetPhoto ? "Pet photo skipped · $30" : "All 5 extras · $30 without a pet photo"}
          chosen={chosen === "legend"}
          testId="bundle-legend"
          onChoose={choosing ? () => onBundle?.("legend") : undefined}
          onPreview={() => setPreview([...BUNDLES.legend.addons])}
        />
      </div>
      <div className="stack">
        <p className="kicker">Or one at a time</p>
        {ADDON_KEYS.map((key) => {
          const on = selectedAddons?.has(key) ?? false;
          return (
            <article className={on ? "addon-tile is-on" : "addon-tile"} key={key}>
              {onToggle ? (
                <button className="tile-hit" type="button" data-testid={`addon-${key}`} aria-pressed={on} onClick={() => onToggle(key)}>
                  <b>{extraTitle(key, recipientName)}</b>
                  <strong>{formatDollars(ADDONS[key])}</strong>
                  <span>{on ? "Added" : BLURBS[key]}</span>
                </button>
              ) : (
                <div className="tile-hit">
                  <b>{extraTitle(key, recipientName)}</b>
                  <strong>{formatDollars(ADDONS[key])}</strong>
                  <span>{BLURBS[key]}</span>
                </div>
              )}
              <button className="preview-link" type="button" data-testid={`preview-${key}`} onClick={() => setPreview(key)}>
                Preview
              </button>
            </article>
          );
        })}
      </div>
      {preview ? (
        <PreviewSheet
          keys={Array.isArray(preview) ? preview : [preview]}
          name={person(recipientName) || "them"}
          amountCents={giftCents && giftCents > 0 ? giftCents : 5000}
          trailerStyle={trailerStyle}
          favoriteMovie={favoriteMovie}
          onTrailerStyle={onTrailerStyle}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  );
}

function BundleShortcut({
  name,
  price,
  saveText,
  detail,
  recommended,
  chosen,
  testId,
  onChoose,
  onPreview,
}: {
  name: string;
  price: number;
  saveText: string;
  detail: string;
  recommended?: boolean;
  chosen?: boolean;
  testId: string;
  onChoose?: () => void;
  onPreview: () => void;
}) {
  const body = (
    <>
      {recommended ? <span className="ribbon">Recommended</span> : <span className="kicker">Bundle</span>}
      <b>{name}</b>
      <strong>{formatDollars(price)}</strong>
      <span className="save-line">{saveText}</span>
      <span className="bundle-detail">{chosen ? "Added · tap again to remove" : detail}</span>
    </>
  );
  if (!onChoose) {
    return (
      <article className="bundle static">
        {body}
        <button className="preview-link" type="button" onClick={onPreview}>
          Preview
        </button>
      </article>
    );
  }
  return (
    <button className="bundle" type="button" data-testid={testId} aria-pressed={Boolean(chosen)} onClick={onChoose}>
      {body}
    </button>
  );
}

function PreviewSheet({
  keys,
  name,
  amountCents,
  trailerStyle,
  favoriteMovie,
  onTrailerStyle,
  onClose,
}: {
  keys: readonly AddonKey[];
  name: string;
  amountCents: number;
  trailerStyle?: string;
  favoriteMovie?: string;
  onTrailerStyle?: (id: TrailerStyleId) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="sheet-back" role="presentation" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Preview what they see" data-testid="preview-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="upsell-top">
          <h2 style={{ fontSize: 28 }}>What they see</h2>
          <button className="btn-ghost" type="button" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <p className="fine" style={{ textAlign: "left" }}>
          A sample inside their digital link, right before the gift card. Your checkout stays put.
        </p>
        {keys.map((key) => (
          <article className="sample" key={key}>
            <h3>{extraTitle(key, name === "them" ? undefined : name)}</h3>
            {key === "fake_out" ? <SockPreview /> : null}
            {key === "song" ? <SongPreview name={name} /> : null}
            {key === "announcer" ? <AnnouncerPreview name={name} amountCents={amountCents} /> : null}
            {key === "trailer" ? <TrailerPreview name={name} styleId={trailerStyle} favoriteMovie={favoriteMovie} onStyle={onTrailerStyle} /> : null}
            {key === "pet" ? <PetPreview name={name} /> : null}
          </article>
        ))}
      </div>
    </div>
  );
}
