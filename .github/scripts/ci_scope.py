#!/usr/bin/env python3
"""Conservative CI scope. Only the audited CD-only path avoids runtime checks."""
import argparse
import re
import subprocess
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
    parser.add_argument("--base", required=True)
    parser.add_argument("--head", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if not all(re.fullmatch(r"[0-9a-f]{40}", sha) for sha in [args.base, args.head]):
        raise ValueError("Expected immutable base and head commit SHAs")
    # Use the event's immutable revisions, never the PR's mutable current files.
    # Disabling rename detection preserves both the deleted and added path.
    paths = subprocess.check_output([
        "git", "diff", "--no-renames", "--name-only", "-z",
        f"{args.base}...{args.head}", "--",
    ]).decode().split("\0")
    result = classify(paths[:-1] if paths[-1] == "" else paths)
    with args.output.open("a") as output:
        for key, value in result.items():
            output.write(f"{key}={str(value).lower()}\n")


if __name__ == "__main__":
    main()
