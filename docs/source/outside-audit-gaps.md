# Scratch Gift audit: gaps and growth ideas

Dec 17, 2026 · @Tyler Donahue

## Bottom line

The design is genuinely strong. The tone (“Pick the chaos”, the used-sock fake-out, “Biscuit hands it over”), the foil card, the sealed countdown and the reaction loop are all better than most shipped gift products. The risks are not in the craft. They are in four places: sweepstakes-sounding copy, a price that shocks at the cart, no ad tracking at all, and a share loop with too many drop-off points. Fix those before polishing anything else.

What I reviewed: the Paper file “Scratch Gift — v1 full flow” (36 screens), the 15-page workflow PDF, the three flow PNGs, and the existing “Scratch Gift Audit.html” design review in the folder. There is no code, hosting, database, analytics or print spec yet. Paper is the only design source (the PDF references a /workspace/scratch-gift-paper/ folder that isn’t on your Mac).

**Do these three first:**

1. Remove “Every card wins” and the slot-reel brand stack from the cover and landing.
2. Add Meta Pixel + Conversions API and a funnel event plan before any paid traffic.
3. Build a free “scratch note” ($0 card, message only) as the growth engine, with paid gift cards as the upgrade.

## The workflow today

**Giver:** Meta ad → Landing (A1) → Amount (A2) → Who & occasion (A3) → Mystery pool or exact brand (N1, N2) → Add-on bundles and gallery (U1, U2, U3) → Photo style (A4) → Note (A5) → When & how (N5) → Cart and Stripe/Apple Pay (U4) → Add-ons render → Ready to give (N3): share sheet, copy link, or in-person QR (N4).

**Recipient:** Link preview (B0) → Sealed countdown if scheduled (N6) → Tap to open (B1) → Camera consent (B3) → Pet intro (N7) → Note (B2) → Announcer (N7b) → Scratch (B4) → Fake-out (N8) → Reveal + song (B5) → Wrapping (N11a) → Claim code (B7) → Send reaction (B8).

**After:** Giver gets emails (C1) and the reaction clip (C2), can share it with an end card. Recipient sees “Your turn: send Tyler a scratch”.

**Economics (from the PDF):** $25/$50/$100 gift plus $15/$20/$30 fee. Bundles: Classic $0, Party $22, Legend $34. Blended keep about $32 per order, which is also the break-even Meta cost per sale. The card is only bought at Claim (Reloadly, Bitrefill as backup).

## Biggest gaps, ranked by impact vs effort

| # | Gap | Impact | Effort | Fix |
| --- | --- | --- | --- | --- |
| 1 | “Every card wins” + three brands stacked like a slot reel (cover, A1) reads as a sweepstakes | High (legal) | Low | “Every card is worth exactly $50. The brand is the surprise.” Show one brand on the hero. |
| 2 | No Pixel, CAPI, UTMs or event plan anywhere | High | Low | Define events: landing\_view, amount\_selected, bundle\_selected, checkout\_start, purchase, link\_shared, gift\_opened, claimed, reaction\_sent, send\_back. Pass purchase value to Meta. |
| 3 | Both “Recommended” picks land at $104 to give $50 | High | Low | Anchor on Party. Show a running total from A2 onward. Frame Legend against flowers or an edible arrangement, not a gift card. Classic (about $16 keep) loses money at real ad costs. |
| 4 | Share loop: camera consent → film → send → giver posts → viewer acts | High | Medium | Add the split-screen export and a camera-off version (see ideas). Decide the referral credit. |
| 5 | Christmas-only screens, nothing built, Dec 16 | High | Low | Treat Valentine’s Day as launch. Use Christmas for test traffic and creative only. |
| 6 | PDF export has collapsed “Stage by stage” sections and a cropped status diagram | Medium | Low | Re-export expanded. Anyone building from it is missing the edge cases. |
| 7 | Paper file has no tokens or components, 5 typefaces | Medium | Medium | Componentize the foil card, price summary, progress bar, sticker and buttons. Drop SF Pro from the brand set (system only). |
| 8 | About 11 giver steps to checkout | Medium | Medium | Collapse photo + note into one screen, make add-ons skippable with one tap, and offer “Quick send” (amount → name → pay) for repeat buyers. |

## Screen-level fixes in the Paper file

