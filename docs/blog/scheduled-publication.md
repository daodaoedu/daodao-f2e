# Schedule an approved Blog publication

`Scheduled Blog publication` runs on GitHub once every 24 hours, at 01:00 UTC / 09:00 Asia/Taipei. It runs with the computer off. A release is eligible at the first daily check at or after `publish_at`; GitHub may delay scheduled runs, so this is not an exact-minute guarantee. A delayed check catches overdue work rather than missing it.

The publication queue holds multiple approved bilingual articles with their own publication times. It uses the existing Website publisher and dispatches at most one content release per daily check. A delayed or failed release holds its place until GitHub verifies it on the live site. The existing single-release setting is still supported.

## Queue articles for different dates

1. Verify that the new scheduler is installed on the default branch and that the production workflow on `main` accepts `expected_baseline_content_sha`.
2. Start from the current content SHA in [the live release marker](https://daodao.so/blog-release.json). Prepare one official content commit per queued article. Each commit preserves the previous release and adds or updates only the named bilingual article. Each entry starts from the preceding entry's content SHA and has a strictly later timestamp.
3. In the frontend repository's Actions variables, set `BLOG_PROD_QUEUE_APPROVALS` to a JSON object keyed by full content SHA. Each value is the complete array of approved bilingual digests for that content revision, in the same form as `BLOG_PROD_APPROVALS`. Include the still-live articles as well as the new one. Use the genuine approval references in the existing release process. The approval sets can differ between dates without changing earlier entries.
4. Set the repository variable `BLOG_PROD_PUBLICATION_QUEUE` to an array of prepared releases, with explicit timezone offsets. For example:

```json
[
  {
    "article_id": "coaching-cadence",
    "publish_at": "2026-12-09T09:00:00+08:00",
    "content_sha": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    "baseline_content_sha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
  },
  {
    "article_id": "human-presence",
    "publish_at": "2026-12-15T09:00:00+08:00",
    "content_sha": "cccccccccccccccccccccccccccccccccccccccc",
    "baseline_content_sha": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
  }
]
```

5. Read both variables back, then run **Scheduled Blog publication** with `dry_run=true`. Its Actions summary lists the articles, times, content revisions, and status. Inspect that the next release is based on the live marker. If `BLOG_PROD_PUBLICATION_SCHEDULE` is already in use, finish and clear that release through the existing process first. The single-release schedule takes precedence while it is present.

After each successful deployment, the next daily check reads the live marker and automatically moves to the following queued article. If a later release is already overdue, it is eligible at the next daily check. A release uses its own retry budget. The production workflow verifies the due time and frozen revisions, requires approvals for the exact bilingual digests, and rejects a content change to another article. The Website refresh workflow can still deploy frontend changes using the already-live content and its approvals while the queue is active. Before the first queued article is live, the live content has no queue approval set; the gate then uses `BLOG_PROD_APPROVALS`, but only after confirming against `/blog-release.json` that the requested revision is the one actually live.

To move a pending date, edit its timestamp and preserve the release order. To cancel the last pending article, remove its queue entry. To cancel or reorder an earlier one, rebuild the affected later commits from the retained baseline, verify the affected approval sets, and update the queue together. Run the dry check again after edits. Keep the currently selected inputs stable while a publication is active. Completed entries can remain in the queue while frontend refreshes use their approvals. To archive an empty queue and return to single-release mode, verify the live marker, copy its content SHA and approvals into `BLOG_PROD_CONTENT_SHA` and `BLOG_PROD_APPROVALS`, and then remove the queue variables. No published-baseline setting exists: in both modes the production gate takes the published revision from the live marker.

## Prepare a single release

1. Follow [production publication](production-publication.md) to prepare the official content revision, preserve all previously published articles, obtain exact bilingual approval and configure `BLOG_PROD_CONTENT_SHA` and `BLOG_PROD_APPROVALS`. Prepare a normal release with `legacy_bootstrap=false`. Keep these settings fixed while the schedule is pending or a publication is running.
2. Verify the default `dev` branch contains `blog-scheduled-publish.yml` and the updated sync helper, and the production branch `main` contains the `expected_content_sha` input and production gate. The production environment still controls the dispatched release. If it requires a reviewer at execution time, an operator must approve that run; do not disable environment protection to make a schedule unattended. Missing CI, credentials or release configuration remains a visible failure.
3. With authorization to publish this exact content at the chosen time, set the **repository** variable `BLOG_PROD_PUBLICATION_SCHEDULE` in `daodaoedu/daodao-f2e`. It is metadata, not a secret. Use the exact prepared content and published baseline SHAs; use an ISO 8601 time with an explicit UTC offset. Never put approval records or credentials in it.

```json
{
  "publish_at": "2026-12-01T09:00:00+08:00",
  "content_sha": "<full approved content commit SHA>",
  "baseline_content_sha": "<full currently published content commit SHA>"
}
```

Save the concrete JSON outside the public content tree, then set it without shell interpolation:

```sh
gh variable set BLOG_PROD_PUBLICATION_SCHEDULE --repo daodaoedu/daodao-f2e < schedule.json
```

The publisher skill resolves these technical values; the user only needs to identify the approved article and desired date/time. An article's metadata date does not itself schedule or publish it.

## Check, change or cancel a single release

Run `Scheduled Blog publication` manually with `dry_run=true` to inspect the decision without starting a publication. Updates to the scheduler on `dev` also run this read-only check automatically; they cannot dispatch a release. Scheduled cron runs use the real dispatch path. The normal website sync still runs at its original cadence; it holds pending scheduled content and cannot publish it between daily checks.

To change the date, replace the schedule variable after checking that no publication is already pending. To cancel future checks for this release, delete the variable:

```sh
gh variable delete BLOG_PROD_PUBLICATION_SCHEDULE --repo daodaoedu/daodao-f2e
```

Deleting the variable prevents future dispatches. It does not cancel an already dispatched production run; inspect that run before attempting any separately authorized cancellation or rollback. Replacing a schedule with a different content revision requires the corresponding release settings and exact editorial approval to match.

## Publication and verification

The daily check compares the live marker with the bound content/baseline, checks the current production (`main`) CI and legacy deployment queue, then dispatches `blog-prod-publish.yml` on `main` with `ci_run_id` and `expected_content_sha`. The production gate rejects a target changed after dispatch. It continues to validate approval digests, freeze inputs, build Website only, deploy under the existing lock and verify actual public bilingual content with rollback.

Already-live content is never dispatched again. Active production publications hold the queue; historical frontend-only releases before the scheduled time do not consume this release's retry budget. A failed publication may retry once on a subsequent daily check. Repeated failures, a mismatched live baseline or an overdue blocked release fail the check and use the existing Discord alert when configured. A successful Actions dispatch is not a successful publication: inspect the production run and `/blog-release.json`.

After verified success no setting needs to change. A schedule whose `content_sha` is live counts as finished: neither the daily check nor the 30-minute sync alerts on it or dispatches it again, and frontend releases continue under the live content. Deleting the finished schedule is optional tidy-up, but do it before preparing the next content release: once different content goes live, a leftover schedule no longer matches `BLOG_PROD_CONTENT_SHA` and the sync alerts until it is replaced or deleted. Do not automatically rewrite release settings or approval evidence.
