import { createHash } from "node:crypto";
import type { AddonKey } from "@/config/pricing";
import { ADDON_LABELS } from "@/config/pricing";
import { getEnv } from "@/config/env";
import { submitFal } from "@/adapters/fal";
import type { RenderResult } from "@/adapters/types";
import { configFlag, insertAlert, reserveSpend, commitSpend, releaseSpend } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { uuidv7 } from "@/domain/ids";
import { formatDollars } from "@/domain/money";
import { enqueueEmail } from "@/services/outbox";
import { refundOrder } from "@/services/refunds";
import { asObject } from "@/services/json";

interface Step {
  kind: "joke" | "llm" | "music" | "tts" | "video" | "qa";
  model: string;
  estCents: number;
  label: string;
}

const PIPELINES: Record<AddonKey, Step[]> = {
  fake_out: [{ kind: "joke", model: "library", estCents: 0, label: "Fake-out" }],
  song: [
    { kind: "llm", model: "template", estCents: 0, label: "Lyrics" },
    { kind: "music", model: "fal-ai/minimax-music/v2.6", estCents: 15, label: "MOCK SONG" },
    { kind: "qa", model: "qa", estCents: 0, label: "Song check" },
  ],
  announcer: [
    { kind: "llm", model: "template", estCents: 0, label: "Script" },
    { kind: "tts", model: "mock-voice", estCents: 0, label: "MOCK ANNOUNCER" },
  ],
  trailer: [{ kind: "video", model: "fal-ai/kling-video/v3/image-to-video", estCents: 84, label: "MOCK TRAILER" }],
  pet: [{ kind: "video", model: "fal-ai/bytedance/omnihuman/v2", estCents: 22, label: "MOCK PET" }],
};

const FALLBACK_MODEL: Record<string, string> = {
  "fal-ai/minimax-music/v2.6": "fal-ai/minimax-music/v2",
  "fal-ai/kling-video/v3/image-to-video": "template-trailer",
  "fal-ai/bytedance/omnihuman/v2": "template-pet",
};

interface JobInput {
  addonKey: AddonKey;
  stepIndex: number;
  tier: "primary" | "fallback";
  attempt: number;
  scenario: string;
  label: string;
}

interface ClaimedJob {
  id: string;
  addon_id: string;
  gift_id: string;
  kind: string;
  model: string | null;
  attempt: number;
  input: unknown;
  est_cost_cents: number;
}

export function mockRenderOutcome(input: { scenario: string; tier: string; model: string; kind: string; label: string }): RenderResult {
  const falModel = input.model.startsWith("fal-ai/");
  if (input.scenario === "fail_all") return { ok: false, retryable: true, reason: "mock_fail" };
  if (input.scenario === "fail_primary" && falModel && input.tier === "primary") {
    return { ok: false, retryable: true, reason: "primary_fail" };
  }
  if (input.scenario === "bad_qa" && input.kind === "qa") return { ok: false, retryable: true, reason: "qa_fail" };
  const joke = input.kind === "joke";
  return {
    ok: true,
    retryable: false,
    output: {
      label: input.label,
      mime: joke ? "text/plain" : "video/mp4",
      path: joke ? "joke" : "/mock/clip.mp4",
    },
  };
}

function estimateFor(model: string, current: number): number {
  if (model === "fal-ai/minimax-music/v2") return 3;
  if (model.startsWith("template") || model === "library" || model === "qa" || model === "mock-voice") return 0;
  return current;
}

function runAfter(attempt: number, now: Date): Date {
  if (getEnv().renderMockDelayMs === 0) return now;
  const delay = attempt <= 1 ? 15_000 : 60_000;
  return new Date(now.getTime() + delay);
}

function followUp(model: string, tier: string, attempt: number): { model: string; tier: "primary" | "fallback"; attempt: number } | null {
  if (tier === "primary" && attempt < 2) return { model, tier: "primary", attempt: attempt + 1 };
  const fallback = FALLBACK_MODEL[model];
  if (tier === "primary" && fallback) return { model: fallback, tier: "fallback", attempt: attempt + 1 };
  return null;
}

async function insertJob(sql: Sql, giftId: string, addonId: string, step: Step, input: JobInput, when: Date): Promise<void> {
  await sql.query(
    `insert into render_jobs
      (id, addon_id, gift_id, kind, provider, model, attempt, status, input, est_cost_cents, run_after)
     values ($1, $2, $3, $4, $5, $6, $7, 'queued', $8::jsonb, $9, $10)`,
    [
      uuidv7(),
      addonId,
      giftId,
      step.kind,
      step.model.startsWith("fal-ai/") ? "fal" : "mock",
      step.model,
      input.attempt,
      JSON.stringify(input),
      estimateFor(step.model, step.estCents),
      when,
    ],
  );
}

