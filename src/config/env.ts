export type NodeEnv = "development" | "test" | "production";

export interface AppEnv {
  nodeEnv: NodeEnv;
  dataDir: string;
  databaseUrl?: string;
  giftLinkBaseUrl?: string;
  codeEncryptionKey?: string;
  tokenHmacKey?: string;
  cronSecret?: string;
  allowTestHooks: boolean;
  allowLivePayments: boolean;
  stripeSecretKey?: string;
  stripePublishableKey?: string;
  stripeWebhookSecret?: string;
  paymentMode: "mock" | "stripe";
  reloadlyClientId?: string;
  reloadlyClientSecret?: string;
  reloadlySandbox: boolean;
  bitrefillApiKey?: string;
  bitrefillApiSecret?: string;
  bitrefillWebhookSecret?: string;
  supplierPrimary: "mock" | "reloadly";
  supplierFallback: "mock" | "bitrefill";
  falKey?: string;
  falLive: boolean;
  falWebhookSecret?: string;
  renderMode: "mock" | "live";
  renderMockDelayMs: number;
  spendCapFalCents: number;
  falPerJobCapCents: number;
  spendCapOtherCents: number;
  openaiApiKey?: string;
  resendApiKey?: string;
  resendFromEmail: string;
  resendWebhookSecret?: string;
  metaPixelId?: string;
  metaCapiToken?: string;
  adminEmails: string[];
  buyerDailyCapCents: number;
}

export type EnvSource = Record<string, string | undefined>;

function read(source: EnvSource, name: string): string | undefined {
  const value = source[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function flag(source: EnvSource, name: string): boolean {
  return read(source, name) === "1" || read(source, name) === "true";
}

function integer(source: EnvSource, name: string, fallback: number): number {
  const value = read(source, name);
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer`);
  }
  return parsed;
}

const LIVE_PREFIX = ["sk", "live", ""].join("_");

export function loadEnv(source: EnvSource): AppEnv {
  const nodeEnv = (read(source, "NODE_ENV") ?? "development") as NodeEnv;
  if (nodeEnv !== "development" && nodeEnv !== "test" && nodeEnv !== "production") {
    throw new Error("NODE_ENV must be development, test, or production");
  }
  const stripeSecretKey = read(source, "STRIPE_SECRET_KEY");
  const allowLivePayments = flag(source, "ALLOW_LIVE_PAYMENTS");
  if (stripeSecretKey?.startsWith(LIVE_PREFIX)) {
    if (nodeEnv !== "production" || !allowLivePayments) {
      throw new Error("Refusing a live Stripe secret key. Set ALLOW_LIVE_PAYMENTS=true in production to allow it.");
    }
  } else if (stripeSecretKey && !stripeSecretKey.startsWith("sk_test_")) {
    throw new Error("STRIPE_SECRET_KEY must be a test key or an explicitly allowed live key");
  }

  const supplierPrimary = read(source, "SUPPLIER_PRIMARY") ?? "mock";
  const supplierFallback = read(source, "SUPPLIER_FALLBACK") ?? "mock";
  if (supplierPrimary !== "mock" && supplierPrimary !== "reloadly") {
    throw new Error("SUPPLIER_PRIMARY must be mock or reloadly");
  }
  if (supplierFallback !== "mock" && supplierFallback !== "bitrefill") {
    throw new Error("SUPPLIER_FALLBACK must be mock or bitrefill");
  }
  const reloadlyClientId = read(source, "RELOADLY_CLIENT_ID");
  const reloadlyClientSecret = read(source, "RELOADLY_CLIENT_SECRET");
  const bitrefillApiKey = read(source, "BITREFILL_API_KEY");
  if (supplierPrimary === "reloadly" && (!reloadlyClientId || !reloadlyClientSecret)) {
    throw new Error("Reloadly is selected but credentials are missing. The adapter stays disabled.");
  }
  if (supplierFallback === "bitrefill" && !bitrefillApiKey) {
    throw new Error("Bitrefill is selected but credentials are missing. The adapter stays disabled.");
  }

  const falKey = read(source, "FAL_KEY");
  const falLive = flag(source, "FAL_LIVE") && Boolean(falKey);
  const renderRequested = read(source, "RENDER_MODE") ?? "mock";
  if (renderRequested !== "mock" && renderRequested !== "live") {
    throw new Error("RENDER_MODE must be mock or live");
  }
  const renderMode = renderRequested === "live" && falLive ? "live" : "mock";

  const adminEmails = (read(source, "ADMIN_EMAILS") ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0);

  return {
    nodeEnv,
    dataDir: read(source, "DATA_DIR") ?? ".data",
    databaseUrl: read(source, "DATABASE_URL"),
    giftLinkBaseUrl: read(source, "GIFT_LINK_BASE_URL"),
    codeEncryptionKey: read(source, "CODE_ENCRYPTION_KEY"),
    tokenHmacKey: read(source, "TOKEN_HMAC_KEY"),
    cronSecret: read(source, "CRON_SECRET"),
    allowTestHooks: flag(source, "ALLOW_TEST_HOOKS"),
    allowLivePayments,
    stripeSecretKey,
    stripePublishableKey: read(source, "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"),
    stripeWebhookSecret: read(source, "STRIPE_WEBHOOK_SECRET"),
    paymentMode: stripeSecretKey ? "stripe" : "mock",
    reloadlyClientId,
    reloadlyClientSecret,
    reloadlySandbox: read(source, "RELOADLY_SANDBOX") !== "false",
    bitrefillApiKey,
    bitrefillApiSecret: read(source, "BITREFILL_API_SECRET"),
    bitrefillWebhookSecret: read(source, "BITREFILL_WEBHOOK_SECRET"),
    supplierPrimary,
    supplierFallback,
    falKey,
    falLive,
    falWebhookSecret: read(source, "FAL_WEBHOOK_SECRET"),
    renderMode,
    renderMockDelayMs: integer(source, "RENDER_MOCK_DELAY_MS", 0),
    spendCapFalCents: integer(source, "SPEND_CAP_FAL_CENTS", 2500),
    falPerJobCapCents: integer(source, "FAL_PER_JOB_CAP_CENTS", 200),
    spendCapOtherCents: integer(source, "SPEND_CAP_OTHER_CENTS", 0),
    openaiApiKey: read(source, "OPENAI_API_KEY"),
    resendApiKey: read(source, "RESEND_API_KEY"),
    resendFromEmail: read(source, "RESEND_FROM_EMAIL") ?? "Scratch Gift <gifts@scratch.link>",
    resendWebhookSecret: read(source, "RESEND_WEBHOOK_SECRET"),
    metaPixelId: read(source, "META_PIXEL_ID"),
    metaCapiToken: read(source, "META_CAPI_TOKEN"),
    adminEmails,
    buyerDailyCapCents: integer(source, "BUYER_DAILY_CAP_CENTS", 30_000),
  };
}

let cached: AppEnv | undefined;
let cachedSource: EnvSource | undefined;

export function getEnv(source: EnvSource = process.env): AppEnv {
  if (cached && source === cachedSource) return cached;
  const env = loadEnv(source);
  if (source === process.env) {
    cached = env;
    cachedSource = source;
  }
  return env;
}

export function resetEnvForTests(): void {
  cached = undefined;
  cachedSource = undefined;
}
