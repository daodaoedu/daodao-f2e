#!/usr/bin/env python3
"""Conservative CI scope. Only the audited CD-only path avoids runtime checks."""
import argparse
import json
from pathlib import Path, PurePosixPath

CD_WORKFLOW = ".github/workflows/linode-cd.yml"


def classify(paths):
    if not paths or any(not isinstance(p, str) or not p or p.startswith("/")
                        or ".." in PurePosixPath(p).parts for p in paths):
        raise ValueError("Expected a nonempty list of repository-relative paths")
    # An unknown path, mixed runtime diff, classifier change or dependency change
    # stays full. No blanket exemption for .github/** or workflow files.
    full = any(p != CD_WORKFLOW for p in paths)
    return {"product": full, "blog_native": full}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--files-json", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    pages = json.loads(args.files_json.read_text())
    if not isinstance(pages, list) or not all(isinstance(page, list) for page in pages):
        raise ValueError("Expected paginated PR files")
    files = [item for page in pages for item in page]
    # GitHub exposes at most 3000 files; a truncated diff must never skip work.
    if len(files) >= 3000:
        result = {"product": True, "blog_native": True}
    else:
        paths = []
        for item in files:
            paths.append(item["filename"])
            if item.get("status") == "renamed":
                paths.append(item["previous_filename"])
        result = classify(paths)
    with args.output.open("a") as output:
        for key, value in result.items():
            output.write(f"{key}={str(value).lower()}\n")


if __name__ == "__main__":
    main()
