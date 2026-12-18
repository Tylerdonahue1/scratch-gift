"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRANDS, OCCASIONS, POOLS, PRIMARY_OCCASIONS, STARTER_NOTES, brandsInPool, type PoolKey } from "@/config/catalog";
import { ADDON_LABELS, BUNDLES, GIFT_AMOUNTS, GIFT_FEES, isGiftCents, type AddonKey } from "@/config/pricing";
import { addonsForBundle, priceSelection } from "@/domain/pricing";
import { formatDollars } from "@/domain/money";
import { StripePay } from "@/components/stripe-pay";
import { draftHasProgress, recallDraft, rememberDraft, type RememberedDraft } from "@/components/draft-memory";
import { UpsellBoard } from "@/components/upsell-cards";
import { TRAILER_STYLES } from "@/components/addon-preview";

export type SendStep = "amount" | "who" | "cart" | "quick" | "extras" | "pick" | "when";

interface PriceShape {
  giftCents: number;
  feeCents: number;
  addonCents: number;
  totalCents: number;
  bundleLabel: string | null;
}

interface DraftShape {
  id: string;
  state: {
    amountCents: number | null;
    recipientFirstName: string;
    giverName: string;
    occasion: string;
    note: string;
    poolKey: string | null;
    exactBrandSlug: string | null;
    exclusions: string[];
    addons: string[];
    buyerEmail: string | null;
    openAt: string | null;
    hasPetPhoto: boolean;
    photoConsent: boolean;
    recipientTz: string;
    petName?: string;
    songFacts?: string[];
    songStyle?: string;
    announcerPronounce?: string;
    hypeLine?: string;
    trailerStyle?: string;
    favoriteMovie?: string;
  };
  price: PriceShape | null;
  brandsLeft: number;
  error: string | null;
}

interface CheckoutShape {
  orderId: string;
  providerRef: string;
  clientSecret: string;
  mode: "mock" | "stripe";
  publishableKey: string | null;
  totalCents: number;
}

const COPY: Record<string, string> = {
  choose_amount: "Pick an amount.",
  choose_pool: "Pick a pool.",
  need_name: "Add both names.",
  need_email: "Add an email.",
  bad_email: "That email doesn't look right.",
  note_too_long: "Keep the note to 140 characters.",
  note_blocked: "Change that line and try again.",
  past_time: "Pick a time in the future.",
  no_brands: "That leaves no brands. Put one back.",
  over_cap: "That is over the daily send limit.",
  paused: "Sending is paused.",
  declined: "The card was declined.",
  need_pet_photo: "Legend's pet needs a photo, or send it at $30 without the pet.",
  need_consent: "Confirm the photo is yours to use.",
};

function mergeLocal(current: DraftShape | null, patch: Record<string, unknown>): DraftShape | null {
  const base = current ?? localDraft({});
  const state = { ...base.state };
  if (typeof patch.amountCents === "number" || patch.amountCents === null) state.amountCents = patch.amountCents as number | null;
  if ("poolKey" in patch) {
    state.poolKey = (patch.poolKey as string | null) ?? null;
    if (patch.poolKey) state.exactBrandSlug = null;
  }
  if ("exactBrandSlug" in patch) {
    state.exactBrandSlug = (patch.exactBrandSlug as string | null) ?? null;
    if (patch.exactBrandSlug) state.poolKey = null;
  }
  if (typeof patch.recipientFirstName === "string") state.recipientFirstName = patch.recipientFirstName;
  if (typeof patch.giverName === "string") state.giverName = patch.giverName;
  if (typeof patch.note === "string") state.note = patch.note;
  if (typeof patch.occasion === "string") state.occasion = patch.occasion;
  if (typeof patch.buyerEmail === "string") state.buyerEmail = patch.buyerEmail;
  if (typeof patch.petName === "string") state.petName = patch.petName;
  if (typeof patch.songStyle === "string") state.songStyle = patch.songStyle;
  if (typeof patch.announcerPronounce === "string") state.announcerPronounce = patch.announcerPronounce;
  if (typeof patch.hypeLine === "string") state.hypeLine = patch.hypeLine;
  if (typeof patch.trailerStyle === "string") state.trailerStyle = patch.trailerStyle;
  if (typeof patch.favoriteMovie === "string") state.favoriteMovie = patch.favoriteMovie;
  if (Array.isArray(patch.songFacts)) state.songFacts = patch.songFacts.filter((item): item is string => typeof item === "string");
  if (Array.isArray(patch.exclusions)) state.exclusions = patch.exclusions as string[];
  if (typeof patch.hasPetPhoto === "boolean") state.hasPetPhoto = patch.hasPetPhoto;
  if (typeof patch.photoConsent === "boolean") state.photoConsent = patch.photoConsent;
  if (patch.bundle === "classic" || patch.bundle === "party" || patch.bundle === "legend") {
    state.addons = addonsForBundle(patch.bundle, state.hasPetPhoto);
  } else if (Array.isArray(patch.addons)) {
    state.addons = patch.addons as string[];
  }
  if (!state.hasPetPhoto) state.addons = state.addons.filter((key) => key !== "pet");
  const price = state.amountCents && isGiftCents(state.amountCents) ? priceSelection(state.amountCents, state.addons as AddonKey[]) : null;
  rememberDraft(state);
  return {
    ...base,
    state,
    price: price
      ? {
          giftCents: price.giftCents,
          feeCents: price.feeCents,
          addonCents: price.addonCents,
          totalCents: price.totalCents,
          bundleLabel: price.bundleLabel,
        }
      : base.price,
    error: null,
  };
}

