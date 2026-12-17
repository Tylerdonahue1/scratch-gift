const STORAGE_KEY = "sg_draft_state";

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

export function rememberDraft(state: RememberedDraft): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode can block storage. The server copy still exists when it can.
  }
}

export function recallDraft(): RememberedDraft | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RememberedDraft;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}
