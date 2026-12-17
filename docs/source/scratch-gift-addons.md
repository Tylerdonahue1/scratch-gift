# Scratch Gift: add-ons, pricing and funnel (Dec 16, 2026)
Research only. Nothing generated, bought, or signed up for. Legal items need a lawyer's review.
Page: https://cursor.com/canvas/store-5732fc69-e4c0-402d-9095-2df399eafb7b/2773c41b-0e1f-4e10-8b71-8ef950331828

## Summary
The fee scales with the gift ($15 on $25, $20 on $50, $30 on $100). Add-ons carry the margin. Generation costs range from about $0.01 (fake-out) to about $1.30 (announcer) per order; Legend ($34) costs about $3.07 to make. Blended kept per order is about $33.40 (assumed mix), which supports a Meta cost per sale of about $33 at breakeven, or about $23 while keeping $10 per order. Classic-only keeps about $18.

## A. Add-ons
| Add-on | Price alone | Cost/order | Difficulty | Build time | Fallback |
|---|---|---|---|---|---|
| Fake-out scratch | $6 | ≈ $0.00–0.01 | 1 / 5 | 2–3 days | LLM fails → library joke. |
| A song about them | $15 | ≈ $0.16 | 2 / 5 | ~1 week | Re-roll once → MiniMax 2.0 → refund the add-on and deliver without it. |
| Hype announcer | $12 | ≈ $1.30 | 3 / 5 | 1–2 weeks | Retry → v1.5 → refund the add-on and deliver without it. |
| Movie trailer | $12 | ≈ $0.45 (≈ $0.04 template-only) | 3 / 5 | ~2 weeks | Personalized shot fails → template-only trailer (no refund needed). |
| Pet delivers it | $10 | ≈ $0.87 | 3 / 5 | 1–2 weeks | Retry with a simpler prompt → a still photo with an animated mouth overlay and voice → refund if that fails. |

### Fake-out scratch ($6)
First scratch shows a joke prize (“One (1) used sock”, “$0.37”), stamped JK. Then “wait… keep going” peels to the real gift.

**Inputs at checkout:** Toggle on. Optional: pick a joke or “surprise me”; optional custom joke line (60 chars).

**Pipeline:**
1. Pick a joke from a curated library of ~200 lines written once (no generation).
2. Optional: an LLM (OpenAI gpt-6.1-terra, $1 in / $5 out per 1M tokens) tailors a joke to the giver's details. Custom text goes through OpenAI's free moderation endpoint.
3. The reveal engine adds a “layer 0”: foil → joke prize with a JK stamp and sad-trombone sound (made once with ElevenLabs Sound Effects, $0.12/min) → “wait, keep going” → the real layers.
4. Runs in the browser from the order's config. Nothing to render.

**Render time:** Instant (no render).

**Fallback:** LLM fails → library joke.

**Difficulty 1 / 5, 2–3 days:** One extra state in the existing scratch component, plus writing the joke library.

**Risks:** Lottery optics: the joke must never read as a losing outcome. Show the JK stamp and “keep going” immediately, tell the buyer at checkout it's a gag, and keep equal real value on every card. Lawyer review.

**Pricing sources:** https://developers.openai.com/api/docs/pricing, https://help.openai.com/en/articles/4936833-is-the-moderation-endpoint-free-to-use, https://elevenlabs.io/pricing/api

### A song about them ($15)
A 45–60 s original song built from 3 details (“Dave, golf, hates Mondays”). Plays during the reveal; they keep it.

**Inputs at checkout:** Recipient name (+ optional phonetic spelling), 3 details (≤40 chars each), a vibe: pop-punk, country, 80s ballad, hype rap, lullaby.

**Pipeline:**
1. Moderate the name and details (OpenAI moderation, free).
2. LLM writes clean lyrics with [Verse]/[Chorus] tags and the name in the hook; a second moderation pass runs on the lyrics. Prompts that name real artists are blocked.
3. MiniMax Music 2.6 on fal ($0.15 per song) renders it. Fallback: MiniMax Music 2.0 ($0.03 per song).
4. Auto-QA: duration check, and speech-to-text (ElevenLabs Scribe v2, $0.20/hour of audio) confirms the name is sung. Fails re-roll once.
5. Stored as MP3; plays from the reveal burst with lyric captions, downloadable from the recipient's link.