function localDraft(remembered: RememberedDraft): DraftShape {
  const amount = remembered.amountCents && isGiftCents(remembered.amountCents) ? remembered.amountCents : null;
  const addons = (remembered.addons ?? []).filter((key): key is AddonKey => (["fake_out", "song", "announcer", "trailer", "pet"] as string[]).includes(key));
  const price = amount ? priceSelection(amount, addons) : null;
  return {
    id: "local",
    state: {
      amountCents: amount,
      recipientFirstName: remembered.recipientFirstName ?? "",
      giverName: remembered.giverName ?? "",
      occasion: remembered.occasion ?? "just_because",
      note: remembered.note ?? "",
      poolKey: remembered.poolKey ?? null,
      exactBrandSlug: remembered.exactBrandSlug ?? null,
      exclusions: remembered.exclusions ?? [],
      addons,
      buyerEmail: remembered.buyerEmail ?? null,
      openAt: remembered.openAt ?? null,
      hasPetPhoto: Boolean(remembered.hasPetPhoto),
      photoConsent: Boolean(remembered.photoConsent),
      recipientTz: remembered.recipientTz ?? "America/Los_Angeles",
      petName: remembered.petName ?? "",
      songFacts: remembered.songFacts ?? [],
      songStyle: remembered.songStyle ?? "",
      announcerPronounce: remembered.announcerPronounce ?? "",
      hypeLine: remembered.hypeLine ?? "",
      trailerStyle: remembered.trailerStyle ?? "",
      favoriteMovie: remembered.favoriteMovie ?? "",
    },
    price: price
      ? {
          giftCents: price.giftCents,
          feeCents: price.feeCents,
          addonCents: price.addonCents,
          totalCents: price.totalCents,
          bundleLabel: price.bundleLabel,
        }
      : null,
    brandsLeft: 0,
    error: null,
  };
}

function message(code: string | null): string | null {
  if (!code) return null;
  return COPY[code] ?? "Check that and try again.";
}

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; body: Record<string, unknown> }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as Record<string, unknown>;
  return { ok: response.ok, body: payload };
}

function backHref(step: SendStep): string {
  if (step === "who") return "/send/amount";
  if (step === "cart") return "/send/who";
  if (step === "pick") return "/send/amount";
  if (step === "amount" || step === "quick") return "/";
  return "/send/cart";
}

function eyebrow(step: SendStep): string {
  if (step === "amount") return "Step 1 of 3 · The card";
  if (step === "who") return "Step 2 of 3 · Who & extras";
  if (step === "cart") return "Step 3 of 3 · Review";
  if (step === "quick") return "Quick send";
  if (step === "extras") return "Funny extras";
  if (step === "when") return "When it opens";
  return "One brand";
}

function title(step: SendStep): string {
  if (step === "amount") return "Pick the mystery gift card.";
  if (step === "who") return "Who's it for?";
  if (step === "cart") return "Review and text it.";
  if (step === "quick") return "Send it fast.";
  if (step === "extras") return "Add funny extras.";
  if (step === "when") return "When should it open?";
  return "One brand.";
}

function stepIndex(step: SendStep): number {
  if (step === "amount") return 1;
  if (step === "who") return 2;
  if (step === "cart") return 3;
  return 0;
}

function money(price: PriceShape | null, amount: number | null | undefined): string {
  if (price) return formatDollars(price.totalCents);
  if (amount && isGiftCents(amount)) return formatDollars(amount + GIFT_FEES[amount]);
  return "";
}

function whoCta(ready: boolean, named: boolean, hasAmount: boolean, price: PriceShape | null, amount: number | null | undefined): string {
  if (!named) return "Add both names to continue";
  if (!hasAmount) return "Pick an amount";
  if (!ready) return "Pick a brand pool";
  const total = money(price, amount);
  if ((price?.addonCents ?? 0) > 0) return `Review gift · ${total} →`;
  return `Continue without extras · ${total} →`;
}

