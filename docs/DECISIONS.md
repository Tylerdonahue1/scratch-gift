# Decisions

`docs/DEV_PLAN.md` is the authority when a source doc or a design disagrees with it. These are the choices made while building.

- The landing sample reveal says **Lunch is on me**. Design A1c shows a $50 Chipotle tile. The plan's landing sentence wins. The screen still uses the v1.1 layout: foil, sock fake-out, then the reveal.
- A page load never changes a gift. Scheduled gifts become ready on the cron tick, on manage sync, and inside mutating routes. They do not change on GET.
- Mock payment state lives on the order row (`payment_ref`, `payment_client_secret`), derived from the quote id, so a restart can still confirm the same payment.
- Test-only drills are gated by `ALLOW_TEST_HOOKS`, not by `NODE_ENV`, because the e2e server runs `next start`.
- `/dev` returns 404 when `NODE_ENV` is production, even if test hooks are on.
- Raw gift, manage, and replay tokens are not stored. The database keeps SHA-256 hashes. The receipt email payload is the copy the manage page reads back.
- Revoke cancels the gift. It does not mint a replacement token. The state machine has no rotate edge.
- `risk_hold` is cleared by an admin action that is not built yet. The 24 hour timestamp does not clear it by itself.
- Checkout stores one order item per selected add-on, at that add-on's discounted share. The quote still shows a single bundle line.
- `RENDER_MOCK_DELAY_MS` defaults to 0 so the mock pipeline finishes inside the payment request. When the delay is 0, retry backoff is 0 too.
- If `GIFT_LINK_BASE_URL` is unset, links use the request origin. `scratch.link` is only a placeholder in the from-address.
- Card art in mock mode is `public/mock/foil.svg`. It is not a fal job.
- Reloadly and Bitrefill adapters are implemented as request builders and disabled callers. They throw instead of using the network, even when credentials exist.
- Resend is not called. `getMailer()` is the in-memory outbox. Card codes are decrypted only while rendering a `code_copy` message and are not written back.
- The React Email packages are deprecated upstream. This build still uses them because the plan specifies React Email.
- Gift-value refunds after a claim stays unresolved for 24 hours refund the gift amount only. A giver refund before open refunds the remaining order.
- The public replay page never shows the recipient's name, the amount, or the code.
- Buyer prices are computed on the server from `config/pricing.ts`. The client displays that result.
- Classic checkout is three screens: gift (amount and pool), names with note and optional photo, then review and pay. Quick send, extras, the brand wall, and the schedule are extra routes, not extra required steps.
- The brand count in the UI is `BRANDS.length` (36), not the "31" printed on an older design.
- PGlite is the zero-env database. `DATABASE_URL` switches the same SQL to Postgres. Migrations are plain SQL.
- Fal model ids and cent prices in `config/fal-prices.ts` are guesses from 2026-12-16. See `docs/UNVERIFIED.md`.
- The Hanukkah date table is unverified.
- This environment could not create an Origin repo or a GitHub repo, so there is no pull request. The git history is local. See `docs/OVERNIGHT_REPORT.md`.
