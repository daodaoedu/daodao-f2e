# Practice expectations POC

Run the product development app and open `/zh-TW/dev/practice-expectations`. The author and visitor panels share an in-memory example. Saving a private expectation leaves the visitor panel empty. Select 「公開」 and save to show it, then uncheck and save to hide it again. Clearing the expectation restores the empty author card. Reloading clears the example text.

In a fresh browser profile, keep the question in view for one second. Its teal highlight runs twice over four seconds. The pause control stops it early. Reduced-motion users see a static question. Later visits stay static for that author in that browser. The preview has its own synthetic author ID.

## Practice detail integration

On `/zh-TW/practices/<id>` the card sits between the overview and comments. Tapping the question or pencil opens one editor. New expectations default to private. The first-visit timer excludes the fixed check-in bar.

The integrated flow depends on the companion practice API and database migrations. The local prototype uses `daodao-storage` migrations `102_add_practice_expected_outcome.sql` and `103_add_expected_outcome_sharing.sql`. The latter backfills existing nonblank expectations as shared and defaults new entries to private.

The detail API returns a boolean `expectedOutcomeShared` for owners and sends expectation text to visitors only when sharing is enabled and they already have access to the practice. The owner saves both fields together with `PUT /api/v1/practices/{id}`. A null outcome clears the entry. The frontend hides the card when the API omits the sharing flag. The backend must enforce ownership and suppress private text in its responses.

This frontend branch includes a narrow request-type extension for the prototype fields. When the backend contract lands, sync the generated API types and retire that extension. The synthetic preview runs independently of those backend changes.