**Render time:** Not published on the pricing pages; benchmark before launch (assumption: under 2 minutes).

**Fallback:** Re-roll once → MiniMax 2.0 → refund the add-on and deliver without it.

**Difficulty 2 / 5, ~1 week:** APIs exist; the work is lyric quality, name pronunciation and QA.

**Risks:** Licensing: fal marks MiniMax Music as “Commercial use”, but redistribution to consumers needs MiniMax's and fal's terms read by a lawyer. ElevenLabs Music is the alternative ($0.15/min direct), but its Music Terms prohibit “Model Resale” and individual-only eligibility applies below the Scale plan, so it would need Scale/Business or an Enterprise deal. Copyright protection for AI-generated songs is uncertain. Moderate the details to avoid insults or defamation.

**Pricing sources:** https://fal.ai/explore/text-to-music-apis, https://developers.openai.com/api/docs/pricing, https://elevenlabs.io/pricing/api, https://elevenlabs.io/music-terms, https://fal.ai/models/fal-ai/elevenlabs/music

### Hype announcer ($12)
An original ring-announcer character (ours, not a celebrity) shouts their name and cues the scratch: “Weighing in at… DAAAAVE!”

**Inputs at checkout:** Recipient name (+ phonetic spelling), one brag line, style: boxing ring or game show.

**Pipeline:**
1. One-time: design 2 original announcer characters (e.g. FLUX Kontext on fal, $0.04/image, then art-directed) and pick 2 ElevenLabs library voices. No clones.
2. Moderate the inputs; LLM writes a 20–30 word script ending in “SCRATCH!”.
3. ElevenLabs v3 TTS (~250 characters at $0.08 per 1K ≈ $0.02).
4. OmniHuman v2 on fal animates the character to the audio at $0.105/s; a 12 s clip ≈ $1.26. Fallback: OmniHuman v1.5 at $0.14/s.
5. Plays full-screen before the scratch, captions on, then “Let's go” opens the card.

**Render time:** Not published; benchmark (assumption: a few minutes).

**Fallback:** Retry → v1.5 → refund the add-on and deliver without it.

**Difficulty 3 / 5, 1–2 weeks:** Character design, timing the cue, a video player in the reveal flow, and a render queue.