export async function enqueueAddonJobs(
  sql: Sql,
  jobs: Array<{ addonId: string; giftId: string; addonKey: AddonKey; scenario: string }>,
  now: Date,
): Promise<void> {
  for (const job of jobs) {
    const steps = PIPELINES[job.addonKey];
    const step = steps[0];
    if (!step) continue;
    await sql.query("update addons set status = 'rendering' where id = $1 and status = 'not_started'", [job.addonId]);
    await insertJob(
      sql,
      job.giftId,
      job.addonId,
      step,
      { addonKey: job.addonKey, stepIndex: 0, tier: "primary", attempt: 1, scenario: job.scenario, label: step.label },
      now,
    );
  }
}

async function claimJobs(sql: Sql, now: Date, limit: number): Promise<ClaimedJob[]> {
  return sql.query<ClaimedJob>(
    `with due as (
       select id from render_jobs
       where run_after <= $1
         and (
           (status = 'queued' and (locked_until is null or locked_until <= $1))
           or (status = 'processing' and locked_until <= $1)
         )
       order by created_at
       limit $2
       for update skip locked
     )
     update render_jobs as job
     set status = 'processing', locked_until = $1::timestamptz + interval '60 seconds'
     from due
     where job.id = due.id
     returning job.id, job.addon_id, job.gift_id, job.kind, job.model, job.attempt, job.input, job.est_cost_cents`,
    [now, limit],
  );
}

async function jokeFor(sql: Sql, giftId: string): Promise<string> {
  const rows = await sql.query<{ text: string }>("select text from jokes where active order by text");
  if (rows.length === 0) return "A tiny crown and a serious drumroll";
  const index = createHash("sha256").update(giftId).digest().readUInt32BE(0) % rows.length;
  return rows[index]?.text ?? rows[0]!.text;
}

async function produce(sql: Sql, job: ClaimedJob, input: JobInput): Promise<RenderResult> {
  const model = job.model ?? "template";
  const env = getEnv();
  if (model.startsWith("fal-ai/") && env.renderMode === "live") {
    if (job.est_cost_cents > env.falPerJobCapCents) {
      await insertAlert(sql, "spend_cap_hit", job.gift_id, { dedupe: "fal-per-job", reason: "per_job_cap" });
      return mockRenderOutcome({ ...input, model, kind: job.kind, tier: input.tier, scenario: "ok" });
    }
    const reserved = await reserveSpend(sql, {
      provider: "fal",
      model,
      jobId: job.id,
      estCents: job.est_cost_cents,
      capCents: env.spendCapFalCents,
      perJobCapCents: env.falPerJobCapCents,
      mode: "live",
    });
    if (!reserved.ok || !reserved.ledgerId) {
      await insertAlert(sql, "spend_cap_hit", job.gift_id, { dedupe: `fal-${reserved.reason}`, reason: reserved.reason });
      return mockRenderOutcome({ ...input, model, kind: job.kind, tier: input.tier, scenario: "ok" });
    }
    const ratio = reserved.totalCents / env.spendCapFalCents;
    const level = ratio >= 1 ? "100" : ratio >= 0.8 ? "80" : ratio >= 0.5 ? "50" : null;
    if (level) await insertAlert(sql, "spend_cap_hit", null, { dedupe: `fal-level-${level}`, level, total: reserved.totalCents });
    try {
      const live = await submitFal(model);
      if (!live.ok) {
        await releaseSpend(sql, reserved.ledgerId);
        return live;
      }
      await commitSpend(sql, reserved.ledgerId, job.est_cost_cents);
      return live;
    } catch {
      await releaseSpend(sql, reserved.ledgerId);
      return { ok: false, retryable: true, reason: "fal_failed" };
    }
  }
  return mockRenderOutcome({ scenario: input.scenario, tier: input.tier, model, kind: job.kind, label: input.label });
}

async function refundAddon(sql: Sql, addonId: string, now: Date): Promise<void> {
  const rows = await sql.query<{
    price_cents: number;
    key: string;
    gift_id: string;
    order_id: string;
    recipient_first_name: string;
    buyer_email: string;
  }>(
    `select a.price_cents, a.key, a.gift_id, g.order_id, g.recipient_first_name, o.buyer_email
     from addons a
     join gifts g on g.id = a.gift_id
     join orders o on o.id = g.order_id
     where a.id = $1 and a.status = 'rendering'`,
    [addonId],
  );
  const row = rows[0];
  if (!row) return;
  const updated = await sql.query("update addons set status = 'failed_refunded' where id = $1 and status = 'rendering' returning id", [
    addonId,
  ]);
  if (updated.length === 0) return;
  await refundOrder(sql, {
    orderId: row.order_id,
    amountCents: row.price_cents,
    reason: "addon_failed",
    idempotencyKey: `refund:${addonId}`,
    addonKey: row.key,
    giftId: row.gift_id,
  });
  await insertAlert(sql, "render_failed", row.gift_id, { dedupe: `render:${addonId}`, addon: row.key });
  const label = (ADDON_LABELS as Record<string, string>)[row.key] ?? row.key;
  await enqueueEmail(sql, {
    to: row.buyer_email,
    template: "addon_failed",
    giftId: row.gift_id,
    dedupeKey: `addon_failed:${addonId}`,
    sendAt: now,
    payload: {
      recipientFirstName: row.recipient_first_name,
      addonLabel: label,
      refundLabel: formatDollars(row.price_cents),
    },
  });
}

