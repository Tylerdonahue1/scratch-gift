# Mystery scratch pack: on-demand supplier research (Dec 15, 2026)
Research only. Nothing signed up for, contacted or bought. Every legal point below needs a lawyer's review.

## 1. Gift card APIs (buy one card per order)
| Supplier | Cost vs face | Fees / funding | Approval | Resale allowed? |
|---|---|---|---|---|
| **Reloadly** | Discounts exist per brand and are returned by a "Get Discounts" API call ([docs](https://docs.reloadly.com/gift-cards/)). Rates are visible only after signup, so **not public** | Not public | KYB is mandatory ([support](https://support.reloadly.com/before-you-issue-a-single-card-we-need-to-know-who-you-are)). Timing not public | **Yes.** Its "Platform Client Terms & Reseller API Agreement" covers clients who "integrate or resell Reloadly's services to their end users." Reloadly "may require review and approval of how our terms are incorporated" ([terms](https://www.reloadly.com/platform-client-terms)) |
| **Bitrefill Business API** | "Custom Pricing, volume-based discounts (contact sales)" ([docs](https://docs.bitrefill.com/docs/Common%20Use%20Cases)). Its consumer cashback reaches "up to 10%" on selected cards, paid in BTC ([blog](https://www.bitrefill.com/blog/earn-bitcoin-with-bitrefill-cashback/)) | "No platform fees" ([site](https://www.bitrefill.com/integrate/?hl=en)) | Sales application. Timing not public | **Yes.** Built "for platforms, resellers," and the application form asks for "reselling" as a use case |
| **Runa Shop** | You keep a "Discount Rate share," set in your order form, so the rate is not public ([terms](https://runa.io/runa-shop-product-service-terms)) | Card processing fees and chargebacks are deducted from your share | Sales-led. Runa says it can go live in 24h ([blog](https://runa.io/blog/runa-shop)) | **Yes**, but as a white-label consumer gift card store. A mystery mechanic would need Runa's sign-off |
| Tango (Blackhawk) | Not public | $100/yr dormancy fee | KYB, plus a program/UI review before production keys ([review](https://developers.tangocard.com/docs/program-ui-review)) | **No.** Customers may not "Sell, resell… any Reward without written permission by Tango" ([terms](https://legal.blackhawknetwork.com/tango/tango-terms-and-conditions-7db3914e)) |
| Tremendous | Charged at face. The terms mention "discounts/rebates," but none are public | Free with ACH, 3% by credit card ([pricing](https://www.tremendous.com/pricing/)) | Has an AML program | Scope is "rewards and incentives to employees, customers…" ([terms](https://www.tremendous.com/terms/)). Assume no resale |
| Giftbit | "Face-value amount, plus applicable fees" | 9% if funded by credit card ([pricing](https://www.giftbit.com/pricing)) | Not checked | "Used by companies for incentive and rewards programs" ([terms](https://www.giftbit.com/terms)). Assume no resale |
| Prezzee Business | Discounts only after you sign an agreement | Not public | Request, then approval ([API](https://prezzee.com/business/m/en-us/api-overview)) | Positioned for promotions and loyalty. Resale not stated |
| Amazon Incentives | Not public | Not public | Resellers need an approved Program ID and must onboard each client through Amazon ([onboarding](https://developer.amazon.com/docs/incentives-api/onboarding-process.html)) | Only through Amazon's reseller program |
| Ding, CardCash, Raise | Not verified. Ding is mainly mobile top-up. CardCash and Raise are consumer marketplaces with no per-order API found | | | |

## 2. Physical dropship fallback
- Spocket advertises wholesale prices 30–60% below retail, with US/EU delivery in 2–5 days ([spocket.co](https://www.spocket.co/)). This is the vendor's own claim.
- Zendrop states 3–5 business day US delivery. CJ Dropshipping has no monthly fee and you pay per order ([comparison](https://www.softwarecompare.net/comparison/best-dropshipping-apps)).
- Faire is wholesale and requires retailer verification, so it doesn't fit per-order buying.
- None of these ship before Christmas if you sell Dec 18–24. The recipient would claim the item in January.

## 3. Legal flags (lawyer review)
- **Unequal values may bring chance back in.** Thompson Coburn says grab bags are low-risk when prizes "all had approximately the same value," but if prizes have "significantly different values… the element of chance may then be present" ([post](https://www.thompsoncoburn.com/insights/blogs/sweepstakes-law/post/2014-09-17/can-a-grab-bag-be-a-sweepstakes-)). So "every card is at least face value, some are worth more" is still risky. The safer version makes every card the same value, and the only surprise is the brand.
- **Brand terms.** Amazon bars buying its cards "from an unauthorized third party" ([Amazon](https://www.amazon.com/gp/help/customer/display.html?nodeId=TxDuzzKTZiBhJi6T4w)). Only source cards through authorized distributors such as Reloadly or Bitrefill.
- **CARD Act / Reg E §1005.20** covers codes "sold or issued to a consumer" in a specified amount ([CFPB](https://www.consumerfinance.gov/rules-policy/regulations/1005/20/)). The underlying cards are covered, so check whether your own pack is too.
- **Money transmission and prepaid access.** FinCEN excludes closed-loop prepaid access up to $2,000 per day and has "seller of prepaid access" rules, including a $10,000 per person per day threshold ([FinCEN](https://www.fincen.gov/resources/statutes-regulations/guidance/final-rule-definitions-and-other-regulations-relating)). Cap order sizes. State money-transmitter laws were not reviewed.

## 4. Recommendation
- **Suppliers:** Reloadly as primary, Bitrefill Business as backup. They're the only two found whose terms clearly allow resale. Apply to both today. KYB timing isn't published, so a 3-day launch depends on approval.
- **Structure:** every card in a pack has the same value; the only surprise is the brand. Margin comes from the experience fee. Treat any brand discount as a bonus until Reloadly's discount API shows real rates.

| Pack | Price | Card cost | Payment fee (assumption: Stripe standard 2.9% + $0.30, not verified here) | Margin |
|---|---|---|---|---|
| $20 | $25 | $20 (discount not public, so none assumed) | $1.03 | **$3.97** |
| $50 | $55 | $50 | $1.90 | **$3.10** |
| $50 | $60 | $50 | $2.04 | **$7.96** |

Every point of brand discount Reloadly turns out to give adds $0.20 per $20 card and $0.50 per $50 card.

**Fastest path:** (1) apply to Reloadly and Bitrefill today; (2) build Stripe checkout, the scratch reveal page and scheduled email delivery; (3) once a supplier approves, wire up its API so each card is bought when the recipient scratches. Until approval comes through, buy each card by hand on the brand's own site at face value; (4) an hour with a lawyer on the equal-value structure and gift card rules before selling.
