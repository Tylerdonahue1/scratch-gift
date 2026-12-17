# Scratch Gift

A mobile-first web app for a digital mystery gift card wrapped in a scratch-off. Someone buys a card, shares a private link, and the recipient scratches, sees the brand, and claims a code.

The whole journey runs with **no environment variables**. Payments, gift-card suppliers, image and video renders, moderation, and email are adapters. Mocks are selected when credentials are absent. No live Stripe, Reloadly, Bitrefill, fal, OpenAI, Resend, or Meta call is made by this build.

`docs/DEV_PLAN.md` wins when it disagrees with `docs/source/` or `docs/designs/`.

## Run it with nothing set

```bash
npm install
npm run dev
```

Open http://localhost:3000. The landing card is a sample. Send one walks through three screens: gift, then names, note, and photo, then review and pay. The pay step is a mock. The receipt page has the private link. Open that link in a second browser profile, scratch, claim, and read a code that starts with `MOCK-`.

Data lives in `.data/` (PGlite). Card codes are encrypted with a key generated into `.data/dev-code.key` the first time one is needed. That file is gitignored.

```bash
npm test
npm run test:e2e
npm run typecheck
npm run lint
npm run secret-scan
```

Playwright uses a mobile viewport (393×852). In CI it boots `next start`. Locally it boots `next dev`.

## Deploying a preview

Someone else deploys this. Do not put live keys in the repo.

1. Import the repo into a **private** Vercel project.
2. Leave every env var empty for the first preview. The mock journey must still work.
3. Set the framework to Next.js. `npm run build` is the build. Output is the Next.js default.
4. Confirm `GET /api/health` returns `{ "ok": true }` before sharing the URL.
5. Add a cron that `POST`s `/api/cron/tick` with `Authorization: Bearer $CRON_SECRET` once a minute after `CRON_SECRET` is set. Until then, gift opens, payments, and the manage "sync" action do the work that a page load must not do.
6. Point `GIFT_LINK_BASE_URL` at the preview origin before you share links, so emails and QR codes use that host.
7. Do not set `ALLOW_TEST_HOOKS` or `ALLOW_LIVE_PAYMENTS` on a preview.
8. The `/worker` image is a stub. The app's mock compositor is the path that runs tonight. Do not deploy the worker until a host exists.

Postgres comes later. Set `DATABASE_URL` and the app uses it instead of the local PGlite file. Apply `supabase/migrations` in order. The app also applies those files on boot.

## Environment variables

Names only live in `.env.example`. Values stay out of git.

| Variable | Unlocks |
| --- | --- |
| `DATABASE_URL` | Postgres instead of the local PGlite file |
| `GIFT_LINK_BASE_URL` | Absolute gift, manage, and replay links |
| `CODE_ENCRYPTION_KEY` | Stable AES key for card codes (base64, 32 bytes). Without it, a dev key file is created |
| `CRON_SECRET` | Authorizes `POST /api/cron/tick` in production |
| `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Test-mode Payment Element and Express Checkout. `sk_live_` is refused unless `NODE_ENV=production` and `ALLOW_LIVE_PAYMENTS=true` |
| `FAL_KEY` and `FAL_LIVE=1` and `RENDER_MODE=live` | Live fal renders, still capped at `SPEND_CAP_FAL_CENTS` (default 2500) and 200 cents per job |
| `RESEND_API_KEY` | Reserved. This build still keeps mail in the outbox and does not call Resend |
| `OPENAI_API_KEY` | Reserved. Moderation is the mock |
| `RELOADLY_*`, `BITREFILL_*` | Reserved. Those adapters throw and do not call the network |
| `META_PIXEL_ID`, `META_CAPI_TOKEN` | Reserved. Events are stored for a later Pixel and CAPI send |
| `ADMIN_EMAILS` | Cookie `sg_admin` may match one of these. The test header `x-test-admin` works only when `ALLOW_TEST_HOOKS=1` |
| `ALLOW_TEST_HOOKS` | Drill flags on drafts and the admin test header. Never set this on a real preview |
| `RENDER_MOCK_DELAY_MS` | Delay before a mock render job runs. Default 0 |

## Scripts

- `npm run dev` / `npm run build` / `npm start`
- `npm test` — Vitest
- `npm run test:e2e` — Playwright
- `npm run secret-scan` — fails if a live key or a card-code pattern is tracked
- `npm run media:placeholders` — rebuilds `public/mock` with ffmpeg
- `npm run budget-report` — prints the fal caps

A pre-commit hook in `.githooks/pre-commit` runs the secret scan. Opt in with `git config core.hooksPath .githooks` on your own machine. CI runs the scan itself.