async function finishReady(sql: Sql, job: ClaimedJob, input: JobInput, output: NonNullable<RenderResult["output"]>, now: Date): Promise<void> {
  const steps = PIPELINES[input.addonKey];
  const next = steps[input.stepIndex + 1];
  if (next) {
    await insertJob(
      sql,
      job.gift_id,
      job.addon_id,
      next,
      { ...input, stepIndex: input.stepIndex + 1, tier: "primary", attempt: 1, label: next.label },
      now,
    );
    return;
  }
  const stored = { ...output };
  if (job.kind === "joke") stored.label = await jokeFor(sql, job.gift_id);
  const assetId = uuidv7();
  await sql.query(
    "insert into assets (id, gift_id, kind, bucket, path, mime) values ($1, $2, $3, 'public', $4, $5)",
    [assetId, job.gift_id, input.addonKey, stored.path, stored.mime],
  );
  await sql.query(
    `update addons set status = 'ready', output_asset_id = $2, inputs = inputs || $3::jsonb
     where id = $1 and status = 'rendering'`,
    [job.addon_id, assetId, JSON.stringify({ result: stored })],
  );
  const pending = await sql.query<{ count: string }>(
    "select count(*)::text as count from addons where gift_id = $1 and status in ('not_started', 'rendering')",
    [job.gift_id],
  );
  if (Number(pending[0]?.count ?? 1) > 0) return;
  const people = await sql.query<{ buyer_email: string; recipient_first_name: string }>(
    `select o.buyer_email, g.recipient_first_name
     from gifts g join orders o on o.id = g.order_id where g.id = $1`,
    [job.gift_id],
  );
  const person = people[0];
  if (!person) return;
  const links = await sql.query<{ payload: unknown }>("select payload from email_outbox where dedupe_key = $1", [`receipt:${job.gift_id}`]);
  const manageUrl = String(asObject(links[0]?.payload).manageUrl ?? "");
  await enqueueEmail(sql, {
    to: person.buyer_email,
    template: "addons_ready",
    giftId: job.gift_id,
    dedupeKey: `addons_ready:${job.gift_id}`,
    sendAt: now,
    payload: { recipientFirstName: person.recipient_first_name, manageUrl },
  });
}

async function finishJob(sql: Sql, job: ClaimedJob, now: Date): Promise<void> {
  const addon = await sql.query<{ status: string }>("select status from addons where id = $1", [job.addon_id]);
  if (!addon[0] || addon[0].status === "failed_refunded" || addon[0].status === "ready") {
    await sql.query("update render_jobs set status = 'canceled' where id = $1 and status = 'processing'", [job.id]);
    return;
  }
  const input = asObject(job.input) as unknown as JobInput;
  if (!input.addonKey || !PIPELINES[input.addonKey]) {
    await sql.query("update render_jobs set status = 'failed', error = $2::jsonb where id = $1", [job.id, JSON.stringify({ reason: "bad_input" })]);
    return;
  }
  const result = await produce(sql, job, input);
  if (result.ok && result.output) {
    const saved = await sql.query(
      "update render_jobs set status = 'succeeded', output = $2::jsonb where id = $1 and status = 'processing' returning id",
      [job.id, JSON.stringify(result.output)],
    );
    if (saved.length === 0) return;
    await finishReady(sql, job, input, result.output, now);
    return;
  }
  const saved = await sql.query(
    "update render_jobs set status = 'failed', error = $2::jsonb where id = $1 and status = 'processing' returning id",
    [job.id, JSON.stringify({ reason: result.reason ?? "failed" })],
  );
  if (saved.length === 0) return;
  const next = followUp(job.model ?? "template", input.tier, input.attempt);
  if (!next) {
    await refundAddon(sql, job.addon_id, now);
    return;
  }
  const steps = PIPELINES[input.addonKey];
  const step = steps[input.stepIndex];
  if (!step) return;
  await insertJob(
    sql,
    job.gift_id,
    job.addon_id,
    { ...step, model: next.model, estCents: estimateFor(next.model, step.estCents) },
    { ...input, tier: next.tier, attempt: next.attempt, label: step.label },
    runAfter(input.attempt, now),
  );
}

export async function pumpJobs(sql: Sql, now: Date, limit = 25): Promise<number> {
  if (await configFlag(sql, "pause_renders")) return 0;
  let ran = 0;
  for (let pass = 0; pass < 12; pass += 1) {
    const jobs = await claimJobs(sql, now, limit);
    if (jobs.length === 0) break;
    for (const job of jobs) {
      await finishJob(sql, job, now);
      ran += 1;
    }
  }
  return ran;
}