- **Step counters clash.** U1 says 4/6, A4 says 5/6 and “Step 5”, and A5, U3 and N5 come after that. Use one consistent dot bar.
- **Gendered copy.** A4 “Make it look like him”, N3 “Email me when he opens”, A5 “What Mom sees”. Use the recipient’s name.
- **Internal note on a customer screen.** N2 says “Logos need a lawyer’s OK first”, and its “?” tile looks like an eighth brand.
- **N5** “Right now · Default after Dec 24, 6 PM” is confusing. Say what will actually happen.
- **Recording during the code.** B4/N8 show REC. Stop recording at the reveal, before any code or PIN appears on B7.
- **C2 burns “$50 Chipotle” into the shareable clip.** That puts a dollar amount in public and spoils the joke for viewers. Make the amount optional, default off.
- **C1 sends four emails in four minutes.** Merge into one “Dave opened it” email with a live status link.
- **Recipient taps about 9 screens before the code.** Keep a visible “Skip to my card” on every screen.
- **Cart says “Foodie pool”** while the N1 example selects “Surprise me”. Keep the example flow consistent so devs don’t build the wrong default.
- **Pet delivers it** needs a pet photo. Show what happens when the giver has no pet (stock pet? hidden?).

## Design and visual direction

The “Candlelit Foil” direction is distinctive and worth keeping: Ink #16131C, Paper #F5EEE3, Ember #FF5A36, Candle #FFC27A, heavy Fraunces headlines and DM Mono labels. It reads as a gift, not a fintech app.

**What works**

- The light builder and dark recipient side. Wrapping happens in daylight, opening happens with the lights down. This is the best idea in the file.
- The characters (sock, pet, announcer) have real personality.
- The iridescent foil card is the most recognizable asset you have.

**What to change**

- **Make the foil the brand.** Today the logo is a script wordmark and foil only appears on cards. Put the foil texture and the “crackle” sound on the logo, link preview and first frame of every ad, so a one-second glance reads as Scratch Gift.
- **Less cream, more foil and dark.** Cream plus orange is a common DTC look right now. The foil and the dark reveal screens are what set you apart, so push more of them onto the landing.
- **Simplify the landing (A1).** It shows two phones, three brands, five add-on tiles, an emoji and a price strip at once. Give the first screen to a single scratch the visitor can do themselves, and fix the mismatch between a $50 card and “from $40”.
- **Let the reveal breathe (B5).** Full-bleed, no UI for one beat before “Claim” appears. That frame is what people will screenshot.
- **Fewer typefaces.** Drop SF Pro and limit Caveat to the giver’s signature.

**Physical paper:** nothing printed exists yet (no stock, size, scratch coating or printer). See idea 7 below for the cheapest first step.

## Ways to make it pop and spread

Ranked by viral leverage vs effort.

1. **Free scratch notes.** A $0 card with just a message. Every recipient sees “Make one”. This is the e-card growth model, and it gives the recipient a free way to send one back instead of a $40 ask. Paid gift cards become the upgrade.
2. **Make the fake-out the meme.** A free gag library (used sock, “IOU one hug”, “1 car wash, by me”), user-submitted gags, and AI custom fake-outs as the paid tier. The sock moment is what the ads should be built on.
3. **Split-screen 9:16 export.** Face on top, scratch below, end card “What was underneath?” That’s the format that travels on TikTok and Reels. Also export a screen-only version when the camera is off, since in-app browsers often block the camera.
4. **Let the giver watch live, remotely.** N4 already has “Live: Dave is scratching… 62%” for in-person. Do it over the link too: the giver sees progress and the reveal in real time and can send an emoji back. Now the giver has something to post.
5. **Double reveal for “Surprise me”.** The giver scratches their own small card to learn which brand was drawn. A second moment and a second share.
6. **Send-back credit as a waived fee.** “Scratch one forward within 7 days, no $20 fee.” Costs margin, not cash, and settles the open referral question.
7. **Printable card for in-person gifts.** A PDF with the QR and a spot for a scratch-off sticker, for stockings and dinner tables. Something physical under the tree, no shipping. Pre-printed retail or B2B scratch cards can come later.
8. **Lead the ads with the pet.** “Biscuit hands it over” is the add-on no one else has. Shoot the pet and the sibling-prank concepts from the existing audit HTML first.
9. **Yearly reminders.** “Remind me next year” on birthday gifts turns one purchase into a repeat.
10. **Group “chip in” for v1.1.** You cut it from v1, which is right, but every contributor sees the product, so keep it on the list.

## Decided vs still open

**Decided:** card bought at Claim, no brand swap, no group packs, Recommended labels with nothing pre-selected, email only (no SMS).

**Still open:** gift-link domain (mocks use “scratch.link”), referral credit amount, Reloadly and Bitrefill catalogs and fees, Apple Pay and camera behavior in Meta’s in-app browsers, Stripe fee on refunds, add-on render times, and the lawyer list (sweepstakes, CARD Act, money transmission, escheat, brand logos, likeness and minors, music and voice).

## Note on “paper”

I read “paper” as the Paper design file and reviewed it screen by screen. If you meant physical cards or card stock, there is nothing printed in the project yet. Idea 7 is the cheapest way to start there.
