# Unverified

These are labeled guesses. They are not a reason to call a live API from this build.

- Fal model ids and prices in `src/config/fal-prices.ts`. Checked against https://fal.ai/models on 2026-12-16. Treat every id as a guess until a live account confirms it. The spend guard still applies.
- Stripe `risk_level` mapping in the webhook normalizer, including treating `review.opened` and `radar.early_fraud_warning.created` as the highest risk. A review object's id may not be the PaymentIntent id.
- Reloadly `unitPrice` is sent as face value in major units (cents / 100). Bitrefill product values use the same assumption.
- The Hanukkah first-night table in `src/domain/schedule.ts` for 2025–2032. 2026-12-04 is a belief, not a checked calendar.
- The visitor time zone header `x-vercel-ip-timezone`. The schedule falls back to the zone the browser reports.
- Next.js inlining of `process.env` at build time. Runtime code reads env through `getEnv()` so a preview can set keys without a rebuild, except `metadataBase`, which is read at build.
- `@react-email/components` and `@react-email/render` print a deprecation warning. Rendering still works in tests.
- Real gift-card denomination limits. The mock catalog stocks $25, $50, and $100 for every brand. A supplier may not.
- npm audit reports 5 vulnerabilities. They were not force-fixed.
