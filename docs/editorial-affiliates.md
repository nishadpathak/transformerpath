# Engineering and Learn affiliate placements

This pilot is off by default. It changes neither RFQ routing nor supplier
rank, badges, verification, or equipment pricing. No commission on transformer
sales. Do not use the enrolment pages as reader destinations.

| Placement | Programme evidence | Activation checks |
| --- | --- | --- |
| `learn_edx` | [edX](https://www.edx.org/affiliate-program) (Impact) | Verify the specific course syllabus, current availability, eligible purchase type, and tracked destination. |
| `guides_springer` | [Springer Nature](https://www.springernature.com/in/partners/affiliates/springer-nature-link) | Verify title and edition, eligible destination market and issued link. [Candidate title](https://link.springer.com/book/10.1007/978-981-99-5796-5), not a tracked link. |
| `site_tests_distrimesure` | [Sovrn listing](https://merchants.sovrn.com/merchants/108692/distrimesure-affiliate-program) | Verify territory, eligible product categories and instrument scope. Do not imply TP selected or certified equipment for field use. |

Apply only with approval. Once approved, put the exact, verified network-issued
customer deep link in `lib/editorial-affiliate-links.json` with the placement ID
and object keys `approvedFor` (`transformerpath.com`) and `url`. If the network
issues a different link hostname, review the redirect chain before adding an
explicit host to the placement. No broad redirect domains or global loaders.
Removing an entry removes that placement. Run `node tests/editorial-affiliates.test.js`
and validate the real link and disclosure on preview before production.

Use consented `affiliate_click` reports by `partner` and `context` to measure
interest; only reconciled network reports establish commissions. An ordinary
supplier, editor, RFQ or training purchase should not carry an affiliate URL.

## Higher-value pilots

| Placement | Programme and requirements |
| --- | --- |
| `calculator_autodesk`, `construction_autodesk`, `learn_windings_autodesk` | [Autodesk via CJ](https://www.autodesk.com/affiliate-program/faq) replaces open PR #497; never merge both. #497’s visible placeholder, runtime rewrite and link-check exception are not carried over. Require explicit owner OK and the exact verified CJ asset for each surface with `network: "CJ"`; do not construct settlement links. |
| `installation_us_training` | [360training US courses](https://www.360training.com/course/electrical-safety-training-online). The publisher page redirected to [the general partner/storefront offer](https://www.360training.com/partners) on review. Verify ordinary publisher availability, payout and exact course independently; never substitute a fee/commitment storefront or imply work authorization. |
| `site_tests_farnell_uk` | [Farnell on Sovrn](https://merchants.sovrn.com/merchants/9632/farnell-element14-affiliate-program). The first pilot is the [UK test catalogue](https://uk.farnell.com/c/test-measurement); confirm approved storefront/SKUs and exact terms and link. No supplier ranking involvement. |
| `dtech_atlanta_hotel` | [Expedia publisher program](https://partner.expediagroup.com/en-us/solutions/build-your-travel-experience/travel-creator-program) on DTECH Atlanta only, with [official housing guidance](https://www.distributech.com/event-information/hotel-travel) first. The untracked organiser link stays visible even if Expedia is off. Replaces the hotel slot rather than adding a second one. Existing flight and activity links stay. Expires when the event opens or if dates or venue change. Validate market, issued link and [downtown target](https://www.expedia.com/Downtown-Atlanta-Atlanta-Hotels.0-n800004-0.Travel-Guide-Filter-Hotels). |
