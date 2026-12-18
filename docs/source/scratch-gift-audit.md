# Scratch Gift: full workflow audit (Dec 16, 2026)
Research and planning only. Nothing signed up for, bought or contacted. Legal items need a lawyer's review. Sources at the end.

## Flow (decided v1)
Meta ad (Reaction clips + scratch loop) → Landing (Story loop, add-on band, price) → 1 Amount ($25 / $50 / $100, $50 default) → 2 Who & occasion (First name, occasion theme) → 3 Mystery (Pool or exact brand, locked at checkout) → 4 Make it legendary (Classic / Party / Legend) → 5 Personalize (Note, photos, add-on details) → 6 When & how (Open time, recipient time zone) → Cart + pay (Stripe; gift value to liability ledger) → Render queue (Add-ons, preview, one re-roll) → Ready to give (Share, text, email, copy, in person) → Recipient opens (Binds device; sealed if early) → Intros (Pet, trailer, announcer) → Scratch (Fake-out, then real foil) → Reveal + song (Swap once if wanted) → Claim (Buy card: Reloadly, then Bitrefill) → Code + how to use (Email me a copy) → Reaction clip (Recipient reviews and sends) → Giver notified (Email; clip; peek) → Share + send one back (Referral code) → back to landing.

## Issues (38)
| ID | Stage | Issue | Where | Severity | Fix |
|---|---|---|---|---|---|
| I-01 | Discovery | Landing and cover still sell the old price: “from $30 · $20 gift + $10 card & delivery”. New pricing is $25/$50/$100 gifts with $15/$20/$30 fees. | A1, 00 Cover, Design outline “Short version” and A1 spec | High | Price strip “$50 gift + $20 = $70” (the default), or “from $40”. Use one price table everywhere. |
| I-02 | Discovery | Landing says “Arrives in seconds” and leads with “Too late to ship?”, but the Legend default includes renders that take minutes, and render times aren't published. | A1, Add-ons funnel steps 9–10 | Medium | Promise “the scratch is ready in seconds” and show the add-on ready time in the cart. The base gift never waits for renders. |
| I-03 | Discovery | The landing artboard doesn't show the add-ons, even though they make the margin. The add-ons funnel step 2 says it should tease them. | A1 vs Add-ons funnel step 2 | Medium | Add a looping 3-second add-on band under the story on A1 (sock → song → DAAAVE → trailer → dog). |
| I-04 | Discovery | Meta ads open in the Instagram or Facebook in-app browser. Apple Pay, camera and microphone can be limited there. The outline only plans around TikTok. | Design outline A1 “watch”, B3 | Medium | Test Stripe Payment Element + Apple Pay inside the Instagram and Facebook in-app browsers before launch. Card and Link stay as fallbacks. Only suggest “Open in Safari” at the camera step. |
| I-05 | Discovery | Mock brands (Snack Run, Glowbar, Trailhead) on the cover, A1 and A2, but real brands (Sephora, REI, DoorDash, Target) on B5–B7, C1 and C2. | 00 Cover, A1, A2 vs B5–B7, C1, C2 | Medium | Use real brand names as plain text only after supplier terms and a lawyer allow it. Until then, mocks in ads and real names inside the product. |
| I-06 | Purchase | Four price systems: A2/A7/D1 $30/$60, outline “$30 and $60”, suppliers doc $25/$55/$60, add-ons doc $15/$20/$30. | A1, A2, A7, A8, D1; outline; mystery-pack-suppliers.md §4; scratch-gift-addons.md | Critical | One table: $25+$15, $50+$20, $100+$30. Update every artboard and doc and retire the others. |
| I-07 | Purchase | Default contradiction: the outline says the $50 pack “must not be pre-selected” and “no pre-checked upsells”, but Tyler wants the bigger pack as default and U1 pre-selects Legend. | Outline A2 “watch” and Craft rules vs U1, U4, U5 | Critical | Decided: pre-select $50 (a size choice) and Legend, keep the total live on screen, and Classic one tap away. US only at launch. A lawyer confirms the paid default, and the outline's rule gets updated. |
| I-08 | Purchase | Step counters clash: A2–A6 run 1/5…5/5, A7 is 5/5, then U1 3/5, U2 3/5, U3 4/5, U4 5/5. A3–A6 and U1–U4 have no agreed order. | A2–A7, U1–U4 | High | One six-step order: Amount → Who & occasion → Mystery → Make it legendary → Personalize → When & how → Cart. |
| I-09 | Purchase | Two checkout screens (A7 and U4) itemize different things. | A7 vs U4/U5 | High | Retire A7. U4/U5 is the only cart and adds the mystery pool line and the open time. |
| I-10 | Purchase | No step lets the giver choose what's in the mystery (pool or exact brand). That's Tyler's ask 5. | Whole buyer flow | Critical | New screen N1 Mystery picker with brand walls (section 5). |
| I-11 | Purchase | A3 requires the recipient's mobile or email and “Send it by Text/Email”, which assumes we deliver. Tyler's model is a link the giver shares. | A3, A6, outline A3 and B0 | Critical | A3 asks first name and occasion only. Recipient email becomes optional on N5 (“email it to them for me”). |
| I-12 | Purchase | Photos get uploaded up to three times (A4 card art, U3 trailer photo, U3 pet photo), and only the trailer has a consent box. | A4, U3 | Medium | One photo tray in Personalize, with a role per photo (card, star of the trailer, pet). One consent line covers every photo of a person. |
| I-13 | Purchase | The outline's “Not in v1” still lists “AI-generated video or voice”, which contradicts four of the five add-ons. A4's AI card art is a free sixth generation that isn't in the margin math. | Outline “Not in v1”, A4, add-ons margin table | High | Update “Not in v1”. Cost A4 at 3 images × $0.04 (FLUX Kontext, already cited in the add-ons doc) and include it in the fee. |
| I-14 | Purchase | Note length: the outline says 280 characters, A5 shows 34/140. | Outline A5, A5 | Low | 140 characters. It fits one screen at reveal size. |
| I-15 | Purchase | Group packs (D1, D2) still use $10 per card and ignore add-ons, pools and how 12 links get delivered. | D1, D2, outline D | High | Move group packs to v1.1. When they come back: same amount for everyone, one pool, Party bundle per person optional, and a links list with “share each” and an email-for-me option. |
| I-16 | Checkout | Margin math assumes cards cost face value. Bitrefill's public store sells a $100 Amazon card for $102 and a $50 for $52.51, and Reloadly product data has a senderFee field (its sample shows 1%). Business rates aren't public. | scratch-gift-addons.md B, suppliers §4 | High | Add a supplier-cost line (assumption 0–3% above face until quotes arrive). Prefer brands at face or below. Recompute kept-per-order after supplier approval. |
| I-17 | Checkout | We charge the full gift value upfront and buy the card at claim, so we hold customer money for days or months. No ledger, reserve or refund-window logic is defined. | Outline “Bought only when claimed”, add-ons funnel steps 8–11 | High | Gift-value liability ledger, supplier top-up rule (section 4), refund rules (section 3). Money transmission, prepaid access and unclaimed property go to a lawyer. |
| I-18 | Checkout | Fraud: gift products attract stolen cards. Only Stripe defaults and vague order caps are mentioned. | Add-ons funnel step 3 | High | Stripe Radar; caps of $100 per card and $300 per buyer per day (assumption). Risk-flagged orders can share their link, but the card purchase waits until the risk clears. A chargeback before claim revokes the link and nothing is bought. |
| I-19 | Checkout | Refunds for failed add-ons and unopened gifts aren't in the margin model. Whether Stripe keeps its fee on a refund is unverified. | Add-ons B | Medium | Add a refund-rate assumption (e.g. 3%) and model the payment fee as lost on refunds until Stripe's docs confirm. |
| I-20 | Giver receives | A8 “It's flying… we'll ping you” assumes we sent it. There's no link, share sheet, copy, QR code or in-person option. | A8, outline A8 | Critical | A8 becomes N3 “Ready to give”: Share (native sheet), Text, Email, Copy, and Give in person. Showing the link here is the main moment of the giver flow. |
| I-21 | Giver receives | U4 promises “preview and re-roll once before it sends”, but there's no screen for preview, re-roll, resend, revoke or changing the time. | U4 copy | High | New N9 Gift manager, opened from the receipt email's sign-in link. |
| I-22 | Giver receives | C1 is a text to the giver (“Reply STOP”), but the flow never collects the giver's phone, and sending texts at scale needs carrier registration (not checked). | C1, outline C1 | Medium | Notify by email by default (we get it from Stripe or Apple Pay). Optional phone opt-in on N3 for “text me when they scratch”. Carrier registration goes on the launch checklist. |
| I-23 | Delivery | B0 shows scr.gift/m/k7Q2 (4 characters, guessable), and C1's reaction link reuses the same token (r/k7Q2). | B0, C1 | High | 128-bit random tokens, one per role: gift link, giver manage link, reaction link (section 1). |
| I-24 | Delivery | Nothing stops link-preview crawlers or email link scanners from counting as “opened” or claiming the gift. | Outline B0, edge cases | High | A page load never changes state. Binding happens only on a tap (a POST) after a person-only check. |
| I-25 | Delivery | A6 says “Text goes out in seconds” and guesses the time zone from the phone number. Neither works when the giver shares the link. | A6, outline A6 | High | A6 becomes N5 “When can they open it?” (now or a time), with an explicit recipient time zone. The giver shares now, or we remind them at the moment. |
| I-26 | Delivery | There's no domain yet. “scr.gift” is a placeholder, and a scam-looking link kills gift-card trust. | B0, outline open questions | High | Tyler picks the short domain before any link goes out. |
| I-27 | Recipient | The recipient flow has no screens for the add-ons: no intro clip, no fake-out layer, no song at reveal, no “extras”. | B1–B7 vs Add-ons funnel step 11 | High | New N7 Intro player and N8 Fake-out layer, plus a song state on B5 and an extras shelf on B7. |
| I-28 | Recipient | B4's “Layer 2 of 3” photo layers clash with the fake-out layer, and Legend stacks three intro videos (about 30 s or more) before anyone scratches. | B4, add-ons A | Medium | Fixed order: pet hands it over (replaces Tap to open) → trailer plays as the teaser → note → consent → announcer cues the scratch → 1 card layer → fake-out → real reveal with song. Every step can be skipped. At most 25 s before scratching. |
| I-29 | Recipient | The camera consent (B3) comes after the note, so reactions to the intros never get filmed. | B3 order | Low | Ask for camera consent right after Tap to open, before any clip plays. |
| I-30 | Recipient | The swap scope is undefined. B6 lists brands from every category, says nothing about the pool or a giver-picked brand, and doesn't filter by amount (Steam on Bitrefill tops out at $50; Netflix shows only $30 and $60). | B6, outline B6 | High | Swap list shows same-pool brands first, then “all brands”, filtered to in stock and exact amount (section 5). |
| I-31 | Recipient | B7 “Saved to this link. Come back anytime.” but there's no account. Recovery on a new phone isn't defined. | B7, outline edge cases | High | At claim, “Email me a copy” (optional). The giver can re-issue the link to a new device only while the code is still hidden. |
| I-32 | Recipient | No brand-specific “how to use” on claim. Reloadly products include redeemInstruction text and Bitrefill pages carry per-brand steps. | B7 | Medium | Show a short how-to from the supplier data, rewritten in our voice, plus “Open [brand]”. |
| I-33 | Recipient | Apple Wallet is in the outline's B7 spec but not the artboard, and it's still an open question. | Outline B7 vs B7 | Low | Leave Wallet out of v1. Copy, email-a-copy and Open brand cover it. |
| I-34 | Recipient | The in-person reaction isn't defined: the recipient may scratch on the giver's phone, or with the giver filming. | B3, C2 | Medium | Section 2: hand-over mode records on the giver's phone after consent. |
| I-35 | After | Who owns and can post the reaction clip, minors, and how long photos, voice and pet videos are kept are all still open. | B8, C2, outline open questions | Medium | Keep clips 90 days and inputs 30 days after the claim (assumption). Clip sharing stays the giver's tap after the recipient taps Send. Goes on the lawyer list. |
| I-36 | After | Shared clips have no watermark or referral link on the screens, though the add-ons funnel step 13 relies on them. | C2, add-ons funnel step 13 | Low | Burn a small “scratch·gift” end card plus a referral code into exports. C2 shows the code. |
| I-37 | After | Refund wording assumes “until delivery”. With shared links, delivery has no clear moment. | Outline edge cases “Refunds”, A7 copy | High | Gift value and fee are fully refundable until the gift is opened. Add-ons are refundable until the giver previews them. After the code shows: no refund, but a replacement if the card fails. |
| I-38 | After | Expiry and unopened rules aren't set anywhere. | Outline open questions | High | Section 3: our link doesn't expire in v1, with reminders and a refund offer at 12 months. Lawyer confirms CARD Act treatment. |

