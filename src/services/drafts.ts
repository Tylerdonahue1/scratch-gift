import { BRANDS, OCCASIONS, type PoolKey } from "@/config/catalog";
import { ADDON_KEYS, isGiftCents, type AddonKey, type GiftCents } from "@/config/pricing";
import { getEnv } from "@/config/env";
import { moderateText } from "@/adapters/moderation";
import type { MockScenario } from "@/adapters/types";
import { configFlag } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { uuidv7 } from "@/domain/ids";
import { addonsForBundle, priceSelection, quoteHash, withinBuyerCap, type PricedSelection } from "@/domain/pricing";
import { isValidZone } from "@/domain/schedule";
import { countEligible } from "@/services/brand-lock";
import { ServiceError } from "@/services/errors";
import { asObject } from "@/services/json";

export interface DraftState {
  amountCents: GiftCents | null;
  recipientFirstName: string;
  giverName: string;
  occasion: string;
  note: string;
  poolKey: string | null;
  exactBrandSlug: string | null;
  exclusions: string[];
  addons: AddonKey[];
  hasPetPhoto: boolean;
  photoConsent: boolean;
  petName: string;
  songFacts: string[];
  songStyle: string;
  announcerPronounce: string;
  hypeLine: string;
  trailerStyle: string;
  favoriteMovie: string;
  deliveryMode: "giver_shares" | "email_at_time";
  openAt: string | null;
  recipientTz: string;
  recipientEmail: string | null;
  buyerEmail: string | null;
  remindNextYear: boolean;
  utm: Record<string, string>;
  drillSupplier?: MockScenario;
  drillRender?: "ok" | "fail_primary" | "fail_all" | "bad_qa";
}

export interface DraftPatch {
  amountCents?: GiftCents | null;
  recipientFirstName?: string;
  giverName?: string;
  occasion?: string;
  note?: string;
  poolKey?: string | null;
  exactBrandSlug?: string | null;
  exclusions?: string[];
  addons?: string[];
  bundle?: "classic" | "party" | "legend";
  hasPetPhoto?: boolean;
  photoConsent?: boolean;
  petName?: string;
  songFacts?: string[];
  songStyle?: string;
  announcerPronounce?: string;
  hypeLine?: string;
  trailerStyle?: string;
  favoriteMovie?: string;
  deliveryMode?: "giver_shares" | "email_at_time";
  openAt?: string | null;
  recipientTz?: string;
  recipientEmail?: string | null;
  buyerEmail?: string | null;
  remindNextYear?: boolean;
  utm?: Record<string, string>;
  drillSupplier?: MockScenario;
  drillRender?: DraftState["drillRender"];
}

export interface DraftView {
  id: string;
  state: DraftState;
  price: PricedSelection | null;
  brandsLeft: number;
  error: string | null;
}

export interface QuoteSnapshot {
  price: PricedSelection;
  state: DraftState;
}

const POOL_KEYS = new Set(["surprise", "foodie", "treat", "gamer", "home", "out"]);
const OCCASION_KEYS = new Set(OCCASIONS.map((item) => item.key));
const SLUGS = new Set(BRANDS.map((brand) => brand.slug));
const DRILLS = new Set<MockScenario>(["ok", "slow", "primary_fails", "both_fail", "out_of_stock", "duplicate_submit", "timeout_then_success"]);
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "referral"];

export function emptyDraft(): DraftState {
  return {
    amountCents: null,
    recipientFirstName: "",
    giverName: "",
    occasion: "just_because",
    note: "",
    poolKey: null,
    exactBrandSlug: null,
    exclusions: [],
    addons: [],
    hasPetPhoto: false,
    photoConsent: false,
    petName: "",
    songFacts: [],
    songStyle: "",
    announcerPronounce: "",
    hypeLine: "",
    trailerStyle: "",
    favoriteMovie: "",
    deliveryMode: "giver_shares",
    openAt: null,
    recipientTz: "America/Los_Angeles",
    recipientEmail: null,
    buyerEmail: null,
    remindNextYear: false,
    utm: {},
  };
}

