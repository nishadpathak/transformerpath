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
