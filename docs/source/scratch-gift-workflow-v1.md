# Scratch Gift: full workflow v1.1 (Dec 16, 2026)
Supersedes v1 (same day). v1.1 applies the 16 changes Tyler approved from the Claude and GPT audits. Design and planning only; nothing bought, signed up for or contacted. Legal items need a lawyer. Figures marked "assumed" are assumptions, not data.

## v1.1 changelog
1. **Sweepstakes copy removed.** "Every card wins" and the three-brand slot stack are gone from the cover and landing. New line: "Every card is worth exactly $50. The brand is the surprise." The hero shows one brand.
2. **Tracking plan added:** Meta Pixel + Conversions API + UTMs, with 11 funnel events (see Tracking plan).
3. **Landing is a try-it-yourself scratch** (A1 → A1b → A1c): sealed sample → sock fake-out → "Scratch again" → real reveal. A tap alternative and a direct buy button are on every landing screen. Two phones and five tiles are gone. The price mismatch is fixed: "$50 card + $20 = $70", sample with the fake-out "$76", "$25 cards: $40".
4. **Pricing is honest from step 1.** A running total shows from the amount step on. "Recommended" moves from Legend to Party. Nothing is pre-selected. Bundle contents are spelled out. Removing an extra never raises the price (you pay the lower of the bundle or the singles).
5. **Classic checkout in 3 screens:** Gift (value + pool/brand, N1) → Names & note (A3, photo merged in) → Review & pay (U4). Extras, photos, voice and scheduling are optional side trips from Review. Repeat buyers get Quick send (Q0).
6. **The giver can exclude brands** from the pool before the draw (N2). The no-swap rule is stated plainly on N2.
7. **The surprise is protected.** The pet entrance is 2 s, with the full clip in Extras. "Skip to my card" is visible on every recipient screen from Tap to open to the reveal. Recording stops at the reveal, before any code. The gift amount is off by default on the shareable clip.
8. **Sharing is reworked.** Split-screen 9:16 export (face on top, scratch below, end card "Who would fall for this?"). A camera-off, spoiler-free replay anyone can scratch (C3). A private thank-you option (video, note or sticker). Separate consent for public use.
9. **Rendering at Ready to give** (N3) shows which extras are ready, offers "Wait · email me" or "Share now", and explains the remedy.
10. **Screen bugs fixed:** one dot bar (3 steps, plus an "Optional" chip on side trips); the recipient's name instead of "him/his"; no lawyer note and no "?" tile on N2; clear timing copy on N5; the cart example pool matches N1 (Foodie); a no-pet fallback (pet hidden, Legend $30).
11. **One giver email:** C1's four quick emails are merged into one "Dave opened it" email with a live status link. A reaction is announced only after it's sent.
12. **"Remind me next year"** on birthday gifts (N9; one email a week before).
13. **Valentine's Day is the launch.** Christmas-only copy is replaced (B2, N3, N3b, N5, N6, N9). Christmas stays only as a test-ad variant.
14. **Foil is the brand.** Foil logo pill on the cover, landing and ad first frame (AD1). The link preview is a sealed foil card. The landing is dark and foil-led, not cream. SF Pro is dropped (the share sheet now uses Bricolage). Caveat is used only for the giver's signature. The reveal gets a full-bleed beat (B5a) before Claim appears.
15. **Paper:** 5 components (Foil card, Price summary, Progress bar, Sticker, Button) and 18 tokens (palette, fonts, radii), shown on the "DS Components" artboard.
16. **GPT's "before paid traffic" checklist and budget guardrail added**, and the margin is recomputed with Party as the recommended bundle.

