# Progress

Authority: `docs/DEV_PLAN.md`. Designs and the workflow doc are the v1.1 set in `docs/designs/` and `docs/source/scratch-gift-workflow-v1.md`.

| Milestone | State |
| --- | --- |
| M0 scaffold, CI, health, secret scan | Done locally. GitHub Actions file is in `.github/workflows/ci.yml`. It has not run, because this environment has no remote. |
| M1 design system and scratch canvas | Done. Tokens, four font families, foil, scratch canvas, reduced motion, mobile width. `/dev` is the gallery and 404s in production. |
| M2 domain | Done. Pricing, state machine, tokens, schedule, draw, scratch grid, redaction. |
| M3 database | Done on PGlite. SQL migrations, seed (36 brands, 200 jokes, 72 products), repositories. Spend guard proven under parallel reserves. |
| M4 adapters | Done as mocks. Stripe adapter is written and signature-tested with a stub. Reloadly and Bitrefill throw. Fal is gated. Mail stays in the outbox. |
| M5 buyer flow | Done. Landing try-it, three-screen Classic, quick send, extras, brand wall, schedule. Nothing is pre-selected. Party is marked Recommended. |
| M6 checkout | Done for mock pay, plus the Stripe Payment Element path and webhook. Webhook responses are `{ "received": true }` only. |
| M7 giver after purchase | Done for the manage page: copy, QR, handoff, peek, unlock, remind, resend, refund, revoke. |
| M8 recipient and claim | Done. Open, device lock, skip, fake-out, reveal beat, claim, wrapping, code, email copy. Playwright covers a second browser profile. |
| M9 render pipeline | Done for the mock pipeline: retry, fallback, addon refund, and the fal reserve guard. Live fal is not called. |
| M10 replay, reactions | Replay page is spoiler-free. Stroke-log playback and camera reactions are not built. |
| M11 scheduler and emails | Templates and the outbox exist. Tick promotes scheduled gifts, nudges unopened gifts, refunds a stale failed claim, and dispatches due mail into the outbox. Resend is not called. |
| M12 analytics | Whitelisted events are stored, including a shared event id. Pixel and CAPI are not sent. |
| M13 ops | Admin manual buy exists behind the test hook. Spend report script exists. A full admin dashboard, reconcile view, and retention job do not. |
| M14 hardening | Origin checks, JSON content type, rate limit on code reveal, security headers, in-app browser hint, secret scan. A written runbook beyond this file and the overnight report does not. |

Tests last run here: 42 Vitest tests, 3 Playwright tests, typecheck, lint, secret scan, and `next build`.