export function cleanName(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (trimmed.length < 1 || trimmed.length > 40) return null;
  if (!/^[\p{L}][\p{L}\s'.-]*$/u.test(trimmed)) return null;
  return trimmed;
}

export function isEmail(value: string | null | undefined): boolean {
  return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function parseDraftState(value: unknown): DraftState {
  const record = asObject(value);
  const base = emptyDraft();
  const amount = record.amountCents;
  if (amount === 2500 || amount === 5000 || amount === 10000) base.amountCents = amount;
  if (typeof record.recipientFirstName === "string") base.recipientFirstName = record.recipientFirstName;
  if (typeof record.giverName === "string") base.giverName = record.giverName;
  if (typeof record.occasion === "string") base.occasion = record.occasion;
  if (typeof record.note === "string") base.note = record.note;
  if (typeof record.poolKey === "string" || record.poolKey === null) base.poolKey = (record.poolKey as string | null) ?? null;
  if (typeof record.exactBrandSlug === "string" || record.exactBrandSlug === null) {
    base.exactBrandSlug = (record.exactBrandSlug as string | null) ?? null;
  }
  base.exclusions = stringList(record.exclusions);
  base.addons = stringList(record.addons).filter((key): key is AddonKey => (ADDON_KEYS as readonly string[]).includes(key));
  base.hasPetPhoto = record.hasPetPhoto === true;
  base.photoConsent = record.photoConsent === true;
  if (typeof record.petName === "string") base.petName = record.petName;
  base.songFacts = stringList(record.songFacts);
  if (typeof record.songStyle === "string") base.songStyle = record.songStyle;
  if (typeof record.announcerPronounce === "string") base.announcerPronounce = record.announcerPronounce;
  if (typeof record.hypeLine === "string") base.hypeLine = record.hypeLine;
  if (typeof record.trailerStyle === "string") base.trailerStyle = record.trailerStyle;
  if (typeof record.favoriteMovie === "string") base.favoriteMovie = record.favoriteMovie;
  if (record.deliveryMode === "email_at_time") base.deliveryMode = "email_at_time";
  if (typeof record.openAt === "string" || record.openAt === null) base.openAt = (record.openAt as string | null) ?? null;
  if (typeof record.recipientTz === "string") base.recipientTz = record.recipientTz;
  if (typeof record.recipientEmail === "string") base.recipientEmail = record.recipientEmail;
  if (typeof record.buyerEmail === "string") base.buyerEmail = record.buyerEmail;
  base.remindNextYear = record.remindNextYear === true;
  const utm = asObject(record.utm);
  for (const key of UTM_KEYS) {
    const field = utm[key];
    if (typeof field === "string") base.utm[key] = field;
  }
  if (typeof record.drillSupplier === "string" && DRILLS.has(record.drillSupplier as MockScenario)) {
    base.drillSupplier = record.drillSupplier as MockScenario;
  }
  if (record.drillRender === "ok" || record.drillRender === "fail_primary" || record.drillRender === "fail_all" || record.drillRender === "bad_qa") {
    base.drillRender = record.drillRender;
  }
  return base;
}

export function priceFor(state: DraftState): PricedSelection | null {
  if (!state.amountCents || !isGiftCents(state.amountCents)) return null;
  return priceSelection(state.amountCents, state.addons);
}

function viewOf(id: string, state: DraftState, error: string | null): DraftView {
  const pool = state.exactBrandSlug ? null : state.poolKey;
  return {
    id,
    state,
    price: priceFor(state),
    brandsLeft: state.exactBrandSlug ? (state.amountCents ? 1 : 0) : countEligible(pool, state.amountCents, state.exclusions),
    error,
  };
}

function textsOk(values: string[]): boolean {
  return values.every((value) => value.length === 0 || moderateText(value).allowed);
}

export function applyPatch(state: DraftState, patch: DraftPatch, hooks: boolean): { state: DraftState; error: string | null } {
  const next: DraftState = {
    ...state,
    exclusions: [...state.exclusions],
    addons: [...state.addons],
    songFacts: [...state.songFacts],
    utm: { ...state.utm },
  };
  if (patch.amountCents !== undefined) {
    if (patch.amountCents !== null && !isGiftCents(patch.amountCents)) return { state, error: "bad_amount" };
    next.amountCents = patch.amountCents;
  }
  if (patch.recipientFirstName !== undefined) next.recipientFirstName = patch.recipientFirstName.trim().slice(0, 40);
  if (patch.giverName !== undefined) next.giverName = patch.giverName.trim().slice(0, 40);
  if (patch.occasion !== undefined) {
    if (!OCCASION_KEYS.has(patch.occasion as (typeof OCCASIONS)[number]["key"])) return { state, error: "bad_occasion" };
    next.occasion = patch.occasion;
  }
  if (patch.note !== undefined) {
    const note = patch.note.trim();
    if (note.length > 140) return { state, error: "note_too_long" };
    if (!moderateText(note).allowed) return { state, error: "note_blocked" };
    next.note = note;
  }
  if (patch.poolKey !== undefined) {
    if (patch.poolKey !== null && !POOL_KEYS.has(patch.poolKey)) return { state, error: "bad_pool" };
    next.poolKey = patch.poolKey;
    if (patch.poolKey) next.exactBrandSlug = null;
  }
  if (patch.exactBrandSlug !== undefined) {
    if (patch.exactBrandSlug !== null && !SLUGS.has(patch.exactBrandSlug)) return { state, error: "bad_brand" };
    next.exactBrandSlug = patch.exactBrandSlug;
    if (patch.exactBrandSlug) next.poolKey = null;
  }
  if (patch.exclusions) next.exclusions = patch.exclusions.filter((slug) => SLUGS.has(slug));
  if (patch.hasPetPhoto !== undefined) next.hasPetPhoto = patch.hasPetPhoto;
  if (patch.photoConsent !== undefined) next.photoConsent = patch.photoConsent;
  if (patch.bundle) next.addons = addonsForBundle(patch.bundle, next.hasPetPhoto);
  else if (patch.addons) next.addons = ADDON_KEYS.filter((key) => patch.addons?.includes(key));
  if (!next.hasPetPhoto) next.addons = next.addons.filter((key) => key !== "pet");
  const personal = [patch.petName, patch.songStyle, patch.announcerPronounce, patch.hypeLine, patch.trailerStyle, patch.favoriteMovie, ...(patch.songFacts ?? [])].filter(
    (item): item is string => typeof item === "string",
  );
  if (!textsOk(personal)) return { state, error: "note_blocked" };
  if (patch.petName !== undefined) next.petName = patch.petName.trim().slice(0, 40);
  if (patch.songStyle !== undefined) next.songStyle = patch.songStyle.trim().slice(0, 80);
  if (patch.announcerPronounce !== undefined) next.announcerPronounce = patch.announcerPronounce.trim().slice(0, 80);
  if (patch.hypeLine !== undefined) next.hypeLine = patch.hypeLine.trim().slice(0, 80);
  if (patch.trailerStyle !== undefined) next.trailerStyle = patch.trailerStyle.trim().slice(0, 40);
  if (patch.favoriteMovie !== undefined) next.favoriteMovie = patch.favoriteMovie.trim().slice(0, 80);
  if (patch.songFacts) next.songFacts = patch.songFacts.map((fact) => fact.trim().slice(0, 80)).slice(0, 5);
  if (patch.deliveryMode) next.deliveryMode = patch.deliveryMode;
  if (patch.openAt !== undefined) next.openAt = patch.openAt;
  if (patch.recipientTz && isValidZone(patch.recipientTz)) next.recipientTz = patch.recipientTz;
  if (patch.recipientEmail !== undefined) next.recipientEmail = patch.recipientEmail?.trim().toLowerCase() || null;
  if (patch.buyerEmail !== undefined) next.buyerEmail = patch.buyerEmail?.trim().toLowerCase() || null;
  next.remindNextYear = Boolean(patch.remindNextYear ?? next.remindNextYear) && next.occasion === "birthday";
  if (patch.utm) {
    for (const key of UTM_KEYS) {
      const value = patch.utm[key];
      if (typeof value === "string" && value.length > 0 && value.length <= 80) next.utm[key] = value;
    }
  }
  if (!hooks) {
    delete next.drillSupplier;
    delete next.drillRender;
  } else {
    if (patch.drillSupplier && DRILLS.has(patch.drillSupplier)) next.drillSupplier = patch.drillSupplier;
    if (patch.drillRender) next.drillRender = patch.drillRender;
  }
  return { state: next, error: null };
}

export function validateDraft(state: DraftState, now: Date): string | null {
  if (!state.amountCents) return "choose_amount";
  if (!state.poolKey && !state.exactBrandSlug) return "choose_pool";
  if (!cleanName(state.recipientFirstName) || !cleanName(state.giverName)) return "need_name";
  if (state.note && !moderateText(state.note).allowed) return "note_blocked";
  if (!textsOk([state.petName, state.songStyle, state.announcerPronounce, state.hypeLine, state.trailerStyle, state.favoriteMovie, ...state.songFacts])) return "note_blocked";
  if (state.addons.includes("pet") && !state.hasPetPhoto) return "need_pet_photo";
  if (state.addons.includes("pet") && !state.photoConsent) return "need_consent";
  if (state.deliveryMode === "email_at_time" && !isEmail(state.recipientEmail)) return "need_email";
  if (state.openAt) {
    const instant = new Date(state.openAt);
    if (Number.isNaN(instant.getTime())) return "bad_time";
    if (instant.getTime() <= now.getTime()) return "past_time";
  }
  const left = state.exactBrandSlug ? 1 : countEligible(state.poolKey, state.amountCents, state.exclusions);
  if (left < 1) return "no_brands";
  return null;
}

interface DraftRow {
  id: string;
  anon_id: string;
  state: unknown;
  expires_at: Date | string;
  quote_id: string | null;
}

async function readDraft(sql: Sql, draftId: string): Promise<DraftRow | null> {
  const rows = await sql.query<DraftRow>("select id, anon_id, state, expires_at, quote_id from drafts where id = $1", [draftId]);
  return rows[0] ?? null;
}

export async function loadOwnedDraft(sql: Sql, anonId: string, draftId: string | null, now: Date): Promise<DraftView | null> {
  if (!draftId) return null;
  const row = await readDraft(sql, draftId);
  if (!row || row.anon_id !== anonId || new Date(row.expires_at).getTime() <= now.getTime()) return null;
  return viewOf(row.id, parseDraftState(row.state), null);
}

export async function loadOrCreateDraft(sql: Sql, anonId: string, draftId: string | null, now: Date): Promise<DraftView> {
  if (draftId) {
    const row = await readDraft(sql, draftId);
    if (row && row.anon_id === anonId && new Date(row.expires_at).getTime() > now.getTime()) {
      return viewOf(row.id, parseDraftState(row.state), null);
    }
  }
  const id = uuidv7();
  const state = emptyDraft();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  await sql.query("insert into drafts (id, anon_id, state, expires_at) values ($1, $2, $3::jsonb, $4)", [
    id,
    anonId,
    JSON.stringify(state),
    expires,
  ]);
  return viewOf(id, state, null);
}

export async function saveDraft(sql: Sql, draftId: string, patch: DraftPatch): Promise<DraftView> {
  const row = await readDraft(sql, draftId);
  if (!row) throw new ServiceError("not_found");
  const current = parseDraftState(row.state);
  const applied = applyPatch(current, patch, getEnv().allowTestHooks);
  if (applied.error) return viewOf(row.id, current, applied.error);
  if (JSON.stringify(applied.state) === JSON.stringify(current)) return viewOf(row.id, current, null);
  await sql.query("update drafts set state = $2::jsonb, quote_id = null where id = $1", [draftId, JSON.stringify(applied.state)]);
  return viewOf(draftId, applied.state, null);
}

async function spentSince(sql: Sql, email: string, now: Date): Promise<number> {
  const rows = await sql.query<{ spent: string }>(
    `select coalesce(sum(total_cents), 0)::text as spent
     from orders
     where lower(buyer_email) = lower($1)
       and status in ('paid', 'partially_refunded')
       and created_at > $2::timestamptz - interval '24 hours'`,
    [email, now],
  );
  return Number(rows[0]?.spent ?? 0);
}

export async function quoteDraft(
  sql: Sql,
  draftId: string,
  buyerEmail: string | null,
  now: Date,
): Promise<{ ok: true; quoteId: string; price: PricedSelection; hash: string } | { ok: false; error: string; draft: DraftView }> {
  if (await configFlag(sql, "pause_orders")) {
    const row = await readDraft(sql, draftId);
    const state = row ? parseDraftState(row.state) : emptyDraft();
    return { ok: false, error: "paused", draft: viewOf(draftId, state, "paused") };
  }
  const row = await readDraft(sql, draftId);
  if (!row) throw new ServiceError("not_found");
  let state = parseDraftState(row.state);
  if (buyerEmail) state = { ...state, buyerEmail: buyerEmail.trim().toLowerCase() };
  const problem = validateDraft(state, now);
  if (problem) return { ok: false, error: problem, draft: viewOf(draftId, state, problem) };
  const recipient = cleanName(state.recipientFirstName);
  const giver = cleanName(state.giverName);
  if (!recipient || !giver) return { ok: false, error: "need_name", draft: viewOf(draftId, state, "need_name") };
  state = { ...state, recipientFirstName: recipient, giverName: giver, remindNextYear: state.remindNextYear && state.occasion === "birthday" };
  const price = priceFor(state);
  if (!price) return { ok: false, error: "choose_amount", draft: viewOf(draftId, state, "choose_amount") };
  if (state.buyerEmail && isEmail(state.buyerEmail)) {
    const spent = await spentSince(sql, state.buyerEmail, now);
    if (!withinBuyerCap(spent, price.totalCents, getEnv().buyerDailyCapCents)) {
      return { ok: false, error: "over_cap", draft: viewOf(draftId, state, "over_cap") };
    }
  }
  const quoteId = uuidv7();
  const hash = quoteHash(price);
  const snapshot: QuoteSnapshot = { price, state };
  const expires = new Date(now.getTime() + 30 * 60 * 1000);
  await sql.query("update drafts set state = $2::jsonb where id = $1", [draftId, JSON.stringify(state)]);
  await sql.query(
    `insert into quotes (id, draft_id, lines, total_cents, price_version, hash, expires_at)
     values ($1, $2, $3::jsonb, $4, $5, $6, $7)`,
    [quoteId, draftId, JSON.stringify(snapshot), price.totalCents, price.priceVersion, hash, expires],
  );
  await sql.query("update drafts set quote_id = $2 where id = $1", [draftId, quoteId]);
  return { ok: true, quoteId, price, hash };
}

export async function readQuote(sql: Sql, quoteId: string): Promise<{ id: string; draftId: string; snapshot: QuoteSnapshot; expiresAt: Date } | null> {
  const rows = await sql.query<{ id: string; draft_id: string; lines: unknown; expires_at: Date | string }>(
    "select id, draft_id, lines, expires_at from quotes where id = $1",
    [quoteId],
  );
  const row = rows[0];
  if (!row) return null;
  const lines = asObject(row.lines);
  const price = asObject(lines.price);
  const state = parseDraftState(lines.state);
  if (typeof price.totalCents !== "number") return null;
  return {
    id: row.id,
    draftId: row.draft_id,
    snapshot: { price: price as unknown as PricedSelection, state },
    expiresAt: new Date(row.expires_at),
  };
}

export function poolKeyOf(value: string | null): PoolKey | null {
  if (value && POOL_KEYS.has(value)) return value as PoolKey;
  return null;
}
