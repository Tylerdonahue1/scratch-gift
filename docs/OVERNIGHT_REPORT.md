# Overnight report

Scratch Gift v1 was built in `/agent/scratch-gift`. `docs/DEV_PLAN.md` stayed the authority. The v1.1 designs and workflow replaced the earlier files before this build.

## What you can do with no env vars

```bash
npm install
npm run dev
```

Landing try-it (sock, then "Lunch is on me") → three-screen Classic → mock pay → share link → second browser profile → scratch, with or without the fake-out → claim a code that starts with `MOCK-`. Party and Legend extras render through the mock pipeline. A failed extra is refunded and the gift still opens. If both mock suppliers fail, the gift goes to `failed` and an admin mock buy can finish it. Those two drills are covered by Vitest and by Playwright (`ALLOW_TEST_HOOKS=1` on the e2e server only).

`GET /api/health` returns `{ "ok": true }`.

## Tests last run

- Vitest: 42 passed (`npm test`)
- Playwright: 3 passed (`npm run test:e2e`), viewport 393×852
- `npm run typecheck`, `npm run lint`, `npm run secret-scan`, `npm run build`

GitHub Actions is described in `.github/workflows/ci.yml` and has not executed. This machine has no GitHub remote and no Origin namespace.

## Milestones

Done: M0, M1, M2, M3, M4, M5, M6, M7, M8, M9, and the parts of M11, M12, M13, and M14 listed in `docs/PROGRESS.md`.

Not done:

- Camera reactions, stroke-log replay of the real scratch, send-back and referrals beyond a stored referral code
- Resend delivery, Pixel, and CAPI
- Live fal, live Stripe, Reloadly, and Bitrefill (intentionally disabled)
- Admin UI for risk holds, reconcile, low-balance email, and retention
- A hosted worker. `worker/` exits 0 without `DATABASE_URL`

## Environment variables

See the table in `README.md`. Empty is the supported state.

What Tyler can add later, in this order:

1. **Stripe test keys** — `STRIPE_SECRET_KEY` (`sk_test_…`), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`. Point the webhook at `POST /api/webhooks/stripe`. The return URL is `/api/checkout/finalize`. Do not use a live key.
2. **Postgres** — `DATABASE_URL` for Supabase or any Postgres. Apply `supabase/migrations` or let boot apply them. Then stop relying on the PGlite file.
3. **Gift link host** — `GIFT_LINK_BASE_URL` before sharing a preview.
4. **Cron** — `CRON_SECRET` and a minute cron to `POST /api/cron/tick`.
5. **Code key** — `CODE_ENCRYPTION_KEY` as 32 bytes of base64, generated once and stored in the host's secret manager. Do not commit it.
6. **fal** — `FAL_KEY`, `FAL_LIVE=1`, `RENDER_MODE=live`. The cap is $25 (`SPEND_CAP_FAL_CENTS=2500`) and $2 per job. Confirm the model ids in `docs/UNVERIFIED.md` first.
7. **OpenAI** — `OPENAI_API_KEY` is reserved. The moderator is still the mock (`mod_block` is the test string).
8. **Resend** — `RESEND_API_KEY` plus a verified domain and `RESEND_FROM_EMAIL`. This build does not send, even if the key is present. Wiring the HTTP call is the next step, and it should keep decrypting codes only at send time.
9. **Meta** — `META_PIXEL_ID` and `META_CAPI_TOKEN`. Events are already stored with an `event_id` for dedup.
10. **Reloadly / Bitrefill** — credentials after KYB. The adapters must stay unable to run until that work is reviewed. They throw today.
11. **Admin allowlist** — `ADMIN_EMAILS`. Do not set `ALLOW_TEST_HOOKS` on the preview.
12. **Worker host** — a container from `worker/Dockerfile` once compositing is real. Tonight the mock path inside the app is enough.
13. **Copy and legal** — joke review, support email, legal name, referral credit. None of those block the mock journey.

## Known gaps

- `risk_hold` gifts stay held until an admin clear exists. Sharing is created, opening is blocked.
- Revoke does not issue a new link.
- The public replay does not play the recipient's stroke log. It is a second scratch with no name, amount, or code.
- Emails sit in `email_outbox` and in the process outbox. Nothing is delivered.
- The buyer cap is $300 per email per 24 hours. E2E uses a fresh email each purchase so the shared database does not trip it.
- `npm audit` reports 5 vulnerabilities. They were left alone.
- Origin could not create a personal namespace, and GitHub is not authenticated here, so no pull request was opened.

## Preview

Do not deploy from this session. The README section **Deploying a preview** is the handoff.
