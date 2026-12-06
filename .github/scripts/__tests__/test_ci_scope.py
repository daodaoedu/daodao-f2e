"""CI execution policy: keep contracts while avoiding unrelated product work."""
import importlib.util
from pathlib import Path
import unittest
import json
import os
import subprocess
import tempfile
import yaml

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("ci_scope", ROOT / ".github/scripts/ci_scope.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class ScopeTests(unittest.TestCase):
    def test_cd_pin_retains_contracts_without_product_or_native_validator(self):
        self.assertEqual(module.classify([".github/workflows/linode-cd.yml"]),
                         {"product": False, "blog_native": False})

    def test_runtime_dependencies_unknown_and_mixed_diffs_keep_product_checks(self):
        for path in ["apps/product/src/page.tsx", "packages/shared/index.ts", "pnpm-lock.yaml",
                     "package.json", "Dockerfile", "new-tool.py", ".github/workflows/unknown.yml"]:
            with self.subTest(path=path):
                self.assertTrue(module.classify([".github/workflows/linode-cd.yml", path])["product"])

    def test_blog_implementation_and_validator_dependencies_keep_native_contract(self):
        for path in [".github/scripts/blog_bootstrap/runner.py", "packages/blog-content/index.ts",
                     "pnpm-lock.yaml", "scripts/blog-release.py", ".github/scripts/ci_scope.py",
                     ".github/workflows/blog-dev-bootstrap-check.yml"]:
            with self.subTest(path=path):
                self.assertTrue(module.classify([path])["blog_native"])

    def test_empty_or_invalid_diff_does_not_silently_skip_checks(self):
        for paths in [[], ["../escape"], ["/absolute"], [""]]:
            with self.subTest(paths=paths):
                with self.assertRaises(ValueError):
                    module.classify(paths)

    def test_cli_tracks_renames_pagination_and_truncated_diff(self):
        for files, expected in [
            ([[{"filename": ".github/workflows/linode-cd.yml"}]], "false"),
            ([[{"filename": ".github/workflows/linode-cd.yml", "status": "renamed",
                "previous_filename": "apps/product/run.ts"}]], "true"),
            ([[{"filename": ".github/workflows/linode-cd.yml"}], [{"filename": "pnpm-lock.yaml"}]], "true"),
            ([[{"filename": ".github/workflows/linode-cd.yml"}] * 3000], "true"),
        ]:
            with self.subTest(expected=expected, count=sum(map(len, files))):
                with tempfile.TemporaryDirectory() as tmp:
                    paths = Path(tmp) / "paths.json"
                    output = Path(tmp) / "output"
                    paths.write_text(json.dumps(files))
                    subprocess.run(["python3", str(ROOT / ".github/scripts/ci_scope.py"),
                                    "--files-json", str(paths), "--output", str(output)], check=True)
                    self.assertEqual(output.read_text(), f"product={expected}\nblog_native={expected}\n")

    def test_required_jobs_surface_failed_cancelled_skipped_or_missing_scope(self):
        for filename, job, name, flag in [
            ("linode-ci.yml", "test", "Require successful scope and workflow contracts", "PRODUCT"),
            ("blog-dev-bootstrap-check.yml", "native-validator", "Require successful scope classification", "NATIVE"),
        ]:
            workflow = yaml.safe_load((ROOT / ".github/workflows" / filename).read_text())
            definition = workflow["jobs"][job]
            self.assertEqual(definition["if"], "${{ always() }}")
            guard = next(step for step in definition["steps"] if step.get("name") == name)
            for result, value, contract, success in [
                ("success", "false", "success", True),
                ("success", "true", "success", True),
                ("failure", "false", "success", False),
                ("cancelled", "false", "success", False),
                ("skipped", "false", "success", False),
                ("success", "", "success", False),
                ("success", "true", "failure", job != "test"),
            ]:
                outcome = subprocess.run(["bash", "-e", "-c", guard["run"]],
                    env={**os.environ, "SCOPE_RESULT": result, flag: value, "CONTRACT_RESULT": contract})
                self.assertEqual(outcome.returncode == 0, success, (filename, result, value, contract))

    def test_all_runtime_steps_depend_on_successful_relevant_scope(self):
        for filename, job, output in [
            ("linode-ci.yml", "test", "product"),
            ("blog-dev-bootstrap-check.yml", "native-validator", "blog_native"),
        ]:
            workflow = yaml.safe_load((ROOT / ".github/workflows" / filename).read_text())
            steps = workflow["jobs"][job]["steps"]
            for step in steps[2:]:
                self.assertEqual(step["if"], "${{ success() && needs.scope.outputs." + output + " == 'true' }}")

    def test_actual_scope_shell_preserves_push_manual_and_api_failure(self):
        for filename in ["linode-ci.yml", "blog-dev-bootstrap-check.yml"]:
            workflow = yaml.safe_load((ROOT / ".github/workflows" / filename).read_text())
            step = next(s for s in workflow["jobs"]["scope"]["steps"] if s.get("id") == "scope")
            for event in ["push", "workflow_dispatch", "pull_request", "api_failure"]:
                with self.subTest(workflow=filename, event=event), tempfile.TemporaryDirectory() as tmp:
                    directory = Path(tmp)
                    gh = directory / "gh"
                    gh.write_text('#!/bin/bash\necho called >> "$RUNNER_TEMP/gh-called"\n' +
                        ('exit 1\n' if event == "api_failure" else
                         "printf '%s' '[[{\"filename\":\".github/workflows/linode-cd.yml\"}]]'\n"))
                    gh.chmod(0o755)
                    output = directory / "output"
                    outcome = subprocess.run(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", step["run"]],
                        cwd=ROOT, capture_output=True, text=True,
                        env={**os.environ, "PATH": f"{directory}:{os.environ['PATH']}",
                             "RUNNER_TEMP": tmp, "GITHUB_OUTPUT": str(output), "PR_NUMBER": "1320",
                             "GITHUB_REPOSITORY": "daodaoedu/daodao-f2e",
                             "GITHUB_EVENT_NAME": "pull_request" if event == "api_failure" else event})
                    if event == "api_failure":
                        self.assertNotEqual(outcome.returncode, 0)
                        self.assertFalse(output.exists())
                    else:
                        self.assertEqual(outcome.returncode, 0, outcome.stderr)
                        value = "false" if event == "pull_request" else "true"
                        self.assertEqual(output.read_text(), f"product={value}\nblog_native={value}\n")
                    self.assertEqual((directory / "gh-called").exists(), event in ["pull_request", "api_failure"])

if __name__ == "__main__":
    unittest.main()
