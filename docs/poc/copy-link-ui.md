# Copy-link UI POC

Engineer-review reference based on `dev` at `a68379cdd9158eb301d2da20af61e744a043e3c4`.
This branch preserves the settled decisions from the localhost:3001 prototype and adapts them to the newer activity and summary components on `dev`.
The confirmed requirements are [FRD-COPY-LINK v0.2](https://docs.google.com/document/d/1UAqN--a34b1I2RVEy8wK-5rEh59VGoSsiB0IJ0DdioM/edit). The user confirmed Q01 and Q02 on 2026-12-13.

## Open the POC

Install dependencies with the repository's pinned pnpm version, configure the existing Product API environment, then run `pnpm dev:product` (port 3001).

- `/dev/check-in-feed` shows the real feed card with clearly synthetic content. Its copy action demonstrates the canonical check-in URL shape. The synthetic record does not exist in the backend. Reaction, comment, profile and detail navigation require real data and are not validated by this fixture.
- `/dev/check-in-feed?commentDemo=unavailable` shows the actual comment section with an unavailable shared target and another synthetic comment still readable. `?commentDemo=loading` is the loading comparison, with no premature unavailable notice. The synthetic composer does not submit comments.
- `/activities` and an existing `/activities/<cohortId>` show listing and detail copy controls.
- An existing public `/practices/<practiceId>` and `/practices/<practiceId>/check-ins/<checkInId>` show the detail actions.
- `/spaces/personal` shows practice-card overflow menus when the signed-in learner has records.
- A published `/practices/<practiceId>/summary` shows the copy icon beside the sharing-card controls for the owner.
- Repeat the applicable routes under `/en` to review the English labels.

Current `dev` uses an unprefixed default Chinese locale and `/en` for English. The prototype's `/zh-TW` URLs redirect to the current canonical paths. Copying uses the existing locale-aware navigation helper.

No local learner IDs, environment files, credentials or backend fixtures are included in the branch.

## Settled behaviour

| Surface | Placement | Copied destination |
| --- | --- | --- |
| Public practice detail | Top-right header, alongside existing menu and close control | Practice detail |
| Check-in detail | Beside reactions and comments | Specific check-in |
| Activity listing | Page-header right side | Activity listing |
| Public activity detail | Top-right header | Public activity detail |
| Activity card | Small transparent icon replacing the footer arrow | Public activity detail, including for joined members |
| Practice card in Explore or Spaces | `⋯` → Link icon + 複製連結 | Practice detail |
| Check-in feed card | Small transparent icon beside comments | Specific check-in |
| Published completion summary | Beside sharing-card controls | Public summary |
| Comments-sheet header | Beside close | Check-in with `?comments=1` |
| Comment or reply row | Beside author/time and the existing overflow menu | Check-in with `?comments=1&commentId=<id>` |

All copy controls use the Lucide `Link` icon and the existing shared clipboard utility.
The accessible label and tooltip are 複製連結 / Copy link. Success uses 已複製連結 / Link copied, and clipboard failure uses the existing localized failure message.
Card copying does not navigate to the card. Comment links reopen the thread, expand a collapsed target if needed, and focus/scroll to the selected comment or reply.

Q01: saved private, draft and members-only practice/check-in cards retain their copy controls. Copying changes neither visibility nor membership; the recipient still uses the existing page/API access checks. Practice cards without a saved content ID omit the copy entry. Private completion summaries remain subject to the separate published-summary gate.

Q02: when a shared target is absent after comment loading/revalidation settles (including deleted/missing targets or a request that returned no comments), the readable comments panel shows a localized unavailable notice. Other loaded comments and the composer remain available. An existing target, including a reply, keeps the normal focus behaviour. The check-in page's existing loading, error and inaccessible-content handling stays in front of the comment sheet; this change grants no new access.

Both practice and check-in pages use compact floating 打卡 buttons with a transparent footer, no divider, 8px vertical padding and a minimum 44px button height. The transparent wrapper allows pointer interaction with content around the button.
查看所屬實踐 and 分享這篇打卡 sit side by side with equal widths and wrapping labels when needed. Execution-timing text such as 早餐前 uses the smaller `text-sm` token.

Resource / 找資源 changes are excluded. The existing image-sharing flow remains available through 分享這篇打卡.

## Compatibility with current dev

- Preserve the current activity list layout, filtering, host preview and joined-member navigation. Add header-action slots rather than replacing the newer screens with older prototype files.
- Preserve current cohort context, activation checks and the existing practice-menu actions when moving the menu into the header.
- Preserve coach-comment styling and empty-mood handling.
- Use the current summary-public API and only expose summary copying when the owner's summary is published. Existing summary access controls remain authoritative.
- Keep the public-summary route configuration already present in `dev`.

## Validation and limits

- `pnpm install --frozen-lockfile --offline --ignore-scripts` completed from the existing package cache.
- `pnpm run lint` passed all 14 tasks, with existing repository warnings.
- Biome formatting/lint and `git diff --cached --check` are scoped to the intended POC files.
- Six focused Vitest suites passed all 38 tests after the v0.2 update: unavailable targets/loading/normal threads and saved-ID card guards, plus copy URL/locale handling and clipboard failure, public activity destinations, summary transformations, and summary-image generation.
- Next.js route types were generated for Product and Website. After the v0.2 update, `pnpm run typecheck --concurrency=2` passed all 18 tasks (16 cached; changed tasks checked fresh).
- The isolated branch ran separately on localhost:3002. The synthetic feed demo rendered at desktop and 390px phone widths, its copy action showed 已複製連結, and the 44px control produced no horizontal overflow. The activity-list route also compiled and returned HTTP 200.
- The v0.2 synthetic unavailable-comment view was checked in the browser in Chinese and English. The notice and other readable comments were present, the loading comparison omitted the notice, and the 390px page had no horizontal overflow. This demonstrates the rendered states, not a real deleted-comment API or cross-account permission test.

The initial isolated preview redirected repeatedly when Next listened on `127.0.0.1` while the browser requested `localhost`. Restarting the local helper bound to `localhost` resolved that environment issue without changing routing or middleware code. Subsequent browser-control timeouts limited additional visual checks. The helper was stopped after the smoke check; the user's localhost:3001 prototype was preserved.

The original localhost prototype was visually inspected at phone, tablet and desktop widths. Copy success, card event isolation and a direct comment destination were exercised. The final side-by-side buttons fit at 320px, and execution timing computed to 14px.
These observations describe the local prototype and do not establish production readiness or native-app clipboard support.

Outstanding design-review recommendations were not silently implemented: stronger contrast for muted icons, consistent keyboard behaviour for the Explore practice menu, and clearer summary-sharing wording.
Private/draft recipient access and native WebView clipboard behaviour still need verification. No PR, merge, deployment or formal acceptance is included in this handoff.
