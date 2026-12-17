"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRANDS, OCCASIONS, POOLS, PRIMARY_OCCASIONS, STARTER_NOTES, brandsInPool, type PoolKey } from "@/config/catalog";
import { ADDON_LABELS, ADDONS, BUNDLES, GIFT_AMOUNTS, GIFT_FEES, type AddonKey } from "@/config/pricing";
import { formatDollars } from "@/domain/money";
import { StripePay } from "@/components/stripe-pay";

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

export function Buyer({ step }: { step: SendStep }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftShape | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutShape | null>(null);
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);

  useEffect(() => {
    const id = ++revision.current;
    async function load() {
      const current = await fetch("/api/draft").then((response) => response.json() as Promise<{ draft: DraftShape | null }>);
      if (id !== revision.current) return;
      if (current.draft) {
        setDraft(current.draft);
        return;
      }
      const stored = sessionStorage.getItem("sg_utm");
      const utm = stored ? (JSON.parse(stored) as Record<string, string>) : {};
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const created = await postJson("/api/draft", { patch: { utm, recipientTz: zone } });
      if (id === revision.current) setDraft(created.body.draft as DraftShape);
    }
    void load();
  }, []);

  async function save(patch: Record<string, unknown>) {
    const id = ++revision.current;
    const result = await postJson("/api/draft", { patch });
    const next = result.body.draft as DraftShape;
    if (id !== revision.current) return next;
    setDraft(next);
    setError(message(next?.error ?? null));
    return next;
  }

  const state = draft?.state;
  const price = draft?.price ?? null;
  const readyForNames = Boolean(state?.amountCents && (state.poolKey || state.exactBrandSlug));
  const readyForPay = Boolean(readyForNames && state?.recipientFirstName && state.giverName);

  return (
    <main>
      <div className="screen">
        <p className="kicker">{heading(step)}</p>
        <h2>{title(step)}</h2>
        {step === "amount" ? <p><Link href="/send/quick">Quick send</Link></p> : null}
        {step === "amount" || step === "quick" ? <AmountChoices state={state} onSave={save} /> : null}
        {step === "amount" ? <Pools state={state} brandsLeft={draft?.brandsLeft ?? 0} onSave={save} /> : null}
        {step === "pick" ? <BrandWall state={state} onSave={save} /> : null}
        {step === "who" || step === "quick" ? <Names state={state} onSave={save} /> : null}
        {step === "extras" ? <Extras state={state} onSave={save} /> : null}
        {step === "when" ? <When onSave={save} /> : null}
        {step === "cart" ? <Review state={state} price={price} /> : null}
        {error ? <p className="error">{error}</p> : null}
        {step === "cart" || step === "quick" ? (
          <PayBox
            busy={busy}
            price={price}
            checkout={checkout}
            email={state?.buyerEmail ?? ""}
            onEmail={(buyerEmail) => void save({ buyerEmail })}
            onPay={() => void pay(state?.buyerEmail ?? "", setBusy, setError, setCheckout)}
            onConfirm={() => void confirm(checkout, router, setBusy, setError)}
          />
        ) : null}
        <div className="dock">
          <Total price={price} />
          {step === "amount" ? (
            <button className="btn" type="button" data-testid="next" disabled={!readyForNames} onClick={() => router.push("/send/who")}>
              Next
            </button>
          ) : null}
          {step === "who" ? (
            <button className="btn" type="button" data-testid="next" disabled={!readyForPay} onClick={() => router.push("/send/cart")}>
              Next
            </button>
          ) : null}
          {step === "extras" || step === "pick" || step === "when" ? (
            <Link className="btn" href="/send/cart">
              Back to review
            </Link>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function heading(step: SendStep): string {
  if (step === "amount") return "Gift · 1 of 3";
  if (step === "who") return "Names & note · 2 of 3";
  if (step === "cart") return "Review & pay · 3 of 3";
  if (step === "quick") return "Quick send";
  if (step === "extras") return "Optional · extras";
  if (step === "when") return "When it opens";
  return "Pick the brand";
}

function title(step: SendStep): string {
  if (step === "amount") return "What's inside?";
  if (step === "who") return "Who's it for?";
  if (step === "cart") return "Review & pay.";
  if (step === "quick") return "Send it fast.";
  if (step === "extras") return "Make it a party?";
  if (step === "when") return "When should it open?";
  return "One brand.";
}

function Total({ price }: { price: PriceShape | null }) {
  if (!price) {
    return (
      <div className="total">
        <span>Nothing is picked until you tap.</span>
        <strong>—</strong>
      </div>
    );
  }
  const extras = price.addonCents > 0 ? ` + ${formatDollars(price.addonCents)} extras` : "";
  return (
    <div className="total">
      <span>
        {formatDollars(price.giftCents)} card + {formatDollars(price.feeCents)} scratch & experience{extras}
      </span>
      <strong>{formatDollars(price.totalCents)}</strong>
    </div>
  );
}

function AmountChoices({ state, onSave }: { state: DraftShape["state"] | undefined; onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  return (
    <div className="row">
      {GIFT_AMOUNTS.map((cents) => (
        <button
          key={cents}
          className="choice"
          type="button"
          data-testid={`amount-${cents}`}
          aria-pressed={state?.amountCents === cents}
          onClick={() => {
            void onSave({ amountCents: cents });
            void fetch("/api/analytics", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: "amount_selected", props: { cents } }),
            });
          }}
        >
          {formatDollars(cents)}
          <br />
          <small>+{formatDollars(GIFT_FEES[cents])} card fee</small>
        </button>
      ))}
    </div>
  );
}

function Pools({
  state,
  brandsLeft,
  onSave,
}: {
  state: DraftShape["state"] | undefined;
  brandsLeft: number;
  onSave: (patch: Record<string, unknown>) => Promise<DraftShape>;
}) {
  const pool = state?.poolKey;
  const brands = pool ? brandsInPool(pool as PoolKey) : [];
  return (
    <div className="stack" style={{ marginTop: 18 }}>
      <p>Most people send $50. Pick a pool worth exactly the amount you chose. US only.</p>
      <div className="row">
        {POOLS.map((item) => (
          <button
            key={item.key}
            className="choice"
            type="button"
            data-testid={`pool-${item.key}`}
            aria-pressed={pool === item.key}
            onClick={() => {
              void onSave({ poolKey: item.key, exactBrandSlug: null });
              void fetch("/api/analytics", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ name: "pool_selected", props: { pool: item.key } }),
              });
            }}
          >
            {item.name}
            <br />
            <small>{item.key === "surprise" ? `any of ${BRANDS.length}` : item.blurb}</small>
          </button>
        ))}
      </div>
      {pool ? <p className="kicker">{brandsLeft} brands can be drawn</p> : null}
      {pool && pool !== "surprise" ? (
        <div className="stack">
          <p>Take any out before the draw.</p>
          <div className="row">
            {brands.map((brand) => {
              const excluded = state?.exclusions.includes(brand.slug) ?? false;
              return (
                <button
                  key={brand.slug}
                  className="choice"
                  type="button"
                  aria-pressed={excluded}
                  onClick={() => {
                    const current = state?.exclusions ?? [];
                    const exclusions = excluded ? current.filter((slug) => slug !== brand.slug) : [...current, brand.slug];
                    void onSave({ exclusions });
                  }}
                >
                  {excluded ? `Out · ${brand.displayName}` : brand.displayName}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <Link href="/send/pick">I know exactly what they want</Link>
    </div>
  );
}

function BrandWall({ state, onSave }: { state: DraftShape["state"] | undefined; onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  return (
    <div className="stack">
      <p>No swaps after you pay.</p>
      <div className="row">
        {BRANDS.map((brand) => (
          <button
            key={brand.slug}
            className="tile"
            type="button"
            aria-pressed={state?.exactBrandSlug === brand.slug}
            style={{ background: brand.tileBackground, color: brand.tileColor, border: state?.exactBrandSlug === brand.slug ? "3px solid #ff5a36" : "none" }}
            onClick={() => void onSave({ exactBrandSlug: brand.slug, poolKey: null })}
          >
            {brand.displayName}
          </button>
        ))}
      </div>
    </div>
  );
}

function Names({ state, onSave }: { state: DraftShape["state"] | undefined; onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  const [more, setMore] = useState(false);
  const occasions = more ? OCCASIONS : PRIMARY_OCCASIONS;
  return (
    <div className="stack">
      <label className="field">
        <span>Their first name</span>
        <input data-testid="recipient-name" value={state?.recipientFirstName ?? ""} onChange={(event) => void onSave({ recipientFirstName: event.target.value })} />
      </label>
      <label className="field">
        <span>Your name</span>
        <input data-testid="giver-name" value={state?.giverName ?? ""} onChange={(event) => void onSave({ giverName: event.target.value })} />
      </label>
      <div className="row">
        {occasions.map((item) => (
          <button key={item.key} className="choice" type="button" aria-pressed={state?.occasion === item.key} onClick={() => void onSave({ occasion: item.key })}>
            {item.label}
          </button>
        ))}
        <button className="btn-ghost" type="button" onClick={() => setMore((value) => !value)}>
          {more ? "Less" : "More"}
        </button>
      </div>
      <label className="field">
        <span>Your note · they see it before the scratch</span>
        <textarea data-testid="note" className="note" maxLength={140} rows={3} value={state?.note ?? ""} onChange={(event) => void onSave({ note: event.target.value })} />
      </label>
      <div className="row">
        {STARTER_NOTES.slice(0, 3).map((note) => (
          <button key={note} className="btn-ghost" type="button" onClick={() => void onSave({ note })}>
            {note}
          </button>
        ))}
      </div>
      <p className="kicker">{state?.note.length ?? 0}/140 · Your signature is the only handwriting they see.</p>
      <PhotoUpload />
    </div>
  );
}

function PhotoUpload() {
  const [label, setLabel] = useState("Photo optional");
  return (
    <label className="btn-ghost" style={{ display: "inline-block" }}>
      {label}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const body = new FormData();
          body.set("photo", file);
          body.set("purpose", "note");
          void fetch("/api/draft/photo", { method: "POST", body }).then((response) => {
            setLabel(response.ok ? "Photo added" : "Use a jpeg, png, or webp under 8MB");
          });
        }}
      />
    </label>
  );
}

function Extras({ state, onSave }: { state: DraftShape["state"] | undefined; onSave: (patch: Record<string, unknown>) => Promise<DraftShape> }) {
  const selected = new Set(state?.addons ?? []);
  function bundle(name: "classic" | "party" | "legend") {
    void onSave({ bundle: name });
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "bundle_selected", props: { bundle: name } }),
    });
  }
  return (
    <div className="stack">
      <p>Skip this and they still get the full scratch. Removing an extra never raises your price.</p>
      <article className="card">
        <p className="kicker">Recommended</p>
        <h2>Party · {formatDollars(BUNDLES.party.price)}</h2>
        <p>Sock fake-out, a song, and an announcer. Ready a few minutes after you pay.</p>
        <button className="btn" type="button" onClick={() => bundle("party")}>
          Add Party
        </button>
      </article>
      <article className="card">
        <h2>Legend · {formatDollars(state?.hasPetPhoto ? BUNDLES.legend.price : 3000)}</h2>
        <p>Everything in Party, plus a movie trailer and your pet hands it over. No pet photo? The pet part is hidden and Legend is $30.</p>
        <button className="choice" type="button" onClick={() => bundle("legend")}>
          Add Legend
        </button>
      </article>
      <article className="card">
        <h2>Classic · $0</h2>
        <button className="btn-ghost" type="button" onClick={() => bundle("classic")}>
          Just the scratch
        </button>
      </article>
      <div className="row">
        {(Object.keys(ADDONS) as AddonKey[]).map((key) => (
          <button
            key={key}
            className="choice"
            type="button"
            aria-pressed={selected.has(key)}
            onClick={() => {
              const next = selected.has(key) ? [...selected].filter((item) => item !== key) : [...selected, key];
              void onSave(key === "pet" ? { addons: next, hasPetPhoto: true, photoConsent: true } : { addons: next });
            }}
          >
            {ADDON_LABELS[key]} · {formatDollars(ADDONS[key])}
          </button>
        ))}
      </div>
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
  return (
    <div className="stack">
      <div className="row">
        {["now", "valentine", "birthday", "christmas", "hanukkah", "new_year"].map((name) => (
          <button key={name} className="choice" type="button" onClick={() => void preset(name)}>
            {name === "now" ? "Right away" : name}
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
      <p>You share the link. It stays sealed until that time.</p>
    </div>
  );
}

function Review({ state, price }: { state: DraftShape["state"] | undefined; price: PriceShape | null }) {
  const who = state?.recipientFirstName && state.giverName ? `${state.recipientFirstName}, from ${state.giverName}` : "Add names";
  return (
    <div className="stack">
      <p>
        {who}
        {state?.note ? " · note added" : ""} · <Link href="/send/who">Change</Link>
      </p>
      <p>
        Opens {state?.openAt ? "at the time you picked" : "right away, when they tap your link"} · <Link href="/send/when">Change</Link>
      </p>
      <p>You share the link. Text, email, or QR.</p>
      <p>
        Extras · {price?.bundleLabel ?? "None · Classic"} · <Link href="/send/extras">Add Party +$22</Link>
      </p>
      <div className="card">
        <p>
          {price ? formatDollars(price.giftCents) : "—"} gift card · {state?.exactBrandSlug ?? state?.poolKey ?? "pool not picked"}
        </p>
        <p>Scratch card & experience · {price ? formatDollars(price.feeCents) : "—"}</p>
        {price && price.addonCents > 0 ? <p>Extras · {formatDollars(price.addonCents)}</p> : null}
        <p>
          <strong>Total {price ? formatDollars(price.totalCents) : "—"}</strong>
        </p>
      </div>
      <p>Fully refundable until {state?.recipientFirstName || "they"} opens it.</p>
    </div>
  );
}

function PayBox({
  busy,
  price,
  checkout,
  email,
  onEmail,
  onPay,
  onConfirm,
}: {
  busy: boolean;
  price: PriceShape | null;
  checkout: CheckoutShape | null;
  email: string;
  onEmail: (value: string) => void;
  onPay: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="stack" style={{ marginTop: 16 }}>
      <label className="field">
        <span>Receipt email</span>
        <input data-testid="buyer-email" value={email} onChange={(event) => onEmail(event.target.value)} inputMode="email" autoComplete="email" />
      </label>
      {checkout?.mode === "stripe" && checkout.publishableKey ? (
        <StripePay publishableKey={checkout.publishableKey} clientSecret={checkout.clientSecret} />
      ) : null}
      {checkout?.mode === "mock" ? (
        <button className="btn" type="button" data-testid="mock-pay-confirm" disabled={busy} onClick={onConfirm}>
          Confirm mock payment {price ? formatDollars(price.totalCents) : ""}
        </button>
      ) : (
        <button className="btn" type="button" data-testid="pay" disabled={busy || !price || !email.includes("@")} onClick={onPay}>
          Pay {price ? formatDollars(price.totalCents) : ""}
        </button>
      )}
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
  const quoted = await postJson("/api/quote", { buyerEmail: email });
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
