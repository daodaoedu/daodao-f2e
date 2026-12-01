# Cohort check-in preview POC

Sign in to the product app and use a cohort with at least two check-ins from named participants. Substitute its cohort and program IDs in the paths below.

| View | Path | What to check |
| --- | --- | --- |
| Participant | `/zh-TW/cohorts/<cohortId>` | Below the practice cards, 所有參與者打卡 shows the latest two posts with author, date and note. Large covers, practice titles and written mood labels are omitted. Uploaded photos appear as thumbnails. |
| Full feed | `/zh-TW?spaces=cohort%3A<cohortId>` | 查看全部 opens the filtered feed. Full cards show the author and retain their cover. |
| Admin roster | `/zh-TW/cohorts/<cohortId>?programId=<programId>` | Use the compact check-ins button for the full feed, or open the participant preview. |
| Participant preview for admins | Append `&view=participant` to the roster URL | The preview uses a joined member with an assigned practice when available. Practice details are read-only. The feed uses the signed-in account’s access. |

The preview requests two records from the existing cohort feed API, ordered by creation time. For a cohort with one post, check for a single card. For a cohort with none, check the empty message. A failed request offers a retry.

The full feed requires the configured AI feed service and its cohort-space filter. Review with an account that has access to the cohort. Local demo records are separate from this frontend branch.