## 1. Delivery: a link the giver shares
**Decision:** After paying, the giver gets one private gift link and a “Ready to give” screen whose main button opens the phone's own share sheet. We never text the recipient ourselves in v1. The text comes from someone they know, which also beats the gift-card scam problem.

- **Share options (N3):** 1) Share: the Web Share API, supported in Safari on iOS since 12.2 and in Chrome on Android (caniuse). It opens the native sheet with iMessage, WhatsApp and the rest. 2) Text: an sms: link with the message prefilled. 3) Email: a mailto: link with subject and body. 4) Copy link, which shows “Copied”. 5) Give in person (section 2). 6) Optional: we email it for them at a chosen time (needs the recipient's email).
- **Prefilled message:** “Dave! I sent you something. Scratch it slowly. [link]” Occasion versions: “Merry Christmas! Don't open till 8am. [link]”. The giver can edit it; amount and brand never appear.
- **Link preview (OG):** og:title “Tyler sent you something to scratch”, og:description “Tap to open. It's sealed until you scratch.”, og:image a sealed foil card on candlelight in the occasion theme, with no text in the image (Apple TN3156 advises against text in preview images). Never the amount, brand, recipient's last name or add-on content. Served the same to every user agent (also TN3156).
- **Token:** scratch.link/g/ + 22 base62 characters (about 128 bits of randomness), stored only as a hash. Separate tokens for the gift link, the giver's manage link and the reaction link. noindex, Referrer-Policy: no-referrer, and rate-limited lookups.
- **Opening is not claiming:** A page load changes nothing, so iMessage preview fetches, email link scanners and crawlers can't use it up. The gift binds to a device on the first real tap, “Tap to open”, which is a POST with a device cookie. The code appears only after the scratch and the Claim tap.
- **One recipient claim:** Once bound, other devices see the sealed card art and “Dave already opened this”, with no brand, amount or code. The giver can move the binding to a new device only while the code is still hidden.
- **If forwarded:** Before opening, whoever taps first gets it, the same as a forwarded e-gift. Mitigation: the first screen says “For Dave, from Tyler”, and the giver sees “Opened 8:02 AM on an iPhone” in N9. Optional “ask their first name to open” is off by default because it adds friction.
- **Resend and revoke:** Resend = the share sheet again with the same link. Revoke (before opening) kills the token and issues a new one, which covers a wrong number or a regretted send. After the code shows, nothing can be revoked: the card is theirs.

## 2. Virtual vs in-person giving
**Decision:** Virtual is the default path. In-person is a second button on N3, “Give it in person”, with two modes. The default mode is the recipient scanning a QR code with their own phone, so the code lands on their device and the reaction films from their front camera.

- **Mode A: scan with their phone (default):** The giver's screen shows a big QR code over the sealed card plus “Point your camera here”. The recipient runs the normal flow on their phone (B1 → … → B7). The giver's screen turns into a live mirror, “Dave is scratching…”, and plays the reveal confetti when Dave reveals. Good for two people on a couch.
- **Mode B: hand them your phone:** For when they have no phone, battery or data. The giver taps “Hand it over”. The phone switches to a locked recipient mode that hides the giver's orders, email and the rest of the app, and only shows the recipient flow. After claim: “Put this card on your phone” (QR code or email me a copy). The giver's phone keeps no code after handoff; it re-masks after 2 minutes.
- **Reaction clip in person:** Mode A: films on the recipient's phone as usual, and they send it. Mode B: films on the giver's phone with the front camera after the recipient taps “Yes, film me”, and stays on the giver's phone without a separate send (the giver is right there). Third option, both modes: “Film them instead”, where the giver films with the rear camera while the recipient scratches on their own phone, which gives the best TikTok angle.
- **In-person + scheduled:** If the gift has an open time, the QR code works only after it. Before then, the giver sees “Unlocks 8:00 AM” and can tap “Unlock now” as the owner, so opening early at the tree works.

## 3. Holidays, scheduling and timing
**Decision:** Scheduling sets when the gift can be opened, not when we send it. The giver can share the link right away, and before the open time it shows a sealed countdown. At the open time we remind the giver to send it if they haven't, and email the recipient only if the giver gave us their address.

- **N5 When & how:** Choices: “Right now” or “Opens at…” with occasion presets: Christmas Dec 25 8:00 AM, New Year's Jan 1 12:00 AM, Valentine's Feb 14 8:00 AM, Birthday (pick a date) 9:00 AM, and a custom date and time. The recipient's time zone is picked explicitly; it defaults to the giver's and is always shown (“8:00 AM Dave's time, Eastern”). Then: “I'll send the link” (default) or “Email it to them at that time”.
- **Occasion themes:** The occasion picked on A3 sets card art skin, OG image, starter notes, the announcer's line and the reveal confetti palette: Christmas, Hanukkah, New Year, Valentine's, Birthday, Thank you, Congrats, Just because. Same flow; only the skin changes.
- **Last-minute buyers:** From Dec 24 at 6 PM in the giver's time zone, “Right now” becomes the default and the landing headline becomes “Too late to ship? Send a scratch.” The base gift is ready the moment payment clears. If renders aren't done at open time, the recipient flow starts with what's ready and slots the rest into “extras”.
- **Opened early (N6):** Sealed card art that wobbles, “For Dave, from Tyler”, a countdown (“Opens in 14h 22m”), “Add to calendar” (an .ics file) and “Remind me” (optional email). No amount, brand or add-on spoilers. The movie trailer may play early as a teaser, since that's what trailers are for. Tapping “Tap to open” before time shows a playful “Nice try, Dave”.
- **Reminders if unopened:** To the giver: at the open time (“It's live. Did you send it?”, with one-tap share), then 24 hours, 3 days and 7 days after. To the recipient, only if we have their email: at the open time and once after 3 days. No more than that.
- **Expiry:** Our link has no expiry in v1. If it's still unopened after 12 months, we email the giver offering to resend or refund the gift value. The card bought at claim carries the brand's own terms. Whether the CARD Act and Reg E §1005.20 5-year minimums apply to our pack itself is a lawyer question (CFPB rule text: consumerfinance.gov/rules-policy/regulations/1005/20).

## 4. Buying the gift card, invisibly
**Decision:** Charge the giver everything at checkout. Lock the brand at checkout, check stock again when the gift is opened, and buy the card only when the recipient taps Claim: Reloadly first, Bitrefill Business as the fallback. Neither supplier ever contacts anyone, and neither name appears anywhere a user can see.

- **At checkout (T0):** Stripe charges gift + fee + add-ons. The gift value is posted to a gift-liability ledger. For a pool, we pick an in-stock brand that supports the exact amount and lock it (best supplier rate once rates are known). Render jobs start.
- **Background, always:** Catalog sync: Bitrefill tells resellers to cache products and refresh at least daily, ideally hourly (docs.bitrefill.com/docs/integration-flow), using the in_stock, packages, range and country fields. Reloadly: GET /products?countryCode=US with denominationType and fixedRecipientDenominations. Both run on prepaid balances (Reloadly GET /accounts/balance; Bitrefill account deposits). Top-up rule (assumption): balance at least 1.5× the face value of gifts with open times in the next 72 hours, plus 3× yesterday's claims. Pre-fund for Christmas morning on Dec 22.
- **At open (bind):** Live check that the locked brand and amount are available. If not, quietly switch to a pool sibling before the scratch (pool gifts), or the closest match with a note to the giver (exact-brand gifts). The scratch never reveals something we can't buy.
- **At reveal:** The recipient may swap (section 5). The swap list shows only in-stock brands at the exact amount.
- **At claim (the purchase):** Reloadly: POST https://giftcards.reloadly.com/orders with productId, quantity 1, unitPrice (the face value from fixedRecipientDenominations or within the range), customIdentifier = our claim ID (Reloadly's docs require it to be unique) and senderName. Leave out recipient email and phone so Reloadly sends nothing (that the API accepts this is unverified). SUCCESSFUL → GET /orders/transactions/{id}/cards returns cardNumber, pinCode and redemptionUrl. PENDING or PROCESSING → poll with backoff for up to 2 minutes while a “wrapping it…” animation plays. FAILED or REFUNDED → Bitrefill: POST https://api.bitrefill.com/v2/invoices with the product, package_id or value, payment_method 'balance', auto_pay true, send_email false and a webhook_url. On the webhook, GET /orders/{id} returns redemption_info.
- **If everything fails:** Keep the reveal state and show “Your card's being wrapped. It'll be right here in a few minutes”, with an optional email-me. The admin queue alerts a person. If it's unresolved after 24 hours: offer the recipient a swap, then refund the giver's gift value.
- **Never double-buy:** One claim = one customIdentifier. Before any retry, look up Reloadly transactions by customIdentifier, and on Bitrefill check the invoice. Handle webhooks idempotently, as Bitrefill's webhook docs tell you to.
- **Code shown and stored:** Encrypted at the field level with keys in a key-management service, never logged, never in analytics, emails or texts. Shown only on the bound device after the Claim tap, masked until “Show code”, with Copy. “Email me a copy” goes only to an address the recipient types in. The giver never sees the code.
- **Kept hidden:** No supplier name in the UI, emails, receipts or the card statement descriptor. Bitrefill send_email false; Reloadly gets no recipient contact. How-to text is rewritten from Reloadly's redeemInstruction. If a brand's redemptionUrl points to a supplier-hosted page (Reloadly's sample shows a third-party activation URL), prefer plain code and PIN brands, or label it “Activate your card”.
- **Fraud:** Stripe Radar plus velocity limits per card, device and IP. Risk-flagged orders can share the link, but the claim purchase waits up to 24 hours (“unwrapping…”). A dispute before claim revokes the link and nothing is bought, which is the big advantage of buying at claim. Claim attempts are rate-limited. Caps: $100 per card, $300 per buyer per day (assumption).
- **Wrong country or amount:** v1 is US recipients only. Bitrefill brand pages say “Works only in United States”. The giver confirms the recipient lives in the US on N1. If the recipient opens from outside the US, a gentle notice appears and the giver can switch to a refund. Brands are offered only where the exact amount is a package or inside the range. Never a partial card or a round-up.
- **Never claimed:** The gift value can be refunded to the giver on request any time before opening; the fee too, within 30 days. Reminders as in section 3, refund offer at 12 months. Dormant balances may be unclaimed property: lawyer.

## 5. The mystery mechanic
**Decision:** The surprise is for the recipient, not the giver. The giver picks a pool (default “Surprise me”) or an exact brand. Either way the brand is locked at checkout, every card in a gift is the same fixed amount, and the recipient can swap to any in-stock brand at the same amount before seeing the code.

- **N1 Mystery picker:** Six pool cards: Surprise me (default), Foodie, Treat yourself, Gamer, Home & maker, Out & about. Each shows a wall of the brands in it, filtered to the chosen amount. A small link, “I know exactly what they want”, opens a brand search for an exact brand.
- **What the giver sees:** Before paying: “Dave gets one of these, worth exactly $50. He finds out when he scratches.” After paying, in N3 and N9: a “Peek at the brand” toggle, off by default so the giver can stay surprised too. Pools lock the brand at checkout, so the peek is accurate unless a stock switch or swap happens; then the giver is told.
- **What the recipient sees:** Nothing about the pool or brand until the reveal. B5 shows the amount and brand, with “From the Foodie pool, picked by Tyler” as a small line. “Not your thing? Swap” opens B6: same-pool brands first (up to 6 tiles), then “See all brands”, in stock and at the exact amount only. One swap. The giver gets a heads-up (“Dave swapped to REI”). Swaps are allowed for exact-brand gifts too, so nobody is stuck with a card they can't use.
- **Fits the lottery rule:** Every outcome is the same cash value. The payer chooses the pool or brand, and the brand is fixed at purchase (and visible to the payer), so nobody pays for a chance at something worth more. The recipient picks the final brand by swapping. The fake-out joke prize is always followed by the real gift and is never an outcome. Thompson Coburn's grab-bag analysis treats equal-value prizes as low risk and significantly different values as bringing chance back. Lawyer confirms, especially for “Surprise me”.

## 6. Gift card catalog and how it's shown
**Decision:** Launch US-only with five pools plus “Surprise me”, built from brands whose public listings cover the gift amounts. The giver sees a brand wall per pool (“Dave gets one of these, worth exactly $50”); the recipient sees the brand at reveal and a pool-first swap list. Ranges below are from Bitrefill's public US store (https://www.bitrefill.com/us/en/gift-cards/), checked Dec 16, 2026; confirm against both suppliers' API catalogs after approval.

| Pool | Brands (Bitrefill US listing ranges) | $25 / $50 / $100 fit | Digital instant |
|---|---|---|---|
| Foodie | Uber Eats $15–500 · DoorDash $5–200 (listed as Out Of Stock when checked) · Starbucks $5–500 · Chipotle $5–250 · Grubhub $5–500 · Instacart $25–250 · Olive Garden $5–2000 | All brands cover $25, $50 and $100 | Yes (“instant delivery via email” on Bitrefill pages) |
| Treat yourself | lululemon $25–250 · Nike $10–250 · Macy's $5–500 · Old Navy $10–500 · Victoria's Secret $5–500 · Adidas $5–500 · Sephora (listed, “Works only in United States”; range not captured) | All brands with a captured range cover the three amounts; Sephora's range unverified | Yes |
| Gamer | Roblox $10–500 · Xbox $5–250 · PlayStation $25–250 · Google Play $5–200 · Apple $2–100 · Steam $20–50 · Blizzard $5–50 | Steam and Blizzard can't do $100 (hide at $100) | Yes |
| Home & maker | Target $10–2000 · The Home Depot $5–2000 · Lowe's $5–2000 · IKEA $25–1000 · Wayfair $5–500 · Michaels $5–500 | All brands cover $25, $50 and $100 | Yes |
| Out & about | Airbnb $25–500 · Uber $15–500 · Lyft $10–200 · StubHub $25–500 · Southwest $25–500 · REI (packages seen: $100, $200, $500; lower amounts unverified) | REI only at $100 until lower amounts are confirmed | Yes |
| Surprise me (default) | All of the above, minus anything out of stock or not offered at the amount | Filtered per amount | Yes |
| Left out of v1 | Amazon.com (Amazon's terms bar cards bought “from an unauthorized third party”; confirm the supplier is authorized) · Prepaid Visa and Mastercard (open-loop: fees, KYC and FinCEN questions) · Netflix (packages seen: $30 and $60, no match) · phone airtime, eSIMs, ChatGPT | Not applicable | Not applicable |

- **Giver display:** N1 shows six pool cards, each with a wall of brand wordmarks (plain text tiles until a lawyer clears logos), counted and filtered by the chosen amount. N2 shows the full list. Copy: “They'll get one of these, worth exactly $50.”
- **Recipient display:** B5 shows brand + amount + pool line. B6 shows same-pool brands first, then all brands, in stock and at the exact amount only.
- **Other countries:** Reloadly says it covers 140+ countries and Bitrefill runs country stores, but cards are country-locked (Bitrefill brand pages say “Works only in United States”). Next would be Canada and the UK with their own pools and currency; not v1.
- **Supplier cost:** Bitrefill's consumer store prices Amazon above face ($102 for $100, $52.51 for $50). Business pricing is custom. Treat cost as face plus 0–3% (assumption) until quotes arrive.

## Screen changes needed (not redesigned yet)
| Screen | Action | What changes |
|---|---|---|
| 00 Cover | Change | New prices, pool walls, “link you share” story beat |
| A1 Landing | Change | Price “$50 gift + $20”, add-on band, holiday headline variant |
| A2 Choose pack | Change | Three tiles $25/$50/$100 with $15/$20/$30 fees, $50 pre-selected, step 1/6, group row removed (v1.1) |
| A3 Recipient | Change | First name + occasion only; no phone or email; step 2/6 |
| A4 Card art | Change | Merged into Personalize as the photo tray with roles and one consent line |
| A5 Message | Change | 140 characters; part of Personalize |
| A6 Delivery | Replace | Becomes N5 When & how |
| A7 Checkout | Retire | U4/U5 is the only cart |
| A8 Confirmation | Replace | Becomes N3 Ready to give |
| B0 Link preview | Change | Long token, new OG copy, image without text, occasion theme |
| B1 Tap to open | Change | “For Dave, from Tyler”; pet-delivers variant; consent moves right after |
| B3 Reaction consent | Change | Moves before intro clips |
| B4 Scratch | Change | One card layer + fake-out layer; announcer cue before |
| B5 Reveal | Change | Song playing state; “From the Foodie pool, picked by Tyler” line |
| B6 Swap | Change | Pool-first list, “See all brands”, amount and stock filtered, one swap |
| B7 Claim | Change | How to use, Email me a copy, masked code, extras shelf; Apple Wallet removed |
| C1 Live text | Change | Email by default, optional SMS opt-in; separate reaction token |
| C2 Reaction clip | Change | Watermark end card + referral code; “film them” in-person variant |
| D1, D2 Group | Park | v1.1; update prices when they return |
| U1–U4 Cart | Change | Step numbers 4/6–6/6, mystery pool line in cart, fee renamed “Scratch card & experience”, open time line |
| N1 Mystery picker | New | Six pools with brand walls filtered by amount + “exact brand” search |
| N2 Pool detail / brand wall | New | Full “they'll get one of these” wall per pool |
| N3 Ready to give | New | Share sheet, Text, Email, Copy, Give in person, peek toggle, notification opt-in |
| N4 In-person mode | New | QR code + live mirror; “Hand it over” locked mode; “Film them” |
| N5 When & how | New | Now / Opens at…, occasion presets, recipient time zone, I'll send it / Email for me |
| N6 Sealed countdown | New | Recipient early-open screen with countdown, calendar, trailer teaser |
| N7 Intro player | New | Pet / trailer / announcer clips, skippable, plays only what's ready |
| N8 Fake-out layer | New | Joke prize, “JK! keep going”, then the real foil |
| N9 Gift manager | New | Status timeline, previews + one re-roll, resend, revoke, change time, refund |
| N10 Already opened / recovery | New | Other-device page, email-a-copy recovery, giver re-issue |
| N11 Hand-back | New | After in-person claim: move the card to their phone |

## Only Tyler can decide
1. The short domain for gift links. Nothing goes out before it exists, because the link is the trust moment.
2. Paid defaults: $50 and Legend pre-selected (recommended, US only), or recommend without pre-selecting. Needs a lawyer's sign-off either way.
3. Can a giver lock an exact brand so the recipient can't swap? My default is no: swap is always allowed.
4. Unopened-gift refunds: my default is gift value refundable until opened, fee within 30 days, add-ons until previewed.
5. Whether we ever send texts ourselves (scheduled SMS, giver alerts). My default is email only, and the giver sends the link from their own phone.
6. Group packs in v1 or v1.1. My default is v1.1.
7. Amazon and prepaid Visa in the catalog. My default leaves both out until a supplier confirms authorization and a lawyer clears open-loop.

## For a lawyer
- Lottery and sweepstakes: equal-value pools, “Surprise me” random assignment, swap, the fake-out gag (Thompson Coburn grab-bag post; California Penal Code 319).
- CARD Act and Reg E §1005.20: does our pack count as a gift certificate? Expiry and dormancy terms for the link.
- Holding gift value until claim: money transmission, FinCEN prepaid access (closed-loop $2,000/day exclusion and $10,000 seller threshold, per the suppliers doc), state money-transmitter laws.
- Unclaimed property and escheat for never-opened gifts, and the refund policy wording.
- Pre-selected paid defaults (US state rules; the EU bans pre-ticked extra payments). Decide whether to geo-block the EU.
- Brand names and logos in ads, on landing and on brand walls (trademark and nominative use; each brand's gift card terms).
- Supplier reseller terms: Reloadly may need to approve how its terms appear in ours; Bitrefill Business terms aren't public.
- Likeness and consent for uploaded photos (trailer, card art), minors, takedowns; reaction clip ownership and posting rights.
- Music and voice licensing for generated songs and voices (from the add-ons doc).
- SMS consent (TCPA) and carrier registration if we ever text recipients or givers.

## Couldn't verify
- Reloadly's US catalog, discounts and fees: not public without an account. Its blog names Amazon, Visa, American Express, Starbucks and Target as examples.
- Bitrefill Business catalog and pricing: the brand ranges above come from Bitrefill's public consumer store, checked Dec 16, 2026, not the Business API. Business pricing is “custom”.
- Whether a Reloadly order without recipient email or phone is accepted (the docs list them as fields; whether they're required wasn't confirmed).
- Lower REI amounts and Sephora's range. DoorDash showed Out Of Stock on the day checked.
- Whether Amazon treats Reloadly or Bitrefill as authorized sellers.
- Apple Pay and camera behaviour inside the Instagram and Facebook in-app browsers.
- Render times for the add-ons, and whether Stripe returns its fee on refunds.
- Carrier registration requirements for app texts. Not researched.

## Sources
- https://docs.reloadly.com/gift-cards/
- https://www.reloadly.com/blog/how-to-buy-gift-cards-in-bulk/
- https://docs.bitrefill.com/docs/Common%20Use%20Cases
- https://docs.bitrefill.com/docs/integration-flow
- https://docs.bitrefill.com/docs/webhooks
- https://docs.bitrefill.com/reference/post_invoices
- https://docs.bitrefill.com/docs/products
- https://www.bitrefill.com/us/en/gift-cards/
- https://www.bitrefill.com/us/en/gift-cards/amazon_com-usa/
- https://www.bitrefill.com/us/en/gift-cards/sephora-usa/
- https://www.bitrefill.com/us/en/gift-cards/rei-usa/
- https://www.bitrefill.com/us/en/gift-cards/netflix-usa/
- https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages
- https://caniuse.com/web-share
- https://www.consumerfinance.gov/rules-policy/regulations/1005/20/
- https://www.thompsoncoburn.com/insights/blogs/sweepstakes-law/post/2014-09-17/can-a-grab-bag-be-a-sweepstakes-
- https://www.amazon.com/gp/help/customer/display.html?nodeId=TxDuzzKTZiBhJi6T4w

## Tyler's decisions (2026-12-16, 8:24 PM PT)
- $50 gift and Legend bundle: marked "recommended", NOT pre-selected.
- Giver CAN lock a specific brand (recipient can't swap when locked); swap-once remains the default when not locked.
- We never send texts; the giver shares the link. We only send email.
- Group/office packs: no answer; default stays v1.1 (right after launch).
- UPDATE 8:24 PM: Tyler does NOT want group/office packs at all (not v1, not v1.1). He questioned recipient brand swap; recommendation is no swap in v1 (giver's pick/pool draw is final; card bought only at Claim after reveal), which makes brand lock moot. Pending his objection, treat as: no swap, no group packs.
