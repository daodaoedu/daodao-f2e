"""Parse the immutable content revisions shared by scheduling and publication."""

import datetime as dt
import json
import re
from typing import NamedTuple


class Release(NamedTuple):
    article_id: str
    due: dt.datetime
    content: str
    baseline: str


def parse_queue(raw):
    records = json.loads(raw)
    if not isinstance(records, list) or not records:
        raise ValueError("Expected a nonempty publication queue")

    releases = []
    seen = set()
    for record in records:
        if not isinstance(record, dict) or set(record) != {
            "article_id", "publish_at", "content_sha", "baseline_content_sha"
        }:
            raise ValueError("Invalid queue entry fields")
        article_id = record["article_id"]
        content = record["content_sha"]
        baseline = record["baseline_content_sha"]
        timestamp = record["publish_at"]
        if not isinstance(article_id, str) or not re.fullmatch(
            r"[a-z0-9]+(?:-[a-z0-9]+)*", article_id
        ):
            raise ValueError("Expected a valid article ID")
        if not all(
            isinstance(sha, str) and re.fullmatch(r"[0-9a-f]{40}", sha)
            for sha in (content, baseline)
        ):
            raise ValueError("Expected immutable content revisions")
        if not isinstance(timestamp, str):
            raise ValueError("Expected a publication timestamp")
        try:
            due = dt.datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
        except ValueError:
            raise ValueError("Expected an ISO publication timestamp") from None
        if due.utcoffset() is None:
            raise ValueError("Expected an explicit publication time offset")
        if releases and (baseline != releases[-1].content or due <= releases[-1].due):
            raise ValueError("Queue must preserve baseline order and increasing dates")
        seen.add(baseline)
        if content in seen:
            raise ValueError("Queue content revisions must be unique")
        releases.append(Release(article_id, due, content, baseline))
    return releases


def current_position(releases, live):
    """Return the number of verified releases reflected by the live marker."""
    revisions = [releases[0].baseline, *(release.content for release in releases)]
    if live not in revisions:
        raise ValueError("Live content is outside the publication queue")
    return revisions.index(live)


def run_title(content, baseline):
    return f"Blog production queue {content} from {baseline}"
