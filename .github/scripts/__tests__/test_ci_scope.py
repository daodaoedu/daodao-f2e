"""CI execution policy: keep contracts while avoiding unrelated product work."""
import importlib.util
from pathlib import Path
import unittest
import os
import subprocess
import tempfile
import sys
from unittest.mock import patch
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

    def test_actual_scope_shell_preserves_push_manual_and_git_failure(self):
        for filename in ["linode-ci.yml", "blog-dev-bootstrap-check.yml"]:
            workflow = yaml.safe_load((ROOT / ".github/workflows" / filename).read_text())
            step = next(s for s in workflow["jobs"]["scope"]["steps"] if s.get("id") == "scope")
            for event in ["push", "workflow_dispatch", "pull_request"]:
                with self.subTest(workflow=filename, event=event), tempfile.TemporaryDirectory() as tmp:
                    output = Path(tmp) / "output"
                    outcome = subprocess.run(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", step["run"]],
                        cwd=ROOT, capture_output=True, text=True,
                        env={**os.environ, "GITHUB_OUTPUT": str(output), "BASE_SHA": "0" * 40,
                             "HEAD_SHA": "1" * 40, "GITHUB_EVENT_NAME": event})
                    if event == "pull_request":
                        self.assertNotEqual(outcome.returncode, 0)
                        self.assertFalse(output.exists())
                    else:
                        self.assertEqual(outcome.returncode, 0, outcome.stderr)
                        self.assertEqual(output.read_text(), "product=true\nblog_native=true\n")

    def test_scope_uses_merge_revision_to_support_pr_heads_without_classifier(self):
        for name in ["linode-ci.yml", "blog-dev-bootstrap-check.yml"]:
            scope = yaml.safe_load((ROOT / ".github/workflows" / name).read_text())["jobs"]["scope"]
            checkout = scope["steps"][0]
            self.assertEqual(checkout["with"]["ref"], "${{ github.sha }}")
            self.assertEqual(checkout["with"]["fetch-depth"], 0)

    def test_cli_uses_immutable_git_revisions_even_after_head_advances(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            def git(*args):
                return subprocess.check_output(["git", "-C", tmp, *args], text=True).strip()
            git("init", "-q")
            def commit():
                git("add", ".")
                git("-c", "user.name=CI Test", "-c", "user.email=ci@test.invalid", "commit", "-qm", "fixture")
                return git("rev-parse", "HEAD")
            cd = directory / ".github/workflows/linode-cd.yml"
            cd.parent.mkdir(parents=True)
            cd.write_text("base")
            runtime = directory / "product.ts"
            runtime.write_text("base")
            base = commit()
            cd.write_text("pinned action")
            runtime.write_text("runtime changed")
            old_head = commit()
            runtime.write_text("base")
            new_head = commit()
            for head, expected in [(old_head, "true"), (new_head, "false"), (old_head, "true")]:
                output = directory / "output"
                output.unlink(missing_ok=True)
                outcome = subprocess.run(["python3", str(ROOT / ".github/scripts/ci_scope.py"),
                    "--base", base, "--head", head, "--output", str(output)], cwd=directory, capture_output=True, text=True)
                self.assertEqual(outcome.returncode, 0, outcome.stderr)
                self.assertEqual(output.read_text(), f"product={expected}\nblog_native={expected}\n")
            git("checkout", "-q", base)
            cd.unlink()
            git("mv", "product.ts", ".github/workflows/linode-cd.yml")
            renamed_head = commit()
            output = directory / "rename-output"
            subprocess.run(["python3", str(ROOT / ".github/scripts/ci_scope.py"),
                "--base", base, "--head", renamed_head, "--output", str(output)], cwd=directory, check=True)
            self.assertEqual(output.read_text(), "product=true\nblog_native=true\n")

    def test_invalid_revisions_never_reach_git_or_create_output(self):
        payloads = ["--help", "--output=/tmp/injected", "a" * 40 + ";echo injected",
                    "a" * 40 + "\n", "$(echo injected)", "a" * 39, "a" * 41,
                    "../HEAD", "HEAD~1", "", "A" * 40]
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "output"
            for option in ["--base", "--head"]:
                for payload in payloads:
                    argv = ["ci_scope", "--base=" + "a" * 40, "--head=" + "b" * 40,
                            "--output", str(output)]
                    argv[1 if option == "--base" else 2] = option + "=" + payload
                    with self.subTest(option=option, payload=payload), patch.object(sys, "argv", argv), \
                         patch.object(module.subprocess, "check_output") as command:
                        with self.assertRaises(ValueError):
                            module.main()
                        command.assert_not_called()
                        self.assertFalse(output.exists())

    def test_validated_revisions_are_passed_as_one_literal_revision_argument(self):
        base, head = "a" * 40, "b" * 40
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "output"
            argv = ["ci_scope", "--base", base, "--head", head, "--output", str(output)]
            with patch.object(sys, "argv", argv), patch.object(module.subprocess, "check_output",
                    return_value=b".github/workflows/linode-cd.yml\0") as command:
                module.main()
                command.assert_called_once_with([
                    "git", "diff", "--no-renames", "--name-only", "-z", base + "..." + head, "--"])
            self.assertEqual(output.read_text(), "product=false\nblog_native=false\n")

if __name__ == "__main__":
    unittest.main()
