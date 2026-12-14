# Lighthouse workspace POC

The [Lighthouse workspace FRD v0.2](https://docs.google.com/document/d/1rqF4fMxcVHADLGVWf6wMj5QYrO5-rbCD3iFdA7kNBdo/edit) records the confirmed Q-01 and Q-02 decisions and the corresponding FR-10, FR-11, TP-14, and TP-15.

Start the Product app with `pnpm dev:product` and use an admin account on a test backend. For the participant comparison, sign in with an account that belongs to no active Lighthouse organization. Explicit login destinations such as invitation links should still take you to the requested page.

- Check the personal and Lighthouse shortcuts on desktop and mobile. From Lighthouse, open messages and notifications for the active organization. Messages switch between workspaces. Notifications also offer the combined view.
- In Lighthouse, open an in-progress cohort from the overview. Check the last-seven-days cards, the upcoming cohort's joined count, and the collapsed ended section. Open a cohort from the series list as a comparison.
- In cohort activity, open a check-in and a comment summary. Check the selected comment in context, the reply target and visibility, and composing a comment with or without a check-in. An archived cohort only offers read-only history. A summary whose linked check-in cannot be resolved uses the existing detail dialog.
- In the dashboard, change the table filters, open a participant's practice, then return to the dashboard. External practice IDs come from the participant check-in endpoint.
- On the personal homepage and Spaces page, compare accounts with zero and at least one challenge practice. An old challenge-only filter should return to All when no challenge practices remain.

The port keeps the dev endpoints and data contracts. Reply submission, cross-organization notification attribution, and login with a real OAuth session need backend-backed review.

Notifications use cohort and chat-room membership data to resolve organizations. Known account-level events appear in Personal and All. Unattributed items appear only in All, which is also the single notification view for accounts without a Lighthouse workspace. Validate attribution across organizations with test backend data.

Repository lint and type checking passed, along with 76 focused tests covering the home feed filter, cohort schedule status, focus comment grouping, and storage. End-to-end acceptance remains open.
