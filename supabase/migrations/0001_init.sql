-- Scratch Gift v1. Server-only. RLS is enabled with no policies (deny-all for roles that do not bypass RLS).

create table drafts (
  id uuid primary key,
  anon_id text not null,
  state jsonb not null,
  quote_id uuid,
  utm jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table quotes (
  id uuid primary key,
  draft_id uuid not null references drafts (id),
  lines jsonb not null,
  total_cents integer not null,
  price_version text not null,
  hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key,
  quote_id uuid not null unique references quotes (id),
  buyer_email text not null,
  buyer_name text not null,
  status text not null check (status in ('pending_payment', 'paid', 'partially_refunded', 'refunded', 'failed')),
  total_cents integer not null,
  payment_provider text not null check (payment_provider in ('stripe', 'mock')),
  payment_ref text,
  payment_client_secret text,
  analytics_event_id text,
  risk_level text,
  buyer_device_hash text,
  utm jsonb not null default '{}'::jsonb,
  referral_code_used text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index orders_payment_ref_unique on orders (payment_ref) where payment_ref is not null;

create table order_items (
  id uuid primary key,
  order_id uuid not null references orders (id),
  kind text not null check (kind in ('gift_value', 'fee', 'addon', 'bundle')),
  addon_key text,
  label text not null default '',
  amount_cents integer not null,
  status text not null check (status in ('active', 'refunded')),
  refunded_cents integer not null default 0,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table catalog_brands (
  id uuid primary key,
  slug text not null unique,
  display_name text not null,
  pools text[] not null,
  enabled boolean not null default true,
  min_amount integer,
  max_amount integer,
  allowed_amounts integer[] not null,
  how_to_template text not null,
  text_tile_style jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table catalog_products (
  id uuid primary key,
  brand_id uuid not null references catalog_brands (id),
  supplier text not null check (supplier in ('reloadly', 'bitrefill', 'mock')),
  supplier_product_ref text not null,
  country text not null default 'US',
  denominations jsonb not null,
  in_stock boolean not null default true,
  cost_bps_over_face integer not null default 0,
  refreshed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (supplier, supplier_product_ref)
);

create table gifts (
  id uuid primary key,
  order_id uuid not null references orders (id),
  status text not null check (status in (
    'paid', 'risk_hold', 'scheduled', 'ready', 'delivered', 'opened',
    'revealed', 'claiming', 'claimed', 'failed', 'refunded', 'revoked'
  )),
  giver_name text not null,
  recipient_first_name text not null,
  occasion text not null,
  amount_cents integer not null,
  fee_cents integer not null,
  pool_key text,
  exact_brand_id uuid references catalog_brands (id),
  exclusions text[] not null default '{}',
  locked_brand_id uuid references catalog_brands (id),
  locked_product_refs jsonb not null default '{}'::jsonb,
  note_text text,
  note_video_asset_id uuid,
  card_art_asset_id uuid,
  open_at timestamptz,
  recipient_tz text not null default 'America/Los_Angeles',
  delivery_mode text not null check (delivery_mode in ('giver_shares', 'email_at_time')),
  recipient_email text,
  camera_prompted boolean not null default false,
  peek_enabled boolean not null default false,
  opened_at timestamptz,
  revealed_at timestamptz,
  claimed_at timestamptz,
  risk_hold_until timestamptz,
  remind_next_year boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table gift_tokens (
  id uuid primary key,
  gift_id uuid not null references gifts (id),
  kind text not null check (kind in ('gift', 'manage', 'reaction', 'replay', 'handoff')),
  token_hash text not null unique,
  revoked_at timestamptz,
  expires_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table gift_devices (
  id uuid primary key,
  gift_id uuid not null unique references gifts (id),
  device_hash text not null,
  bound_at timestamptz not null default now(),
  ua_summary text,
  ip_prefix text
);

create table gift_events (
  id uuid primary key,
  gift_id uuid not null references gifts (id),
  from_status text,
  to_status text not null,
  actor text not null check (actor in ('system', 'giver', 'recipient', 'admin', 'stripe', 'supplier')),
  reason text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table addons (
  id uuid primary key,
  gift_id uuid not null references gifts (id),
  key text not null check (key in ('fake_out', 'song', 'announcer', 'trailer', 'pet')),
  status text not null check (status in ('not_started', 'rendering', 'ready', 'failed_refunded', 'skipped')),
  inputs jsonb not null default '{}'::jsonb,
  output_asset_id uuid,
  preview_viewed_at timestamptz,
  rerolls_used integer not null default 0,
  price_cents integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gift_id, key)
);

create table render_jobs (
  id uuid primary key,
  addon_id uuid references addons (id),
  gift_id uuid references gifts (id),
  kind text not null check (kind in ('llm', 'tts', 'music', 'video', 'composite', 'qa', 'card_art', 'joke')),
  provider text not null,
  model text,
  attempt integer not null default 1,
  status text not null check (status in ('queued', 'submitted', 'processing', 'qa', 'succeeded', 'failed', 'canceled')),
  provider_request_id text,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  error jsonb,
  est_cost_cents integer not null default 0,
  run_after timestamptz not null default now(),
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index render_jobs_due_idx on render_jobs (run_after, created_at);

create table spend_ledger (
  id uuid primary key,
  provider text not null,
  model text,
  job_id uuid,
  est_cents integer not null,
  actual_cents integer,
  status text not null check (status in ('reserved', 'committed', 'released')),
  mode text not null check (mode in ('live', 'mock')),
  created_at timestamptz not null default now()
);

create table assets (
  id uuid primary key,
  gift_id uuid references gifts (id),
  kind text not null,
  bucket text not null,
  path text not null,
  mime text not null,
  bytes integer not null default 0,
  duration_ms integer,
  sha256 text,
  moderation jsonb,
  expires_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table claims (
  id uuid primary key,
  gift_id uuid not null unique references gifts (id),
  status text not null check (status in ('started', 'pending', 'succeeded', 'failed', 'manual')),
  claim_key text not null unique,
  brand_id uuid references catalog_brands (id),
  attempts jsonb not null default '[]'::jsonb,
  card_ciphertext text,
  card_key_version integer,
  card_last4 text,
  card_is_mock boolean not null default false,
  supplier_used text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table supplier_orders (
  id uuid primary key,
  claim_id uuid not null references claims (id),
  supplier text not null,
  idempotency_key text not null,
  request_hash text,
  status text not null check (status in ('intent', 'submitted', 'pending', 'succeeded', 'failed')),
  supplier_order_ref text,
  cost_cents integer,
  error jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (claim_id, supplier)
);

create table reactions (
  id uuid primary key,
  gift_id uuid not null references gifts (id),
  raw_asset_id uuid,
  stage_asset_id uuid,
  export_asset_id uuid,
  replay_asset_id uuid,
  status text not null check (status in ('uploaded', 'composing', 'ready', 'sent', 'deleted')),
  show_amount boolean not null default false,
  sent_at timestamptz,
  delete_after timestamptz,
  note_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table email_outbox (
  id uuid primary key,
  to_email text not null,
  template text not null,
  gift_id uuid,
  dedupe_key text not null unique,
  send_at timestamptz not null default now(),
  status text not null check (status in ('queued', 'sent', 'failed', 'suppressed')),
  provider_id text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table email_suppressions (
  email text primary key,
  reason text not null,
  created_at timestamptz not null default now()
);

create table analytics_events (
  id uuid primary key,
  event_id text not null unique,
  name text not null,
  session_id text,
  gift_id uuid,
  order_id uuid,
  props jsonb not null default '{}'::jsonb,
  utm jsonb not null default '{}'::jsonb,
  sent_to_meta_at timestamptz,
  meta_status text,
  created_at timestamptz not null default now()
);

create table referral_codes (
  id uuid primary key,
  code text not null unique,
  gift_id uuid references gifts (id),
  credit_cents integer,
  uses integer not null default 0,
  created_at timestamptz not null default now()
);

create table reminders (
  id uuid primary key,
  gift_id uuid references gifts (id),
  email text not null,
  kind text not null,
  remind_at timestamptz not null,
  status text not null check (status in ('queued', 'sent', 'canceled')),
  created_at timestamptz not null default now()
);

create table refunds (
  id uuid primary key,
  order_id uuid not null references orders (id),
  order_item_id uuid references order_items (id),
  amount_cents integer not null,
  reason text not null,
  stripe_refund_id text,
  idempotency_key text not null unique,
  status text not null check (status in ('succeeded', 'pending', 'failed')),
  created_at timestamptz not null default now()
);

create table ledger_entries (
  id uuid primary key,
  order_id uuid references orders (id),
  gift_id uuid references gifts (id),
  kind text not null check (kind in ('gift_value_held', 'fee_revenue', 'addon_revenue', 'card_cost', 'refund')),
  amount_cents integer not null,
  created_at timestamptz not null default now()
);

create table admin_alerts (
  id uuid primary key,
  kind text not null check (kind in (
    'claim_failed', 'low_balance', 'spend_cap_hit', 'render_failed', 'risk_flag', 'reconcile_diff'
  )),
  gift_id uuid,
  payload jsonb not null default '{}'::jsonb,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null,
  primary key (key, window_start)
);

create table jokes (
  id uuid primary key,
  text text not null unique,
  tone text not null default 'gag',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table config_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table processed_events (
  id text primary key,
  provider text not null,
  received_at timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger drafts_updated before update on drafts for each row execute function set_updated_at();
create trigger orders_updated before update on orders for each row execute function set_updated_at();
create trigger order_items_updated before update on order_items for each row execute function set_updated_at();
create trigger gifts_updated before update on gifts for each row execute function set_updated_at();
create trigger addons_updated before update on addons for each row execute function set_updated_at();
create trigger render_jobs_updated before update on render_jobs for each row execute function set_updated_at();
create trigger claims_updated before update on claims for each row execute function set_updated_at();
create trigger supplier_orders_updated before update on supplier_orders for each row execute function set_updated_at();
create trigger catalog_brands_updated before update on catalog_brands for each row execute function set_updated_at();
create trigger catalog_products_updated before update on catalog_products for each row execute function set_updated_at();

alter table drafts enable row level security;
alter table quotes enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table gifts enable row level security;
alter table gift_tokens enable row level security;
alter table gift_devices enable row level security;
alter table gift_events enable row level security;
alter table addons enable row level security;
alter table render_jobs enable row level security;
alter table spend_ledger enable row level security;
alter table assets enable row level security;
alter table catalog_brands enable row level security;
alter table catalog_products enable row level security;
alter table claims enable row level security;
alter table supplier_orders enable row level security;
alter table reactions enable row level security;
alter table email_outbox enable row level security;
alter table email_suppressions enable row level security;
alter table analytics_events enable row level security;
alter table referral_codes enable row level security;
alter table reminders enable row level security;
alter table refunds enable row level security;
alter table ledger_entries enable row level security;
alter table admin_alerts enable row level security;
alter table rate_limits enable row level security;
alter table jokes enable row level security;
alter table config_kv enable row level security;
alter table processed_events enable row level security;