**Risks:** No celebrity voices or likenesses: original characters only, and prompts asking to “sound like” anyone are blocked. We never clone a voice. fal lists OmniHuman as commercial use via its partnership. Watch for mouth artifacts; offer one free re-render. Optimization (untested): pre-render the intro and outro and only animate a 4 s name segment (OmniHuman's audio minimum) ≈ $0.45.

**Pricing sources:** https://fal.ai/models/bytedance/omnihuman/v2, https://fal.ai/models/fal-ai/bytedance/omnihuman, https://elevenlabs.io/pricing/api, https://fal.ai/models/fal-ai/flux-pro/kontext

### Movie trailer ($12)
“In a world… one man… is about to scratch.” A 20–25 s vertical trailer starring their name and photo.

**Inputs at checkout:** Recipient name, genre (action, rom-com, nature doc, horror-lite), 2 details, optional photo + “I have their permission” checkbox.

**Pipeline:**
1. One-time: a library of ~40 cinematic b-roll shots per genre made with Kling v3 Standard ($0.084/s; 40 × 5 s ≈ $16.80 per genre), an original music bed, and title-card templates.
2. Per order: moderate text and photo; LLM writes a 4-beat script with the name.
3. ElevenLabs v3 TTS in an original deep trailer voice (~300 characters ≈ $0.02).
4. Optional personalized shot: Kling v3 Standard image-to-video, 5 s from the photo ($0.42). Default without consent: the photo as a still poster with a slow zoom, with no AI on the face.
5. ffmpeg composes shots, voice, titles and music on a worker (compute not priced; assumption $0.01–0.05). It plays before the scratch and is downloadable.

**Render time:** Not published; benchmark.

**Fallback:** Personalized shot fails → template-only trailer (no refund needed).

**Difficulty 3 / 5, ~2 weeks:** Template system plus compositing timed to the voiceover.

**Risks:** Likeness and consent: the giver uploads someone else's photo, so require an attestation, reject minors, nudity and violence, and keep the face un-generated by default. Use an original trailer voice, not an imitation of a real voice actor, and no studio logos. Lawyer review.

**Pricing sources:** https://fal.ai/models/fal-ai/kling-video/v3/standard/image-to-video, https://elevenlabs.io/pricing/api, https://developers.openai.com/api/docs/pricing

### Pet delivers it ($10)
Their dog (or cat, or iguana) looks into the camera, “talks” in a goofy voice and pushes the gift over.

**Inputs at checkout:** Pet photo (face visible), pet name, recipient name, personality: grumpy, dramatic, chaotic, posh.

**Pipeline:**
1. Moderate the photo (OpenAI moderation, free, supports images) plus a vision check: one animal, clearly visible, no people (gpt-6-luna; image token cost not verified, assumed under $0.01). Bad photos get instant feedback at upload.
2. LLM writes a 15–20 s script in the pet's voice.
3. ElevenLabs TTS with a goofy library voice (~250 characters ≈ $0.02).
4. Kling v3 Standard image-to-video, 10 s, audio off ($0.084/s = $0.84): the pet looks at the camera, mouth moving as if talking, nudges a wrapped gift; we lay the voice and captions on top.
5. Plays before the scratch, ending with the card sliding out of the gift.

**Render time:** Not published; benchmark.

**Fallback:** Retry with a simpler prompt → a still photo with an animated mouth overlay and voice → refund if that fails.

**Difficulty 3 / 5, 1–2 weeks:** Photo gating and prompts that hold up across species; mouth movement is approximate.

**Risks:** Lip-sync models don't cover animals (VideoRouter quotes Sync: “animals and non-humanoid characters are not supported”), so the mouth won't match exactly, which is part of the joke. Kling with native audio and voice control ($0.154/s) is an untested alternative. Reject photos with people in them (likeness). Expect a higher failure rate on blurry or multi-pet photos.

**Pricing sources:** https://fal.ai/models/fal-ai/kling-video/v3/standard/image-to-video, https://elevenlabs.io/pricing/api, https://help.openai.com/en/articles/4936833-is-the-moderation-endpoint-free-to-use, https://videorouter.sh/video/sync-labs/sync-lipsync-v3/fal

### Shared plumbing
- Queue: checkout writes render jobs; fal queue API with webhooks; job table for retries/QA.
- Moderation: OpenAI moderation endpoint (free, text + images) on input and output.
- Timing: scheduled gifts render at checkout; "send now" waits up to a timeout, then sends the base gift and slots add-ons in.
- Failures: retry → fallback model → automatic refund of that add-on via Stripe; tell the giver.
- Giver preview with one free re-roll.

## B. Pricing
| Bundle | Inside | À la carte | Price | Gen cost (incl. 10% re-render) |
|---|---|---|---|---|
| Classic | Scratcher only | $0 | $0 | $0.00 |
| Party | Fake-out + song + announcer | $33 | $22 | $1.62 |
| Legend (default) | All five | $55 | $34 | $3.07 |

No pet: Legend drops to $30 automatically.

| Gift | Bundle | Fee | Add-ons | Paid | Stripe | Generation | Kept |
|---|---|---|---|---|---|---|---|
| $25 | Classic | $15 | $0 | $40 | $1.46 | $0.00 | $13.44 |
| $25 | Party | $15 | $22 | $62 | $2.10 | $1.62 | $33.19 |
| $25 | Legend | $15 | $34 | $74 | $2.45 | $3.07 | $43.38 |
| $50 | Classic | $20 | $0 | $70 | $2.33 | $0.00 | $17.57 |
| $50 | Party | $20 | $22 | $92 | $2.97 | $1.62 | $37.31 |
| $50 | Legend | $20 | $34 | $104 | $3.32 | $3.07 | $47.51 |
| $100 | Classic | $30 | $0 | $130 | $4.07 | $0.00 | $25.83 |
| $100 | Party | $30 | $22 | $152 | $4.71 | $1.62 | $45.58 |
| $100 | Legend | $30 | $34 | $164 | $5.06 | $3.07 | $55.77 |

Kept = paid − gift at face − Stripe (2.9% + $0.30, https://stripe.com/pricing) − generation − $0.10 ops allowance.

**Assumptions:** gift cards bought at face value (Reloadly and Bitrefill discounts not public); gift mix 30/50/20 ($25/$50/$100); bundle mix 40/25/35 (Classic/Party/Legend); 10% re-render allowance; $0.10 SMS/hosting/storage allowance (not priced). Not included: refunds, chargebacks, sales tax, international card fees.

**Max Meta cost per sale:** about $33.40 at breakeven; about $23.40 to keep $10 per order.

## C. Funnel
| Step | What they see | Upsell | Automatic |
|---|---|---|---|
| 1. Ad (Reels / TikTok) | Real reaction clips + the scratch loop | — | Meta pixel + Conversions API; UTM and creator codes |
| 2. Landing | Animated send → scratch → surprise loop, “Try it” scratch | Teaser: 3 s add-on clips (“make it legendary”) | A/B tests on headline and default pack |
| 3. Pick gift amount | $25 / $50 / $100, fee itemized; $50 pre-selected (assumption, test $100) | Size upsell: “+$50 gift for +$10 fee” | Price calc; FinCEN-style order caps |
| 4. Recipient + card | Name, phone/email, card art, note | — | Text moderation |
| 5. Bundle picker | Classic / Party / Legend, Legend pre-selected, looping previews | Main upsell | Event tracking per bundle |
| 6. Personalize add-ons | Only the inputs the chosen add-ons need: 3 song details, pet photo, trailer photo + consent, name pronunciation | Swap add-ons à la carte | Instant moderation + photo quality check on upload |
| 7. Cart | Itemized: gift, card & delivery, bundle (with what's inside), total; delivery time | Add or remove single add-ons | — |
| 8. Checkout | Apple Pay / Google Pay / card (Stripe) | — | Stripe PaymentIntent; order record; receipt |
| 9. Generation queue | Giver sees “your Legend is rendering” and previews when ready; one free re-roll | Post-purchase one-tap add-on before delivery | fal / MiniMax / ElevenLabs jobs with webhooks, retries, QA, fallbacks, auto-refund of failed add-ons |
| 10. Delivery | SMS or email at the scheduled time; no code in the message | — | Scheduler; waits for renders (or sends base gift + “one more surprise loading”) |
| 11. Recipient experience | Intro video (announcer, trailer or pet) → note → reaction opt-in → fake-out layer → real reveal with song → swap brand → claim | — | At claim: buy the gift card via Reloadly or Bitrefill API for the final brand (after supplier approval); show code |
| 12. Reaction clip | Recipient reviews, then sends | — | ffmpeg composites clip + reveal overlay + song |
| 13. Giver | Live text, clip page, share to TikTok / Instagram | “Send another” and “group pack” | Watermark + referral link on shared clips |
| 14. Share / referral loop | Recipient: “Send one back”; viewers of shared clips land on step 2 | New order starts at step 3 | Referral codes and attribution; credit rules (assumption, e.g. $5 off) |

## Needs a lawyer
- Lottery: equal real value on every card; the fake-out is a gag, never a losing outcome; no double-or-nothing.
- Pre-selected Legend: paid defaults are restricted in some places (EU bans pre-ticked boxes for extra payments); keep total visible, Classic one tap away.
- Likeness/consent for uploaded photos (trailer), minors, takedowns.
- Music/voice licensing: MiniMax and fal terms for consumer redistribution; ElevenLabs Music "Model Resale" clause and plan eligibility; no voice clones or soundalikes.
- Gift-card rules: CARD Act / Reg E, FinCEN prepaid access, supplier reseller approval.

## Unverified
- Render times (not published).
- fal's ElevenLabs Music price: model page says $0.60/min, fal's explore page says $0.80/min.
- gpt-6-luna image-input cost for the pet photo check.
- Whether Kling's voice-control audio lip-syncs animals.
- Worker compute cost for ffmpeg compositing.