## v1.1 / not now
Not built, on purpose (Tyler's call): group chip-in, send-back fee waiver, free $0 scratch notes, giver double reveal, live remote watching, printable cards.

## Tyler's final decisions built in
- The card is bought only when the recipient taps Claim (Reloadly first, Bitrefill as fallback), invisible to both sides.
- No brand swap. The giver picks a pool (it can exclude brands before the draw; the brand is drawn and locked at payment) or an exact brand.
- No group or office packs.
- $50 and **Party** are "Recommended". Nothing is ever pre-selected.
- The giver shares the link; we only send email.
- Valentine's Day 2027 is the launch occasion; Christmas is for test ads only.

## Prices (one version)
| Gift | Fee | Classic | Party (Recommended) | Legend |
|---|---|---|---|---|
| $25 | $15 | $40 | $62 | $74 |
| $50 (Recommended) | $20 | $70 | $92 | $104 |
| $100 | $30 | $130 | $152 | $164 |

Party = fake-out, song, announcer ($33 separately). Legend = all five ($55 separately; $30 with the pet part hidden when there's no pet photo). Singles: fake-out $6, song $15, announcer $12, trailer $12, pet $10. Pricing rule: you always pay the lower of the bundle or the singles you kept. Landing sample: $50 card + $20 + $6 fake-out = $76.

## Margin per order
Assumptions: card cost = face + 2% (Bitrefill retail shows 0–5% over face; Business pricing not public); Stripe 2.9% + $0.30; generation: card art $0.13 on every order, Party $1.62, Legend $3.07 (from scratch-gift-addons.md, incl. 10% re-render); $0.10 email/hosting allowance; 3% of orders refunded, losing Stripe fee and generation (“other”).

| Gift | Bundle | Revenue | Card cost | Stripe | Generation | Other | Kept |
|---|---|---|---|---|---|---|---|
| $25 | Classic | $40.00 | $25.50 | $1.46 | $0.13 | $0.15 | $12.76 |
| $25 | Party | $62.00 | $25.50 | $2.10 | $1.75 | $0.22 | $32.44 |
| $25 | Legend | $74.00 | $25.50 | $2.45 | $3.20 | $0.27 | $42.58 |
| $50 | Classic | $70.00 | $51.00 | $2.33 | $0.13 | $0.17 | $16.37 |
| $50 | Party | $92.00 | $51.00 | $2.97 | $1.75 | $0.24 | $36.04 |
| $50 | Legend | $104.00 | $51.00 | $3.32 | $3.20 | $0.30 | $46.19 |
| $100 | Classic | $130.00 | $102.00 | $4.07 | $0.13 | $0.23 | $23.57 |
| $100 | Party | $152.00 | $102.00 | $4.71 | $1.75 | $0.29 | $43.25 |
| $100 | Legend | $164.00 | $102.00 | $5.06 | $3.20 | $0.35 | $53.40 |

Blended kept per order (assumed mix: gifts 30/50/20 for $25/$50/$100; bundles 40/25/35 Classic/Party/Legend): $32.08 at +2% card cost ($33.13 at face, $30.51 at +5%). That's the break-even Meta cost per sale; keeping $10 per order allows about $22.08.

### v1.1 recompute: Party as the recommended bundle
Kept per order for each bundle, averaged over the assumed gift mix (30/50/20 for $25/$50/$100), from the table above: **Classic $16.73, Party $36.40, Legend $46.55**. At a $22 Meta cost per sale, Classic loses $5.27 per order, Party keeps $14.40 and Legend keeps $24.55.

| Mix (Classic / Party / Legend) | Kept per order | After $22 Meta cost per sale |
|---|---|---|
| v1 assumption (Legend recommended) 40/25/35 | $32.08 | $10.08 |
| GPT guardrail 70/20/10 | $23.64 | $1.64 |
| Party recommended, assumed 50/35/15 | $28.09 | $6.09 |
| Party recommended, assumed 40/45/15 | $30.05 | $8.05 |

The bundle mix after moving "Recommended" to Party is unknown. The two Party rows are illustrative assumptions, not data. GPT's 70/20/10 row is the guardrail. Not yet in the numbers: Legend at $30 without a pet, refunds above 3%, preview costs, support and referral credits.

## Budget guardrail (from GPT's audit)
- At a $22 acquisition cost, the v1 modeled mix leaves $10.08 per order. A 70% Classic / 20% Party / 10% Legend mix leaves only **$1.64** before other costs.
- Rule: don't scale spend until the measured bundle mix and contribution per visitor are known. If the live mix trends toward 70/20/10, cut the cost per sale or lift Party take-up before adding budget.
- Validate standalone extras, refunds, preview costs, support and referral credits before scaling.

## Before paid traffic (checklist, from GPT's audit)
- [ ] Verify supplier availability and costs (Reloadly and Bitrefill catalogs, fees, exact-amount stock). *Unverified today.*
- [ ] Rehearse delayed claims, duplicate taps, refunds, device changes and phone hand-back.
- [ ] Provide a saved status page, recovery and support.
- [ ] Resolve the open legal and consent questions (see For a lawyer).
- [ ] Reuse shared controls across Paper screens (components started in v1.1).
- [ ] Pixel + CAPI events firing and deduplicated (see Tracking plan), tested in the Instagram and Facebook in-app browsers.
- Then test: run five giver–recipient walkthroughs. Test the interactive landing, the shorter checkout and the replay separately. Track contribution per visitor, successful claims, refunds and new referred buyers per 100 claimed gifts within 30 days.

## Tracking plan (Meta Pixel + Conversions API + UTMs)
Every event fires from the browser (Pixel) and the server (CAPI) with the same event_id, so Meta deduplicates. UTMs (source, medium, campaign, content, term), fbclid/fbc/fbp and the referral code are captured on first landing, stored in the session, and written onto the order. Purchase value is sent as the order total in USD. Nothing has been set up; this needs a Meta Business account (not created).

| Event | Fires when | Meta mapping | Key params |
|---|---|---|---|
| landing_view | A1 renders | PageView + ViewContent | utm_*, referral_code, variant |
| amount_selected | An amount is tapped on N1 or Q0 | custom | amount (25/50/100), running_total |
| pool_selected | A pool or exact brand is chosen on N1 | custom | pool, exact_brand (bool), excluded_count |
| bundle_selected | Party, Legend or Classic is chosen on U1 (or Add Party on U4) | AddToCart (custom name) | bundle, bundle_price, running_total |
| checkout_start | The Apple Pay, Google Pay or card sheet opens on U4 | InitiateCheckout | value, currency, bundle |
| purchase | Stripe payment succeeds (server-confirmed) | Purchase | value (order total), currency USD, order_id, bundle, amount |
| link_shared | First share, copy or QR tap on N3 (a copied link is unconfirmed) | custom | method (share/text/email/copy/qr), scheduled (bool) |
| gift_opened | The recipient taps Tap to open (POST, not a page load) | custom (server only) | gift_id, minutes_after_open_time |
| claimed | The card code is issued | custom (server only) | brand, amount, supplier (internal only) |
| reaction_sent | The recipient taps Send (B8) | custom | type (video/note/sticker), public_ok (bool) |
| send_back | An order is placed from a "Send one back" or replay link | custom + Purchase attribution | referral_code, source (B8/C2/C3) |

*Unverified:* Meta's current limits on custom events and how Aggregated Event Measurement ranks them; Apple Pay and Pixel behavior inside Meta's in-app browsers.

## Stages
### 1. Meta ad (AD1)
- **Sees:** First frame = the foil logo and a sealed foil card with the crackle sound: "Every card is worth exactly $50. The brand is the surprise." Then the scratch loop and the sock fake-out (the meme). Valentine's is the launch creative; Christmas ("Too late to ship? Send a scratch.") is a test-ad variant only.
- **Automatic:** Pixel + CAPI and UTM capture per the Tracking plan.
- **Edge cases:** The ad opens in the Instagram or Facebook in-app browser. Every step through checkout has to work there (tested before launch).

### 2. Landing: try it yourself (A1 → A1b → A1c)
- **Sees:** Dark, foil-led page. A1: a sealed sample card, "Scratch this one", the "exactly $50" line, "Or tap to reveal", and "Send one · $70" always visible. A1b: the first scratch reveals the used sock ("Kidding."), then "Scratch again". A1c: the real reveal ($50, one brand plate), then "Make this one · $76" ($50 + $20 + $6 fake-out) or "Classic, no fake-out · $70"; "$25 cards: $40 · Refundable until it's opened".
- **Automatic:** landing_view; A/B test on the headline.
- **Edge cases:** Reduced motion: tap to reveal with fades. No drag needed anywhere (tap alternative). Brand names are text only (no logos until a lawyer clears them).

### 3. Quick send for repeat buyers (Q0)
- **Sees:** "Again, Tyler?" Amount, first name, Apple Pay. The last style (pool, bundle, timing) is shown and can be changed via "Customize".
- **Automatic:** Prefilled from the buyer's last order (their own choice, not a recommendation). Fires amount_selected, checkout_start, purchase.
- **Edge cases:** A pool brand that's out of stock is redrawn from the same pool.

### 4. Gift: value + pool or brand (step 1 of 3, N1, N2)
- **Sees:** Amount tiles $25 / $50 / $100 with their fees (nothing pre-selected; "Most people send $50"). Six pools (Surprise me, Foodie, Treat yourself, Gamer, Home & maker, Out & about), "Exclude" (N2), and "I know exactly what they want". A running total from the first tap. Example flow: $50, Foodie.
- **N2:** Switch off any brand in the pool before the draw. No-swap rule: "The brand is drawn and locked when you pay. Dave can't trade it, and you can't re-draw. Value stays exactly $50."
- **Automatic:** The catalog cache only shows brands that offer the exact amount. Exclusions are stored on the order; the draw runs at payment over the remaining brands. A pool needs at least 3 brands left after exclusions (assumed rule).
- **Edge cases:** Out of stock at payment: redraw from the remaining brands; for an exact brand, "unavailable right now, pick another or choose its pool".

### 5. Names & note (step 2 of 3, A3)
- **Sees:** Their first name, your name, occasion chips (Valentine's, Birthday, Thank you, Congrats, Just because, More…), and the note (140 characters) with the giver's signature in Caveat. "+ Photo (optional)" and "10 s video instead" live inside the note card (photo + note merged). Running total.
- **Automatic:** Moderation on names, note and photo.
- **Edge cases:** Long names truncate gracefully (test up to 20 characters).

### 6. Review & pay (step 3 of 3, U4; U5 on desktop)
- **Sees:** To / from, opens (default: right away), delivery (you share the link), extras (None · Classic, with "Add Party +$22"), then the price summary ($50 gift card · Foodie pool (brand hidden) + $20 = $70) and "Fully refundable until Dave opens it." Apple Pay / Google Pay / card.
- **Optional side trips** (each shows an "Optional" chip and returns to Review): Extras (U1 → U2 → U3, A4 photos), Timing (N5).
- **Automatic:** checkout_start, purchase (value = total). Stripe PaymentIntent with Radar; on success the pool brand is drawn and locked, render jobs queued, receipt email sent.
- **Edge cases:** Declined card: stay with everything kept. Radar flag: payment can succeed, but the gift goes to risk_hold.

### 7. Optional extras (U1, U2, U3, A4)
- **Sees:** "Make it a party?" Party (Recommended sticker, not selected), Legend and Classic, each with its contents spelled out. "Skip this and Dave still gets the full $50 scratch." The running total shows the price now and with each bundle.
- **Automatic:** bundle_selected. Price rule: the lower of the bundle or the singles kept, so removing an extra never raises the price. No pet photo: the pet part is hidden and Legend is $30.
- **Edge cases:** A rejected photo gets a friendly reason and a retry.

### 8. Optional timing (N5)
- **Sees:** "When can Dave open it?" Either "As soon as Dave gets it" or "On a set time" (Feb 14 · 8:00 AM or pick a time), with Dave's time zone always shown. Delivery: "I'll send the link" or "Email it to Dave at 8:00 AM" (one email, nothing else).
- **Automatic:** One absolute instant (UTC) plus the recipient's IANA time zone.
- **Edge cases:** Times in the past are blocked; DST handled by the time-zone database.

### 9. Render queue (N9 gift manager)
- **Sees:** “Your Legend is rendering” with live progress, then previews with one free re-roll per add-on.
- **Automatic:** fal, MiniMax and ElevenLabs jobs via webhooks; automatic quality checks (duration, speech-to-text name check); retry → fallback model → refund that add-on via Stripe and email the giver. Clips are trimmed to the sequence lengths (pet 6 s, announcer 8 s pre-scratch).
- **Edge cases:** Not done by open time: the gift still opens; missing clips slot into Extras when ready.
- **Solves:** I-21, I-02
- **v1.1:** N9 also shows "Remind me next year" on birthday gifts (one email a week before the date).

### 10. Ready to give (N3)
- **Sees:** "Ready to give." The opening time sticker ("Opens Feb 14 · 8:00 AM Dave's time"; send now, it stays sealed). If extras are still rendering: a checklist of what's ready, "Wait · email me" or "Share now", and the remedy: "If the song isn't done when Dave opens, it shows up in Extras after the reveal. If it can't be made, that extra is refunded automatically." Then Share it, plus Text, Email, Copy and In person; "Peek at the brand" (off), "Email me when Dave opens it" (on).
- **Automatic:** link_shared on the first share, copy or QR tap (a copy is logged as unconfirmed). Sharing, scheduling, rendering, payment and redemption are tracked as separate states.
- **Edge cases:** Revoke in N9 before opening issues a new token.

### 11. Give in person (N4, N4b, N11)
- **Sees:** Mode A (default): a big QR code over the sealed card; the recipient scans with their own phone; the giver's screen mirrors “Dave is scratching…”. Mode B: “Hand it over”, a locked recipient-only mode on the giver's phone, ending with “Put this card on your phone” (QR or email-me).
- **Automatic:** QR encodes the same gift link. Mode B uses a short-lived session token; the code is re-masked and wiped from the giver's phone 2 minutes after handoff.
- **Edge cases:** Scheduled gift: “Unlocks 8:00 AM”, with “Unlock now” for the owner. No data: Mode B works on the giver's connection.
- **Solves:** I-34

### 12. Link preview and open (B0, B1, N6, N10)
- **Sees:** Preview: sealed foil card image (no text in the image), “Tyler sent you something to scratch”. B1: “For Dave, from Tyler” + Tap to open. If early: N6 sealed countdown with add-to-calendar and optional “remind me” email; the trailer can play as a teaser. If already opened elsewhere: N10.
- **Automatic:** A page load never changes state (link previews, crawlers and email scanners can't use the gift up). Tap to open = POST that binds the gift to this device (status opened) and asks for camera consent next.
- **Edge cases:** Forwarded before opening: whoever taps first gets it; the giver sees “Opened 8:02 AM on an iPhone”. Recipient outside the US: soft notice; the giver can refund.
- **Solves:** I-24, I-23, I-31
- **v1.1:** The link preview is the sealed foil card (the brand asset). gift_opened fires on Tap to open. "Skip to my card" shows from B1 on.

### 13. Camera consent (B3)
- **Sees:** “Film your reaction for Tyler?” Yes, film me / Skip. Asked before any clip plays, so the intros get filmed too.
- **Automatic:** getUserMedia only after Yes; recording stays on the device until they tap Send.
- **Edge cases:** Declined or unsupported (some in-app browsers): continue with no recording and no guilt.
- **Solves:** I-29
- **v1.1:** B3 says up front: "Recording stops at the reveal, before any code shows."

### 14. Intro sequence (N7, N7b)
- **Sees:** Pet entrance 2 s (the full clip moves to Extras), the note, then the announcer cue (8 s). "Skip to my card" is always visible.
- **Edge cases:** No pet photo: the pet step is hidden. A video that fails to load skips after 3 s.

### 15. Note, scratch and fake-out (B2, B4, N8)
- **Sees:** "Happy Valentine's, Dave." (copy follows the occasion), then the scratch (REC indicator while filming), the sock fake-out, and "Reveal the real one". "Skip to my card" on every screen.
- **Automatic:** The scratch auto-completes at about 55–60% cleared; a Reveal button for accessibility.

### 16. Reveal (B5a beat, then B5)
- **Sees:** B5a: one full-bleed beat (about 1.5 s): $50, the brand plate, confetti, no buttons. Then B5: "Picked by Tyler from the Foodie pool", the song, "Claim your $50". Footer: "Recording stopped · code shows after Claim".
- **Automatic:** Recording stops at the reveal; nothing after it is filmed.

### 17. Claim = card purchase (N11a wrapping, B7)
- **Sees:** A 1–3 second “wrapping your card…” animation, then the code.
- **Automatic:** Reloadly POST /orders (productId, quantity 1, unitPrice = face value, customIdentifier = claim ID, senderName; no recipient email or phone). SUCCESSFUL → GET /orders/transactions/{id}/cards. PENDING/PROCESSING → poll up to 2 min. FAILED/REFUNDED → Bitrefill POST /v2/invoices (payment_method balance, auto_pay true, send_email false, webhook_url) → GET /orders/{id} redemption_info. Before any retry, check for an existing order with the same claim ID. Status claimed.
- **Edge cases:** Both fail: keep the reveal, show “Your card's being wrapped. It'll be right here in a few minutes”, offer email-me, alert the admin queue (status claim_failed → manual buy). Unresolved after 24 h: refund the giver's gift value. Risk hold: “unwrapping…” until cleared.
- **Solves:** I-17, I-18, I-16
- **v1.1:** claimed fires server-side when the code is issued.

### 18. Code and how to use (B7)
- **Sees:** $50 Chipotle, the code masked until “Show code”, PIN, Copy, “Open Chipotle”, a 3-line how-to, and “Email me a copy”. Extras shelf: the trailer, song download, any late clips.
- **Automatic:** Code encrypted at the field level, never logged; how-to rewritten from Reloadly's redeemInstruction or the brand's own steps; no supplier name anywhere.
- **Edge cases:** New phone: the email copy, or the giver re-issues before the code is shown. No Apple Wallet in v1.
- **Solves:** I-31, I-32, I-33

### 19. Say thanks (B8)
- **Sees:** "Say thanks to Tyler?" Private by default: send my reaction video (ends before the code), write a note, or send a sticker. A separate toggle: "Tyler can also post it publicly" (off by default; no code, link or amount is ever in the clip). Delete my video · Send one back to Tyler.
- **Automatic:** reaction_sent only when Send is tapped. Public consent is stored separately from the send.

### 20. Back to the giver (C1, C2, C3)
- **C1:** One email, "Dave opened it", with a live status link (opened → scratching → revealed → claimed → reaction sent). The next email comes only when a reaction is actually sent.
- **C2:** Split-screen 9:16 export: face on top, scratch below, end card "Who would fall for this?". "Show the gift amount" is off by default. Public posting needs Dave's separate yes. Share the split-screen video, share the replay link, or thank Dave.
- **C3:** A spoiler-free replay anyone can scratch, camera-free: no names, amount, code or real gift link. It ends with "Who would fall for this? Send one".

### 21. Referral and send one back (B8, C2, C3)
- **Sees:** Recipient: “Send one back” starts at step 1 with Tyler's name prefilled. Shared clips carry a referral code (credit amount is a Tyler decision; $5 was an assumption).
- **Automatic:** Attribution from the code to the new order.
- **Edge cases:** No group packs or bulk sending anywhere.
- **Solves:** I-15, I-36
- **v1.1:** send_back is attributed from B8, C2 and C3. The referral credit is still Tyler's call (the fee waiver is "not now").

## Gift status
- **Paid**: Stripe succeeded, brand locked
- **Risk hold**: Radar flag; share OK, purchase waits
- **Scheduled**: Open time in the future
- **Ready**: Openable now
- **Delivered**: Shared, copied, QR shown, or email sent
- **Opened**: Tap to open bound a device
- **Revealed**: Scratched; brand shown
- **Claiming**: Buying the card
- **Claimed**: Code shown
- **Failed**: Both suppliers failed; manual buy
- **Refunded**: Gift value returned
- **Revoked**: Token killed before opening

Transitions: paid → sched (open time later); paid → ready (right now); paid → risk (Radar flag); risk → ready (cleared); risk → refunded (dispute or fraud); sched → deliv (shared early); ready → deliv (shared); sched → ready (time arrives); deliv → opened (Tap to open (after time)); opened → revealed (scratch); revealed → claiming (tap Claim); claiming → claimed (Reloadly or Bitrefill OK); claiming → failed (both fail); failed → claimed (manual buy); failed → refunded (24 h unresolved); deliv → revoked (giver revokes); deliv → refunded (refund before open).

## Emails (no texts, ever)
| Email | To | Trigger | Contains |
|---|---|---|---|
| Receipt + manage link | Giver | Payment succeeds | Total, what's inside (brand hidden unless they peek later), refund rules, link to N9 |
| Add-ons ready | Giver | All renders pass checks | Previews, one re-roll each |
| Add-on couldn't be made | Giver | Render fails after fallback | That add-on refunded automatically; the gift still works |
| It's time to send | Giver | Open time arrives and the link hasn't been shared | One-tap share link |
| Not opened yet | Giver | 24 h, 3 d and 7 d after open time, unopened | Resend, copy link, revoke, refund |
| Dave opened it | Giver | Status opened | One email with a live status link (opened → scratching → revealed → claimed → reaction). Replaces the separate opened and scratched emails |
| Dave's reaction | Giver | Recipient taps Send (never before) | Reaction link (its own token); public-use consent state |
| Remind me next year | Giver | A week before a birthday gift's date, if on | One-tap start of a new gift |
| Card on its way | Giver | Claim delayed > 15 min (supplier or risk hold) | Reassurance; no action needed |
| Refund / revoke confirmation | Giver | Refund or revoke done | Amounts and what happens to the link |
| Still unopened after 12 months | Giver | 12 months unopened | Resend or refund the gift value |
| Your gift from Tyler | Recipient | Open time, only if the giver chose email delivery | Same preview copy as the link (no amount or brand) |
| Reminder: still sealed | Recipient | 3 days after email delivery, unopened (once) | The link again |
| It's open now | Recipient | Open time, only if they tapped “Remind me” on the countdown | The link |
| Your code (copy) | Recipient | They tap “Email me a copy” at claim | Brand, code, PIN, how to use |

## All 38 audit issues → v1 fix
| ID | Severity | Issue | v1 fix | Where |
|---|---|---|---|---|
| I-01 | High | Landing and cover still sell the old price: “from $30 · $20 gift + $10 card & delivery”. New pricing is $25/$50/$100 gifts with $15/$20/$30 fees. | One price table: $25+$15, $50+$20, $100+$30. Landing strip “$50 gift + $20 · from $40”. | A1, 00 Cover |
| I-02 | Medium | Landing says “Arrives in seconds” and leads with “Too late to ship?”, but the Legend default includes renders that take minutes, and render times aren't published. | “The scratch is ready instantly; add-ons in a few minutes.” Late add-ons slot into Extras and never block the gift. | A1, U4, N7 |
| I-03 | Medium | The landing artboard doesn't show the add-ons, even though they make the margin. The add-ons funnel step 2 says it should tease them. | Looping add-on band on the landing. | A1 |
| I-04 | Medium | Meta ads open in the Instagram or Facebook in-app browser. Apple Pay, camera and microphone can be limited there. The outline only plans around TikTok. | Checkout through Stripe works in Meta's in-app browsers (launch test); only the camera step suggests Safari. | Stages 1, 15 |
| I-05 | Medium | Mock brands (Snack Run, Glowbar, Trailhead) on the cover, A1 and A2, but real brands (Sephora, REI, DoorDash, Target) on B5–B7, C1 and C2. | Real names only for brands the audit verified on supplier listings, as plain text tiles; logos are a lawyer item. | 00 Cover, A1, N1, N2, B5 |
| I-06 | Critical | Four price systems: A2/A7/D1 $30/$60, outline “$30 and $60”, suppliers doc $25/$55/$60, add-ons doc $15/$20/$30. | Every artboard, doc and email reads from one config table; old docs marked superseded. | All |
| I-07 | Critical | Default contradiction: the outline says the $50 pack “must not be pre-selected” and “no pre-checked upsells”, but Tyler wants the bigger pack as default and U1 pre-selects Legend. | Tyler: $50 and Legend carry “Recommended” stickers; nothing is pre-selected. | A2, U1 |
| I-08 | High | Step counters clash: A2–A6 run 1/5…5/5, A7 is 5/5, then U1 3/5, U2 3/5, U3 4/5, U4 5/5. A3–A6 and U1–U4 have no agreed order. | One 6-step order with consistent counters: Amount, Who, Mystery, Add-ons, Personalize, When. | A2–N5 |
| I-09 | High | Two checkout screens (A7 and U4) itemize different things. | A7 retired; U4/U5 is the only cart. | U4, U5 |
| I-10 | Critical | No step lets the giver choose what's in the mystery (pool or exact brand). That's Tyler's ask 5. | N1 pool picker plus exact-brand search, with brand walls. | N1, N2 |
| I-11 | Critical | A3 requires the recipient's mobile or email and “Send it by Text/Email”, which assumes we deliver. Tyler's model is a link the giver shares. | A3 asks first name, your name and occasion only; recipient email is optional on N5 for email delivery. | A3, N5 |
| I-12 | Medium | Photos get uploaded up to three times (A4 card art, U3 trailer photo, U3 pet photo), and only the trailer has a consent box. | One photo tray with roles and a single consent line. | A4, U3 |
| I-13 | High | The outline's “Not in v1” still lists “AI-generated video or voice”, which contradicts four of the five add-ons. A4's AI card art is a free sixth generation that isn't in the margin math. | “Not in v1” corrected; card art costed (3 × $0.04, included in the fee). | A4, margin table |
| I-14 | Low | Note length: the outline says 280 characters, A5 shows 34/140. | 140-character note everywhere. | A5 |
| I-15 | High | Group packs (D1, D2) still use $10 per card and ignore add-ons, pools and how 12 links get delivered. | Tyler: group and office packs removed entirely (D1, D2 deleted; no group upsell). | Removed |
| I-16 | High | Margin math assumes cards cost face value. Bitrefill's public store sells a $100 Amazon card for $102 and a $50 for $52.51, and Reloadly product data has a senderFee field (its sample shows 1%). Business rates aren't public. | Margin uses card cost = face + 2% (assumption; 0% and 5% sensitivity); pools prefer brands at or below face. | Margin table, stage 5 |
| I-17 | High | We charge the full gift value upfront and buy the card at claim, so we hold customer money for days or months. No ledger, reserve or refund-window logic is defined. | Gift-value liability ledger; supplier prepaid balances topped up by rule; refunds defined; legal items to a lawyer. | Stages 10, 19 |
| I-18 | High | Fraud: gift products attract stolen cards. Only Stripe defaults and vague order caps are mentioned. | Radar, caps ($100/card, $300/buyer/day, assumption), risk_hold delays only the card purchase, and a dispute before claim revokes the link. | Stages 3, 10, 19 |
| I-19 | Medium | Refunds for failed add-ons and unopened gifts aren't in the margin model. Whether Stripe keeps its fee on a refund is unverified. | 3% refund leakage assumption in the margin math. | Margin table |
| I-20 | Critical | A8 “It's flying… we'll ping you” assumes we sent it. There's no link, share sheet, copy, QR code or in-person option. | N3 Ready to give: share sheet, text, email, copy, in person. | N3 |
| I-21 | High | U4 promises “preview and re-roll once before it sends”, but there's no screen for preview, re-roll, resend, revoke or changing the time. | N9 gift manager: status, previews, re-roll, resend, revoke, change time, refund. | N9 |
| I-22 | Medium | C1 is a text to the giver (“Reply STOP”), but the flow never collects the giver's phone, and sending texts at scale needs carrier registration (not checked). | Tyler: we never text; email only (receipts, reminders, optional email delivery). | C1, email list |
| I-23 | High | B0 shows scr.gift/m/k7Q2 (4 characters, guessable), and C1's reaction link reuses the same token (r/k7Q2). | 22-character base62 tokens (~128 bits), hashed, separate per role. | B0, N3, C2 |
| I-24 | High | Nothing stops link-preview crawlers or email link scanners from counting as “opened” or claiming the gift. | A page load never changes state; Tap to open (POST) binds the gift to one device. | B1 |
| I-25 | High | A6 says “Text goes out in seconds” and guesses the time zone from the phone number. Neither works when the giver shares the link. | N5: open time in the recipient's explicit time zone; the giver shares any time. | N5, N6 |
| I-26 | High | There's no domain yet. “scr.gift” is a placeholder, and a scam-looking link kills gift-card trust. | Domain still a Tyler decision; mocks show “scratch.link” as a placeholder. | B0 |
| I-27 | High | The recipient flow has no screens for the add-ons: no intro clip, no fake-out layer, no song at reveal, no “extras”. | Recipient add-on screens: N7 intro player, N8 fake-out, song state on B5, Extras on B7. | N7, N8, B5, B7 |
| I-28 | Medium | B4's “Layer 2 of 3” photo layers clash with the fake-out layer, and Legend stacks three intro videos (about 30 s or more) before anyone scratches. | Pre-scratch at most ~14 s (pet 6 s + announcer 8 s), skip always visible; trailer moved to teaser and Extras. | N7, N7b |
| I-29 | Low | The camera consent (B3) comes after the note, so reactions to the intros never get filmed. | Camera consent right after Tap to open. | B3 |
| I-30 | High | The swap scope is undefined. B6 lists brands from every category, says nothing about the pool or a giver-picked brand, and doesn't filter by amount (Steam on Bitrefill tops out at $50; Netflix shows only $30 and $60). | Tyler: no swap in v1; the giver's pick is final; B6 removed; swap copy removed. | B5 (B6 removed) |
| I-31 | High | B7 “Saved to this link. Come back anytime.” but there's no account. Recovery on a new phone isn't defined. | “Email me a copy” at claim; the giver can re-issue only while the code is hidden; N10 explains. | B7, N10 |
| I-32 | Medium | No brand-specific “how to use” on claim. Reloadly products include redeemInstruction text and Bitrefill pages carry per-brand steps. | 3-line how-to per brand plus “Open [brand]”. | B7 |
| I-33 | Low | Apple Wallet is in the outline's B7 spec but not the artboard, and it's still an open question. | No Apple Wallet in v1. | B7 |
| I-34 | Medium | The in-person reaction isn't defined: the recipient may scratch on the giver's phone, or with the giver filming. | In-person QR mode and hand-over mode, with clear reaction rules. | N4, N4b, N11 |
| I-35 | Medium | Who owns and can post the reaction clip, minors, and how long photos, voice and pet videos are kept are all still open. | Clips kept 90 days, inputs 30 days after claim (assumption); sharing is the giver's tap after the recipient taps Send; lawyer list. | B8, C2 |
| I-36 | Low | Shared clips have no watermark or referral link on the screens, though the add-ons funnel step 13 relies on them. | End card + referral code burned into exported clips. | B8, C2 |
| I-37 | High | Refund wording assumes “until delivery”. With shared links, delivery has no clear moment. | Refundable until opened (gift + fee); add-ons until previewed; after the code: replacement only. | U4, N9 |
| I-38 | High | Expiry and unopened rules aren't set anywhere. | Link has no expiry in v1; refund offer at 12 months unopened; CARD Act question to a lawyer. | N9, emails |

## Screens (v1.1: 40 artboards + DS Components)
- Reworked: A1 Landing, N1 Mystery picker, N2 Brand wall, A3 Who & occasion, U4 Cart, U1 Add-on bundles, N5 When & how, N3 Ready to give, C1 Giver emails, C2 Reaction clip, B8 Send reaction
- Edited: 00 Cover, U2 Add-on gallery, U3 Add-on details, A4 Photo tray, U5 Cart desktop, N3b Share sheet, N4 In person QR, N11 Hand-back, N9 Gift manager, N6 Sealed countdown, N10 Already opened, B1 Tap to open, B3 Reaction consent, N7 Pet hands it over, B2 Note, N7b Announcer cue, B4 Scratch, N8 Fake-out, B5 Reveal, B7 Claim
- Added: AD1 Ad first frame, A1b Landing fake-out, A1c Landing reveal, Q0 Quick send, C3 Spoiler-free replay, B5a Reveal beat, DS Components
- Removed: A2 Gift amount (merged into N1), A5 Note (merged into A3)
- Unchanged: N4b Hand it over, B0 Link preview, N11a Wrapping

### v1 screen history
- Changed: 00 Cover, A1 Landing, A4 Photo tray, A5 Note, U1 Add-on bundles, U2 Add-on gallery, U3 Add-on details, U4 Cart, U5 Cart desktop, B0 Link preview, B1 Tap to open, B2 Note, B3 Reaction consent, B4 Scratch, B8 Send reaction, C2 Reaction clip
- Rebuilt: A2 Gift amount, A3 Who & occasion, B5 Reveal, B7 Claim, C1 Giver emails
- Added: N1 Mystery picker, N2 Brand wall, N5 When & how, N3 Ready to give, N4 In person QR, N4b Hand it over, N9 Gift manager, N6 Sealed countdown, N7 Pet hands it over, N7b Announcer cue, N8 Fake-out, N11a Wrapping, N10 Already opened, N11 Hand-back, N3b Share sheet
- Removed: A6 Delivery (replaced by N5), A7 Checkout (U4 is the only cart), A8 Confirmation (replaced by N3), B6 Swap (no swap in v1), D1 Group builder, D2 Shared board

## For a lawyer
- Lottery and sweepstakes: equal-value gifts, “Surprise me” drawing a brand at checkout from an equal-value pool, and the fake-out gag always followed by the real gift (Thompson Coburn grab-bag post; California Penal Code 319).
- CARD Act and Reg E §1005.20: is our gift a gift certificate? Expiry, dormancy and the no-expiry link policy.
- Holding gift value until claim: money transmission, FinCEN prepaid access thresholds, state money-transmitter laws.
- Unclaimed property and escheat for never-opened gifts; refund policy wording (refundable until opened, add-ons until previewed).
- “Recommended” labels and paid bundles (no pre-selection); EU rules if we ever sell there.
- Brand names and logos in ads, the landing, brand walls and mockups (trademark, nominative use, each brand's gift card terms).
- Supplier reseller terms: Reloadly may need to approve how its terms appear in ours; Bitrefill Business terms aren't public.
- Likeness and consent for uploaded photos (card art, trailer), minors, takedowns; reaction clip ownership and posting.
- Music and voice licensing for generated songs and voices; no voice clones or soundalikes.
- Email marketing rules (CAN-SPAM) for reminder emails; recipient emails only when the giver chose them.

## Unverified
- Reloadly US catalog, discounts and sender fees (not public without an account).
- Bitrefill Business catalog and pricing; brand ranges come from Bitrefill's public US store (checked Dec 16, 2026).
- Whether Reloadly accepts an order with no recipient email or phone.
- Real card cost vs face: Bitrefill's retail store shows Amazon at about 2% ($100 → $102) and 5% ($50 → $52.51) over face; others checked (Sephora $120, REI $500) at face. The margin table assumes +2%.
- Add-on render times (not published); trimmed clip lengths lower generation cost, so the costs used are upper bounds.
- Apple Pay and camera behaviour inside Meta's in-app browsers.
- Whether Stripe returns its fee on refunds.
- Email sending cost (Resend pricing not checked); the $0.10/order allowance is an assumption.

## Still Tyler's call
- Referral credit (the send-back fee waiver is "not now").
- The minimum number of brands left in a pool after exclusions (3 is an assumption).
- The short domain for gift links (mocks use “scratch.link” as a placeholder).
- Referral credit amount ($5 was only an assumption).

## Design files
Paper file "Scratch Gift — v1 full flow" (ID 01MA15MA1J7EG3E8E3HK2B6QYM, edited in place to v1.1). Source: /workspace/scratch-gift-paper/artboards.json (40 artboards), screens/*.html (v1 copies in screens/_v1_backup/, removed screens in screens/_removed_v1/), paper-ids.json. Overviews: exports/v1_1-cover.png, v1_1-buyer.png, v1_1-giver.png, v1_1-recipient.png, v1_1-cart-desktop.png. Paper screenshots: exports/v1_1-<screen>.png.
