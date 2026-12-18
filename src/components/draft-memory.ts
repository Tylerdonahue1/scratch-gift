const STORAGE_KEY = "sg_draft_state";
export const DRAFT_STORAGE_VERSION = 2;

const POOLS = new Set(["surprise", "foodie", "treat", "gamer", "home", "out"]);
const ADDON_KEYS = ["fake_out", "song", "announcer", "trailer", "pet"];

export interface RememberedDraft {
  amountCents?: number | null;
  recipientFirstName?: string;
  giverName?: string;
  occasion?: string;
  note?: string;
  poolKey?: string | null;
  exactBrandSlug?: string | null;
  exclusions?: string[];
  addons?: string[];
  hasPetPhoto?: boolean;
  photoConsent?: boolean;
  buyerEmail?: string | null;
  openAt?: string | null;
  recipientTz?: string;
  petName?: string;
  songFacts?: string[];
  songStyle?: string;
  announcerPronounce?: string;
  hypeLine?: string;
  trailerStyle?: string;
  favoriteMovie?: string;
}

export function draftHasProgress(state: RememberedDraft | null | undefined): boolean {
  if (!state) return false;
  return Boolean(
    state.amountCents ||
      state.poolKey ||
      state.exactBrandSlug ||
      state.recipientFirstName ||
      state.giverName ||
      state.note ||
      state.buyerEmail ||
      (state.addons && state.addons.length > 0),
  );
}

/** Drop unversioned or partial drafts so an old phone cache cannot lock the form. */
export function readStoredDraft(raw: string | null): RememberedDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const envelope = parsed as { version?: unknown; state?: unknown };
    if (envelope.version !== DRAFT_STORAGE_VERSION || !envelope.state || typeof envelope.state !== "object") return null;
    return sanitizeDraft(envelope.state as RememberedDraft);
  } catch {
    return null;
  }
}

export function sanitizeDraft(state: RememberedDraft): RememberedDraft {
  const amount = state.amountCents;
  const amountCents = amount === 2500 || amount === 5000 || amount === 10000 ? amount : null;
  const poolKey = state.poolKey && POOLS.has(state.poolKey) ? state.poolKey : null;
  const addons = (state.addons ?? []).filter((key) => ADDON_KEYS.includes(key));
  return { ...state, amountCents, poolKey, addons };
}

function readStore(store: Storage): RememberedDraft | null {
  const raw = store.getItem(STORAGE_KEY);
  const parsed = readStoredDraft(raw);
  if (raw && !parsed) store.removeItem(STORAGE_KEY);
  return parsed;
}

export function rememberDraft(state: RememberedDraft): void {
  const payload = JSON.stringify({ version: DRAFT_STORAGE_VERSION, state: sanitizeDraft(state) });
  try {
    sessionStorage.setItem(STORAGE_KEY, payload);
  } catch {
    // Private mode can block storage. The server copy still exists when it can.
  }
  try {
    localStorage.setItem(STORAGE_KEY, payload);
  } catch {
    // Same as session storage. A failed write must not break the form.
  }
}

export function recallDraft(): RememberedDraft | null {
  try {
    return readStore(sessionStorage) ?? readStore(localStorage);
  } catch {
    return null;
  }
}