export function Buyer({ step, focus = null }: { step: SendStep; focus?: "amount" | "pool" | null }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftShape | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutShape | null>(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState<"amount" | "pool" | "names" | null>(focus);
  const revision = useRef(0);
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    const id = ++revision.current;
    async function load() {
      const remembered = recallDraft();
      let server: DraftShape | null = null;
      try {
        const response = await fetch("/api/draft");
        if (response.ok) {
          const payload = (await response.json()) as { draft: DraftShape | null };
          server = payload.draft;
        }
      } catch {
        server = null;
      }
      if (id !== revision.current) return;
      if (server && draftHasProgress(server.state)) {
        setDraft(server);
        rememberDraft(server.state);
        return;
      }
      if (remembered && draftHasProgress(remembered)) {
        const restored = await postJson("/api/draft", { patch: remembered });
        if (id !== revision.current) return;
        const next = restored.body.draft as DraftShape | undefined;
        if (restored.ok && next) {
          setDraft(next);
          rememberDraft(next.state);
          return;
        }
        setDraft(localDraft(remembered));
        return;
      }
      const stored = sessionStorage.getItem("sg_utm");
      const utm = stored ? (JSON.parse(stored) as Record<string, string>) : {};
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const created = await postJson("/api/draft", { patch: { utm, recipientTz: zone } });
      if (id === revision.current && created.body.draft) setDraft(created.body.draft as DraftShape);
    }
    void load();
  }, []);

  useEffect(() => {
    if (!focus) return;
    document.getElementById(focus === "pool" ? "send-pools" : "send-amounts")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus]);

  function save(patch: Record<string, unknown>) {
    setDraft((current) => mergeLocal(current, patch));
    const run = saveQueue.current.then(async () => {
      const id = ++revision.current;
      const result = await postJson("/api/draft", { patch });
      const next = result.body.draft as DraftShape | undefined;
      if (id !== revision.current) return next ?? localDraft(recallDraft() ?? {});
      if (result.ok && next) {
        setDraft(next);
        rememberDraft(next.state);
        setError(message(next.error ?? null));
        return next;
      }
      const remembered = recallDraft();
      if (remembered && draftHasProgress(remembered)) {
        const restored = await postJson("/api/draft", { patch: remembered });
        const recovered = restored.body.draft as DraftShape | undefined;
        if (restored.ok && recovered) {
          setDraft(recovered);
          rememberDraft(recovered.state);
          return recovered;
        }
      }
      setError("That didn't save. Your choices are still on this phone.");
      return localDraft(remembered ?? {});
    });
    saveQueue.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  const state = draft?.state;
  const price = draft?.price ?? null;
  const readyForNames = Boolean(state?.amountCents && (state.poolKey || state.exactBrandSlug));
  const readyForPay = Boolean(readyForNames && state?.recipientFirstName && state.giverName);
  const index = stepIndex(step);
  const paying = step === "cart" || step === "quick";

  return (
    <main className="app paper">
      <div className="screen">
        <div className="grow">
          <header className="flow-head">
            <Link className="back" href={backHref(step)} aria-label="Back">
              ‹
            </Link>
            {index > 0 ? (
              <div className="progress" aria-hidden="true">
                {[1, 2, 3].map((dot) => (
                  <i key={dot} className={dot === index ? "on" : dot < index ? "done" : ""} />
                ))}
              </div>
            ) : (
              <span />
            )}
            <span />
          </header>
          <p className="kicker flow-label" data-testid="step-label">
            {eyebrow(step)}
          </p>
          <h1 className="flow-title">{title(step)}</h1>
          {step === "amount" ? <p className="lede">The amount is guaranteed. The brand is the surprise.</p> : null}
          {step === "who" ? <p className="lede">Names first. Funny extras after, with their name on them.</p> : null}
          <div className="stack" style={{ marginTop: 16 }}>
            {step === "amount" || step === "quick" ? (
              <AmountChoices
                state={state}
                prompt={(missing === "amount" || focus === "amount") && !state?.amountCents}
                onPicked={() => setMissing(null)}
                onSave={save}
              />
            ) : null}
            {step === "amount" ? (
              <Pools
                state={state}
                prompt={(missing === "pool" || focus === "pool") && !state?.poolKey && !state?.exactBrandSlug}
                onPicked={() => setMissing(null)}
                onSave={save}
                highlight={(missing === "pool" || focus === "pool" || Boolean(state?.amountCents)) && !state?.poolKey && !state?.exactBrandSlug}
              />
            ) : null}
            {step === "pick" ? <BrandWall state={state} onSave={save} /> : null}
            {step === "who" || step === "quick" ? <Names state={state} prompt={missing === "names"} onSave={save} /> : null}
            {step === "who" || step === "extras" ? <Extras state={state} onSave={save} /> : null}
            {step === "when" ? <When onSave={save} /> : null}
            {step === "cart" ? <Review state={state} price={price} /> : null}
            {paying ? <PayFields email={state?.buyerEmail ?? ""} checkout={checkout} onEmail={(buyerEmail) => void save({ buyerEmail })} /> : null}
            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </div>
        <div className="dock">
          {step === "amount" ? null : <Total price={price} />}
          {step === "amount" && !readyForNames ? (
            <p className="dock-hint" role="status">
              {state?.amountCents ? "Pick a brand pool to continue." : "Pick $25, $50, or $100 to start."}
            </p>
          ) : null}
          {step === "who" && !readyForPay ? (
            <p className="dock-hint" role="status">
              {!state?.recipientFirstName?.trim() || !state?.giverName?.trim()
                ? "Add both first names to continue."
                : "The brand pool is on the card step. Next takes you there."}
            </p>
          ) : null}
          {step === "amount" ? (
            <button
              className="btn btn-block"
              type="button"
              data-testid="next"
              onClick={() => {
                if (!state?.amountCents) {
                  setMissing("amount");
                  document.getElementById("send-amounts")?.scrollIntoView({ behavior: "smooth", block: "center" });
                  return;
                }
                if (!state.poolKey && !state.exactBrandSlug) {
                  setMissing("pool");
                  document.getElementById("send-pools")?.scrollIntoView({ behavior: "smooth", block: "center" });
                  return;
                }
                setMissing(null);
                router.push("/send/who");
              }}
            >
              {readyForNames ? `Next: who's it for → · ${money(price, state?.amountCents)}` : state?.amountCents ? "Pick a brand pool" : "Pick an amount"}
            </button>
          ) : null}
          {step === "who" ? (
            <button
              className="btn btn-block"
              type="button"
              data-testid="next"
              onClick={() => {
                const named = Boolean(state?.recipientFirstName?.trim() && state?.giverName?.trim());
                if (!named) {
                  setMissing("names");
                  document.getElementById("send-names")?.scrollIntoView({ behavior: "smooth", block: "center" });
                  return;
                }
                if (!state?.amountCents) {
                  router.push("/send/amount?focus=amount");
                  return;
                }
                if (!state.poolKey && !state.exactBrandSlug) {
                  router.push("/send/amount?focus=pool");
                  return;
                }
                setMissing(null);
                router.push("/send/cart");
              }}
            >
              {whoCta(readyForPay, Boolean(state?.recipientFirstName?.trim() && state?.giverName?.trim()), Boolean(state?.amountCents), price, state?.amountCents)}
            </button>
          ) : null}
          {step === "extras" || step === "pick" || step === "when" ? (
            <Link className="btn btn-block" href="/send/cart">
              Back to review
            </Link>
          ) : null}
          {paying && checkout?.mode === "mock" ? (
            <button className="btn btn-block" type="button" data-testid="mock-pay-confirm" disabled={busy} onClick={() => void confirm(checkout, router, setBusy, setError)}>
              Confirm mock payment {price ? formatDollars(price.totalCents) : ""}
            </button>
          ) : null}
          {paying && checkout?.mode !== "mock" ? (
            <button
              className="btn btn-block"
              type="button"
              data-testid="pay"
              disabled={busy || !price || !(state?.buyerEmail ?? "").includes("@")}
              onClick={() => void pay(state?.buyerEmail ?? "", setBusy, setError, setCheckout)}
            >
              {busy ? "Paying…" : `Pay ${price ? formatDollars(price.totalCents) : ""}`}
            </button>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function Total({ price }: { price: PriceShape | null }) {
  if (!price) {
    return (
      <div className="total-row">
        <div>
          <p className="kicker">Running total</p>
          <p className="fine" style={{ textAlign: "left" }}>
            Nothing is picked until you tap.
          </p>
        </div>
        <strong>—</strong>
      </div>
    );
  }
  const extras = price.addonCents > 0 ? ` + ${formatDollars(price.addonCents)} extras` : "";
  return (
    <div className="total-row">
      <div>
        <p className="kicker">Running total</p>
        <p className="fine" style={{ textAlign: "left" }}>
          {formatDollars(price.giftCents)} card + {formatDollars(price.feeCents)} experience{extras}
        </p>
      </div>
      <strong>{formatDollars(price.totalCents)}</strong>
    </div>
  );
}

function AmountChoices({
  state,
  prompt,
  onPicked,
  onSave,
}: {
  state: DraftShape["state"] | undefined;
  prompt?: boolean;
  onPicked?: () => void;
  onSave: (patch: Record<string, unknown>) => Promise<DraftShape>;
}) {
  return (
    <div className={prompt ? "stack nudge" : "stack"} id="send-amounts">
      {prompt ? (
        <p className="field-prompt" data-testid="amount-prompt">
          Pick $25, $50, or $100. The total under each one is what you pay.
        </p>
      ) : null}
      <div className="grid-3">
      {GIFT_AMOUNTS.map((cents) => (
        <button
          key={cents}
          className="amount"
          type="button"
          data-testid={`amount-${cents}`}
          aria-pressed={state?.amountCents === cents}
          onClick={() => {
            onPicked?.();
            void onSave({ amountCents: cents });
            void fetch("/api/analytics", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: "amount_selected", props: { cents } }),
            });
          }}
        >
          {state?.amountCents === cents ? <i className="picked">✓</i> : null}
          <span className="hint">{cents === 5000 ? "Most sent" : "Card"}</span>
          <strong>{formatDollars(cents)}</strong>
          <small>{formatDollars(cents + GIFT_FEES[cents])} total</small>
        </button>
      ))}
      </div>
    </div>
  );
}

const VIBES = POOLS.filter((item) => item.key !== "surprise");

function brandsLeftIn(pool: string, exclusions: readonly string[]): number {
  return brandsInPool(pool as PoolKey).filter((brand) => !exclusions.includes(brand.slug)).length;
}

function Pools({
  state,
  highlight,
  prompt,
  onPicked,
  onSave,
}: {
  state: DraftShape["state"] | undefined;
  highlight?: boolean;
  prompt?: boolean;
  onPicked?: () => void;
  onSave: (patch: Record<string, unknown>) => Promise<DraftShape>;
}) {
  const pool = state?.poolKey;
  const brands = pool ? brandsInPool(pool as PoolKey) : [];
  const left = pool ? brandsLeftIn(pool, state?.exclusions ?? []) : 0;
  const exact = BRANDS.find((brand) => brand.slug === state?.exactBrandSlug);
  const [guard, setGuard] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [exactOpen, setExactOpen] = useState(Boolean(state?.exactBrandSlug));
  useEffect(() => {
    if (!editing) return;
    document.getElementById("brand-editor")?.scrollIntoView({ block: "center" });
  }, [editing]);
  return (
    <div className="stack" id="send-pools">
      <p className="kicker">Brand pool</p>
      <p className="fine" style={{ textAlign: "left" }}>
        The stores their gift card can come from. The amount stays exact.
      </p>
      {prompt ? (
        <p className="field-prompt" data-testid="pool-prompt">
          Pick one brand pool to continue.
        </p>
      ) : null}
      <div className={highlight ? "grid-2 nudge" : "grid-2"}>
        {VIBES.map((item) => (
          <button
            key={item.key}
            className="pool"
            type="button"
            data-testid={`pool-${item.key}`}
            aria-label={item.name}
            aria-pressed={pool === item.key}
            onClick={() => {
              setGuard(null);
              setEditing(false);
              setExactOpen(false);
              onPicked?.();
              void onSave({ poolKey: item.key, exactBrandSlug: null });
              void fetch("/api/analytics", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ name: "pool_selected", props: { pool: item.key } }),
              });
            }}
          >
            {pool === item.key ? <i className="picked">✓</i> : null}
            <b>{item.name}</b>
            <span>{item.blurb}</span>
          </button>
        ))}
        <button
          className="pool span-2"
          type="button"
          data-testid="exact-brand"
          aria-pressed={Boolean(exact)}
          aria-expanded={exactOpen}
          onClick={() => setExactOpen((open) => !open)}
        >
          {exact ? <i className="picked">✓</i> : null}
          <b>I know exactly what they want</b>
          <span>{exact ? exact.displayName : "One brand. No swap after you pay."}</span>
        </button>
      </div>
      {exactOpen ? (
        <div className="brand-drawer">
          <p className="fine" style={{ textAlign: "left" }}>
            Tap the brand. It locks in when you pay.
          </p>
          <div className="grid-2">
            {BRANDS.map((brand) => (
              <button
                key={brand.slug}
                className="tile"
                type="button"
                data-testid={`exact-${brand.slug}`}
                aria-pressed={state?.exactBrandSlug === brand.slug}
                style={{ background: brand.tileBackground, color: brand.tileColor }}
                onClick={() => {
                  setGuard(null);
                  onPicked?.();
                  void onSave({ exactBrandSlug: brand.slug, poolKey: null });
                }}
              >
                {brand.displayName}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {pool && pool !== "surprise" ? (
        <div className="stack">
          <button
            className="btn-ghost btn-block"
            type="button"
            data-testid="edit-brands"
            aria-expanded={editing}
            onClick={() => setEditing((open) => !open)}
          >
            {editing ? "Hide brands" : "Edit brands"}
          </button>
          <p className="fine" style={{ textAlign: "left" }}>
            {left} brands in this pool. At least 3 stay.
          </p>
          {editing ? (
            <div className="row" id="brand-editor">
              {brands.map((brand) => {
                const excluded = state?.exclusions.includes(brand.slug) ?? false;
                return (
                  <button
                    key={brand.slug}
                    className={excluded ? "choice out" : "choice"}
                    type="button"
                    data-testid={`exclude-${brand.slug}`}
                    aria-pressed={excluded}
                    onClick={() => {
                      const current = state?.exclusions ?? [];
                      if (!excluded && left <= 3) {
                        setGuard("Leave at least 3 brands in the pool.");
                        return;
                      }
                      setGuard(null);
                      const exclusions = excluded ? current.filter((slug) => slug !== brand.slug) : [...current, brand.slug];
                      void onSave({ exclusions });
                    }}
                  >
                    {excluded ? `Out · ${brand.displayName}` : brand.displayName}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
      {guard ? (
        <p className="error" role="alert">
          {guard}
        </p>
      ) : null}
    </div>
  );
}

function BrandWall({ state, onSave }: { state: DraftShape["state"] | undefined; onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  return (
    <div className="stack">
      <p className="lede">No swaps after you pay.</p>
      <div className="grid-2">
        {BRANDS.map((brand) => (
          <button
            key={brand.slug}
            className="tile"
            type="button"
            aria-pressed={state?.exactBrandSlug === brand.slug}
            style={{ background: brand.tileBackground, color: brand.tileColor }}
            onClick={() => void onSave({ exactBrandSlug: brand.slug, poolKey: null })}
          >
            {brand.displayName}
          </button>
        ))}
      </div>
    </div>
  );
}

function chosenBundle(addons: string[] | undefined, hasPet: boolean): "classic" | "party" | "legend" | null {
  const current = addons ?? [];
  if (current.length === 0) return null;
  const party = BUNDLES.party.addons;
  if (current.length === party.length && party.every((key) => current.includes(key))) return "party";
  const legend = hasPet ? BUNDLES.legend.addons : BUNDLES.legend.addons.filter((key) => key !== "pet");
  if (current.length === legend.length && legend.every((key) => current.includes(key))) return "legend";
  return null;
}

function Extras({ state, onSave }: { state: DraftShape["state"] | undefined; onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  const selected = new Set(state?.addons ?? []);
  const visible = new Set(selected);
  const chosen = chosenBundle(state?.addons, Boolean(state?.hasPetPhoto));
  const [wantsPet, setWantsPet] = useState(false);
  if (wantsPet) visible.add("pet");
  const showPet = chosen === "legend" || wantsPet || selected.has("pet");

  function track(name: "party" | "legend" | "classic") {
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "bundle_selected", props: { bundle: name } }),
    });
  }

  function bundle(name: "party" | "legend") {
    if (chosen === name) {
      setWantsPet(false);
      track("classic");
      void onSave({ addons: [], hasPetPhoto: false, photoConsent: false });
      return;
    }
    setWantsPet(false);
    track(name);
    void onSave({ bundle: name });
  }

  function toggle(key: AddonKey) {
    if (key === "pet") {
      if (selected.has("pet") || wantsPet) {
        setWantsPet(false);
        if (selected.has("pet")) {
          const next = [...selected].filter((item) => item !== "pet");
          void onSave({ addons: next, hasPetPhoto: false, photoConsent: false });
        }
        return;
      }
      if (state?.hasPetPhoto) {
        void onSave({ addons: [...selected, "pet"], hasPetPhoto: true, photoConsent: true });
        return;
      }
      setWantsPet(true);
      return;
    }
    const next = selected.has(key) ? [...selected].filter((item) => item !== key) : [...selected, key];
    void onSave({ addons: next });
  }

  async function attachPet(file: File) {
    const current = await onSave({});
    const body = new FormData();
    body.set("photo", file);
    body.set("purpose", "pet");
    const response = await fetch("/api/draft/photo", { method: "POST", body });
    if (!response.ok) return false;
    const legendOn = chosen === "legend" || chosenBundle(current.state.addons, false) === "legend";
    if (legendOn) await onSave({ hasPetPhoto: true, photoConsent: true, bundle: "legend" });
    else await onSave({ hasPetPhoto: true, photoConsent: true, addons: [...current.state.addons, "pet"] });
    return true;
  }

  function skipPet() {
    setWantsPet(false);
    if (chosen === "legend") {
      void onSave({ hasPetPhoto: false, photoConsent: false, bundle: "legend" });
      return;
    }
    void onSave({ hasPetPhoto: false, photoConsent: false, addons: [...selected].filter((item) => item !== "pet") });
  }

  return (
    <div className="stack" id="send-extras">
      <p className="kicker">Add funny extras</p>
      <UpsellBoard
        mode="choose"
        chosen={chosen}
        hasPetPhoto={Boolean(state?.hasPetPhoto)}
        recipientName={state?.recipientFirstName}
        giftCents={state?.amountCents}
        trailerStyle={state?.trailerStyle}
        favoriteMovie={state?.favoriteMovie}
        onTrailerStyle={(trailerStyle) => void onSave({ trailerStyle })}
        onBundle={(name) => {
          if (name === "classic") return;
          bundle(name);
        }}
        selectedAddons={visible}
        onToggle={toggle}
      />
      <AddonFields state={state} selected={selected} onSave={onSave} />
      {showPet ? <PetPrompt included={Boolean(state?.hasPetPhoto && selected.has("pet"))} legend={chosen === "legend"} onFile={attachPet} onSkip={skipPet} /> : null}
    </div>
  );
}

function PetPrompt({
  included,
  legend,
  onFile,
  onSkip,
}: {
  included: boolean;
  legend: boolean;
  onFile: (file: File) => Promise<boolean>;
  onSkip: () => void;
}) {
  const [label, setLabel] = useState(included ? "Pet photo added" : "Add a pet photo");
  const priceLine = legend
    ? "100% digital. Add a pet photo and Full Legend is $34. Skip the photo and it stays $30."
    : "100% digital. This is an on-screen clip, and it needs one pet photo.";
  return (
    <div className="pet-prompt">
      <p className="kicker">Pet photo · on-screen video</p>
      <p>{included ? "Photo added. Their pet walks onto the phone with the scratch card." : priceLine}</p>
      <label className="btn-ghost btn-block">
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            void onFile(file).then((ok) => setLabel(ok ? "Pet photo added" : "Use a jpeg, png, or webp under 8MB"));
          }}
        />
      </label>
      <button className="btn-text" type="button" data-testid="skip-pet" onClick={onSkip}>
        {legend ? "Skip the pet photo · Legend stays $30" : "Skip the pet"}
      </button>
      <p className="fine" style={{ textAlign: "left" }}>
        Only a photo you have the right to use.
      </p>
    </div>
  );
}

function AddonFields({
  state,
  selected,
  onSave,
}: {
  state: DraftShape["state"] | undefined;
  selected: Set<string>;
  onSave: (patch: Record<string, unknown>) => Promise<DraftShape>;
}) {
  const song = selected.has("song");
  const announcer = selected.has("announcer");
  const trailer = selected.has("trailer");
  const pet = selected.has("pet");
  if (!song && !announcer && !trailer && !pet) return null;
  return (
    <div className="stack">
      {song ? (
        <div className="pet-prompt">
          <p className="kicker">For the song</p>
          <label className="field">
            <span>Music style</span>
            <input data-testid="song-style" maxLength={80} value={state?.songStyle ?? ""} placeholder="Pop anthem" onChange={(event) => void onSave({ songStyle: event.target.value })} />
          </label>
          <label className="field">
            <span>2–3 inside jokes or details</span>
            <textarea data-testid="song-facts" rows={3} maxLength={240} value={(state?.songFacts ?? []).join("\n")} onChange={(event) => void onSave({ songFacts: event.target.value.split("\n").slice(0, 5) })} />
          </label>
        </div>
      ) : null}
      {announcer ? (
        <div className="pet-prompt">
          <p className="kicker">For the announcer</p>
          <label className="field">
            <span>Nickname or pronunciation</span>
            <input data-testid="hype-name" maxLength={80} value={state?.announcerPronounce ?? ""} onChange={(event) => void onSave({ announcerPronounce: event.target.value })} />
          </label>
          <label className="field">
            <span>One hype line</span>
            <input data-testid="hype-line" maxLength={80} value={state?.hypeLine ?? ""} placeholder="Survived finals week" onChange={(event) => void onSave({ hypeLine: event.target.value })} />
          </label>
        </div>
      ) : null}
      {trailer ? (
        <div className="pet-prompt">
          <p className="kicker">For the trailer</p>
          <div className="row">
            {TRAILER_STYLES.map((style) => (
              <button
                key={style.id}
                className="choice"
                type="button"
                aria-pressed={(state?.trailerStyle || "action") === style.id}
                onClick={() => void onSave({ trailerStyle: style.id })}
              >
                {style.label}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Or type a movie they love</span>
            <input data-testid="favorite-movie" maxLength={80} value={state?.favoriteMovie ?? ""} onChange={(event) => void onSave({ favoriteMovie: event.target.value })} />
          </label>
          <label className="btn-ghost btn-block">
            Photo of them
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              data-testid="trailer-photo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const body = new FormData();
                body.set("photo", file);
                body.set("purpose", "trailer");
                void fetch("/api/draft/photo", { method: "POST", body });
              }}
            />
          </label>
        </div>
      ) : null}
      {pet ? (
        <label className="field">
          <span>Pet&apos;s name</span>
          <input data-testid="pet-name" maxLength={40} value={state?.petName ?? ""} onChange={(event) => void onSave({ petName: event.target.value })} />
        </label>
      ) : null}
    </div>
  );
}

function Names({
  state,
  prompt,
  onSave,
}: {
  state: DraftShape["state"] | undefined;
  prompt?: boolean;
  onSave: (patch: Record<string, unknown>) => Promise<DraftShape>;
}) {
  const [more, setMore] = useState(false);
  const occasions = more ? OCCASIONS : PRIMARY_OCCASIONS;
  const named = state?.recipientFirstName?.trim() ?? "";
  const noteLabel = named ? `${named} sees it before the scratch` : "They see it before the scratch";
  return (
    <div className="stack">
      {prompt && (!state?.recipientFirstName?.trim() || !state?.giverName?.trim()) ? (
        <p className="field-prompt" data-testid="names-prompt">
          Add both first names. Theirs goes on the card. Yours signs it.
        </p>
      ) : null}
      <div className={prompt ? "name-row nudge" : "name-row"} id="send-names">
        <label className="field">
          <span>Their first name</span>
          <input
            data-testid="recipient-name"
            autoComplete="off"
            autoCapitalize="words"
            maxLength={40}
            value={state?.recipientFirstName ?? ""}
            onChange={(event) => void onSave({ recipientFirstName: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Your name</span>
          <input
            data-testid="giver-name"
            autoComplete="name"
            autoCapitalize="words"
            maxLength={40}
            value={state?.giverName ?? ""}
            onChange={(event) => void onSave({ giverName: event.target.value })}
          />
        </label>
      </div>
      {named ? <p className="live-line">{named} will scratch this{state?.giverName ? ` from ${state.giverName}` : ""}.</p> : null}
      <p className="kicker">Occasion · sets the card skin</p>
      <div className="row">
        {occasions.map((item) => (
          <button key={item.key} className="choice" type="button" aria-pressed={state?.occasion === item.key} onClick={() => void onSave({ occasion: item.key })}>
            {item.label}
          </button>
        ))}
        <button className="btn-ghost" type="button" onClick={() => setMore((value) => !value)}>
          {more ? "Less" : "More..."}
        </button>
      </div>
      <p className="kicker">Tap a line if the box is blank</p>
      <div className="row">
        {STARTER_NOTES.slice(0, 3).map((note) => (
          <button key={note} className="choice" type="button" onClick={() => void onSave({ note })}>
            {note}
          </button>
        ))}
      </div>
      <div className="note-card">
        <label className="field">
          <span className="field-label">Your note · {noteLabel}</span>
          <textarea data-testid="note" className="note" maxLength={140} rows={3} value={state?.note ?? ""} onChange={(event) => void onSave({ note: event.target.value })} />
        </label>
        {state?.giverName ? <p className="sig">— {state.giverName}</p> : null}
        <p className="kicker">{state?.note.length ?? 0}/140</p>
      </div>
      <p className="fine" style={{ textAlign: "left" }}>
        Your signature is the only handwriting they see.
      </p>
    </div>
  );
}

function When({ onSave }: { onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  const zone = typeof Intl === "undefined" ? "America/Los_Angeles" : Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function preset(name: string) {
    await fetch("/api/when", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ preset: name, zone }),
    });
  }
  const labels: Record<string, string> = {
    now: "Right away",
    valentine: "Valentine's",
    birthday: "Birthday",
    christmas: "Christmas",
    hanukkah: "Hanukkah",
    new_year: "New Year",
  };
  return (
    <div className="stack">
      <p className="lede">You share the link. It stays sealed until that time.</p>
      <div className="row">
        {Object.keys(labels).map((name) => (
          <button key={name} className="choice" type="button" onClick={() => void preset(name)}>
            {labels[name]}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Or a custom time</span>
        <input
          type="datetime-local"
          onChange={(event) => {
            const value = event.target.value;
            if (!value) return;
            void onSave({ openAt: new Date(value).toISOString(), recipientTz: zone });
          }}
        />
      </label>
    </div>
  );
}

function friendlyExtra(label: string | null): string {
  if (!label || label === "Classic") return "Funny extras";
  if (label === "Party") return "Party Pack";
  if (label === "Legend") return "Full Legend";
  if (label === "Legend, no pet") return "Full Legend";
  return label;
}

function insideLabel(state: DraftShape["state"] | undefined): string {
  if (!state) return "pool not picked";
  const brand = BRANDS.find((item) => item.slug === state.exactBrandSlug);
  if (brand) return brand.displayName;
  const pool = POOLS.find((item) => item.key === state.poolKey);
  return pool?.name ?? "pool not picked";
}

function Review({ state, price }: { state: DraftShape["state"] | undefined; price: PriceShape | null }) {
  const who = state?.recipientFirstName && state.giverName ? `${state.recipientFirstName}, from ${state.giverName}` : "Add names";
  const extras = (state?.addons ?? []).map((key) => ADDON_LABELS[key as AddonKey] ?? key);
  const extraLabel = friendlyExtra(price?.bundleLabel ?? null);
  return (
    <div className="stack">
      <article className="panel">
        <p className="kicker">Who</p>
        <p>
          {who}
          {state?.note ? " · note added" : ""} · <Link href="/send/who">Change</Link>
        </p>
        {state?.note ? <p className="sig">{state.note}</p> : null}
      </article>
      <article className="panel">
        <p className="kicker">What you pay</p>
        <div className="bill">
          <div>
            <span>Mystery card · {insideLabel(state)}</span>
            <span>{price ? formatDollars(price.giftCents) : "—"}</span>
          </div>
          <div>
            <span>Scratch & experience</span>
            <span>{price ? formatDollars(price.feeCents) : "—"}</span>
          </div>
          {price && price.addonCents > 0 ? (
            <div>
              <span>{extraLabel}</span>
              <span>{formatDollars(price.addonCents)}</span>
            </div>
          ) : (
            <div>
              <span>Funny extras</span>
              <span>None</span>
            </div>
          )}
          {extras.length > 0 ? (
            <p className="fine" style={{ textAlign: "left" }}>
              {extras.join(" · ")}
            </p>
          ) : null}
          <div className="sum">
            <span>Total</span>
            <strong data-testid="review-total">{price ? formatDollars(price.totalCents) : "—"}</strong>
          </div>
        </div>
      </article>
      <p className="fine" style={{ textAlign: "left" }}>
        {state?.openAt ? "Opens at the time you picked." : "Opens right away, when they tap your link."} <Link href="/send/when">Pick a time</Link>
      </p>
      <p className="fine" style={{ textAlign: "left" }}>
        Fully refundable until {state?.recipientFirstName || "they"} opens it. After you pay, you text {state?.recipientFirstName || "them"} the link.
      </p>
    </div>
  );
}

function PayFields({
  checkout,
  email,
  onEmail,
}: {
  checkout: CheckoutShape | null;
  email: string;
  onEmail: (value: string) => void;
}) {
  return (
    <div className="stack">
      <label className="field">
        <span>Receipt email</span>
        <input data-testid="buyer-email" value={email} onChange={(event) => onEmail(event.target.value)} inputMode="email" autoComplete="email" autoCapitalize="none" />
      </label>
      {checkout?.mode === "stripe" && checkout.publishableKey ? (
        <StripePay publishableKey={checkout.publishableKey} clientSecret={checkout.clientSecret} />
      ) : null}
    </div>
  );
}

async function pay(
  email: string,
  setBusy: (value: boolean) => void,
  setError: (value: string | null) => void,
  setCheckout: (value: CheckoutShape | null) => void,
) {
  setBusy(true);
  setError(null);
  let quoted = await postJson("/api/quote", { buyerEmail: email });
  if (!quoted.ok) {
    const remembered = recallDraft();
    if (remembered && draftHasProgress(remembered)) {
      const restored = await postJson("/api/draft", { patch: { ...remembered, buyerEmail: email } });
      if (restored.ok) quoted = await postJson("/api/quote", { buyerEmail: email });
    }
  }
  if (!quoted.ok) {
    setBusy(false);
    setError(message(String(quoted.body.error ?? "bad_quote")));
    return;
  }
  const started = await postJson("/api/checkout", { quoteId: quoted.body.quoteId, buyerEmail: email });
  setBusy(false);
  if (!started.ok) {
    setError(message(String(started.body.error ?? "bad_quote")));
    return;
  }
  setCheckout(started.body as unknown as CheckoutShape);
}

async function confirm(
  checkout: CheckoutShape | null,
  router: { push: (href: string) => void },
  setBusy: (value: boolean) => void,
  setError: (value: string | null) => void,
) {
  if (!checkout) return;
  setBusy(true);
  const result = await postJson("/api/checkout/confirm", {
    providerRef: checkout.providerRef,
    clientSecret: checkout.clientSecret,
    outcome: "success",
  });
  setBusy(false);
  if (!result.ok) {
    setError(message(String(result.body.error ?? "declined")));
    return;
  }
  const manageUrl = String(result.body.manageUrl ?? "");
  router.push(new URL(manageUrl).pathname);
}
