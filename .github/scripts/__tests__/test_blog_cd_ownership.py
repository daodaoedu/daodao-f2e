import os
import re
import subprocess
import tempfile
import unittest
from pathlib import Path

import yaml
from test_blog_dev_preview import workflow_condition

ROOT = Path(__file__).resolve().parents[3]
WORKFLOW = ROOT / ".github/workflows/linode-cd.yml"
HELPER = ROOT / ".github/scripts/blog-cd-ownership.py"


def context(branch="dev", managed="true"):
    return {
        "github.repository": "daodaoedu/daodao-f2e",
        "github.event_name": "workflow_run",
        "github.event.workflow_run.head_repository.full_name": "daodaoedu/daodao-f2e",
        "github.event.workflow_run.head_repository.fork": False,
        "github.event.workflow_run.conclusion": "success",
        "github.event.workflow_run.event": "push",
        "inputs.force_deploy": False,
        "env.BRANCH_NAME": branch,
        "vars.BLOG_DEV_RELEASE_MANAGED": managed,
        "needs.detect-changes.outputs.build-website": "true",
        "needs.detect-changes.outputs.build-product": "true",
        "needs.detect-changes.outputs.legacy-website": "false"
        if branch == "dev" and managed not in ("", "false")
        else "true",
        "needs.build-website.result": "success",
        "needs.build-product.result": "success",
        "needs.deploy.result": "success",
        "needs.verify.result": "success",
        "needs.deploy.outputs.website": "false"
        if branch == "dev" and managed.lower() not in ("", "false")
        else "true",
        "needs.deploy.outputs.controlled-branch": "true"
        if branch in ("dev", "main")
        else "false",
        "needs.deploy.outputs.dev-branch": "true" if branch == "dev" else "false",
        "steps.ownership.outputs.website": "false",
        "inputs.app": "all",
    }


class BlogCdOwnershipTests(unittest.TestCase):
    def test_product_only_production_keeps_production_environment(self):
        data = context("main")
        data["needs.build-website.outputs.image-tag"] = ""
        data["needs.build-product.outputs.image-tag"] = "prod"
        self.assertTrue(
            workflow_condition(
                self.jobs["deploy"]["environment"]
                .replace("'production'", "true")
                .replace("'development'", "false"),
                data,
            ),
        )

    def test_product_detection_uses_last_successful_product_revision(self):
        step = next(
            s
            for s in self.jobs["detect-changes"]["steps"]
            if s.get("name") == "Detect file changes"
        )
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)

            def git(*args):
                return subprocess.check_output(
                    ["git", "-C", str(root), "-c", "core.hooksPath=/dev/null", *args],
                    text=True,
                ).strip()

            git("init", "-q")
            git("config", "user.name", "Fixture")
            git("config", "user.email", "fixture@example.invalid")
            (root / "initial").touch()
            git("add", ".")
            git("commit", "-qm", "initial")
            git("update-ref", "refs/deploy/main", "HEAD")
            (root / "apps/product").mkdir(parents=True)
            (root / "apps/product/product.ts").write_text("already deployed")
            git("add", ".")
            git("commit", "-qm", "product")
            git("update-ref", "refs/deploy/main-product", "HEAD")
            (root / "apps/website").mkdir(parents=True)
            (root / "apps/website/site.ts").write_text("website only")
            git("add", ".")
            git("commit", "-qm", "website")
            output = root / "outputs"
            subprocess.run(
                ["bash", "-e", "-c", step["run"]],
                cwd=root,
                env={
                    **os.environ,
                    "BRANCH_NAME": "main",
                    "EVENT_NAME": "workflow_run",
                    "APP_INPUT": "",
                    "GITHUB_OUTPUT": str(output),
                },
                capture_output=True,
                text=True,
                check=True,
            )
            actual = dict(
                line.split("=", 1) for line in output.read_text().splitlines()
            )
            self.assertEqual(actual["website"], "true")
            self.assertEqual(actual["product"], "false")

    def test_product_reference_advances_only_after_verified_production_product(self):
        data = context("main")
        data.update(
            {
                "github.event.workflow_run.head_branch": "main",
                "github.ref_name": "dev",
                "needs.deploy.outputs.product": "true",
            }
        )
        expression = self.jobs["update-product-deploy-ref"]["if"]
        self.assertTrue(workflow_condition(expression, data))
        for key, value in (
            ("needs.verify.result", "failure"),
            ("needs.verify.result", "cancelled"),
            ("needs.deploy.result", "failure"),
            ("needs.deploy.outputs.product", "false"),
            ("github.event.workflow_run.head_branch", "dev"),
        ):
            with self.subTest(key=key, value=value):
                self.assertFalse(workflow_condition(expression, {**data, key: value}))

    def test_all_legacy_channels_lock_before_shared_host_mutation(self):
        step = next(
            s
            for s in self.jobs["deploy"]["steps"]
            if s.get("name") == "Deploy to Linode"
        )
        parts = re.split(
            r"\n\s*export APP_DIR=", step["run"].split("<< ENDSSH\n", 1)[1], maxsplit=1
        )
        self.assertEqual(len(parts), 2)
        prefix = parts[0]
        for channel in ("prod", "dev", "feat"):
            with (
                self.subTest(channel=channel),
                tempfile.TemporaryDirectory() as directory,
            ):
                root = Path(directory)
                lock = root / "host.lock"
                marker = root / "locked"
                binary = root / "flock"
                binary.write_text('#!/bin/sh\nprintf "%s\\n" "$*" > "$LOCK_LOG"\n')
                binary.chmod(0o755)
                source = prefix.replace(
                    "/var/lock/daodao-production-deploy.lock", str(lock)
                )
                subprocess.run(
                    ["bash", "-e", "-c", source],
                    check=True,
                    capture_output=True,
                    text=True,
                    env={
                        **os.environ,
                        "APP_ENV": channel,
                        "LOCK_LOG": str(marker),
                        "PATH": str(root) + os.pathsep + os.environ["PATH"],
                    },
                )
                self.assertTrue(lock.is_file())
                self.assertEqual(marker.read_text().strip(), "-w 600 9")

    def setUp(self):
        self.jobs = yaml.safe_load(WORKFLOW.read_text())["jobs"]

    def test_managed_dev_website_never_builds_even_when_forced(self):
        for manual in [False, True]:
            data = context()
            if manual:
                data.update(
                    {
                        "github.event_name": "workflow_dispatch",
                        "inputs.force_deploy": True,
                    }
                )
            self.assertFalse(workflow_condition(self.jobs["build-website"]["if"], data))

    def test_shared_ref_does_not_certify_skipped_requested_dev_website(self):
        self.assertFalse(
            workflow_condition(self.jobs["update-deploy-ref"]["if"], context())
        )

    def test_product_and_other_channels_keep_their_decisions(self):
        for branch in ["dev", "main", "feat/example", "DEV"]:
            for managed in ["", "false", "true", "unexpected"]:
                data = context(branch, managed)
                with self.subTest(branch=branch, managed=managed):
                    self.assertTrue(
                        workflow_condition(self.jobs["build-product"]["if"], data)
                    )
                    if branch != "dev":
                        self.assertTrue(
                            workflow_condition(self.jobs["build-website"]["if"], data)
                        )
                        self.assertTrue(
                            workflow_condition(
                                self.jobs["update-deploy-ref"]["if"], data
                            )
                        )

    def step(self, job, identifier):
        return next(s for s in self.jobs[job]["steps"] if s.get("id") == identifier)

    def run_policy_shell(
        self, job, branch, flag, requested=True, helper_present=True, production_flag=""
    ):
        step = self.step(job, "ownership")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            if helper_present:
                target = root / ".github/scripts/blog-cd-ownership.py"
                target.parent.mkdir(parents=True)
                target.write_bytes(HELPER.read_bytes())
            trusted_sha = "a" * 40
            mutable_sentinel = root / "mutable-helper-executed"
            if helper_present and job == "detect-changes" and branch in ("dev", "main"):
                for args in [
                    ["init", "-q"],
                    ["add", ".github/scripts/blog-cd-ownership.py"],
                    [
                        "-c",
                        "user.name=Fixture",
                        "-c",
                        "user.email=fixture@example.invalid",
                        "commit",
                        "-qm",
                        "trusted workflow source",
                    ],
                ]:
                    subprocess.run(
                        ["git", "-C", str(root), *args], check=True, capture_output=True
                    )
                trusted_sha = subprocess.check_output(
                    ["git", "-C", str(root), "rev-parse", "HEAD"], text=True
                ).strip()
                target.write_text(
                    "from pathlib import Path\nPath("
                    + repr(str(mutable_sentinel))
                    + ").touch()\nraise SystemExit(75)\n"
                )
            mutable_head = trusted_sha
            if helper_present and job == "detect-changes" and branch in ("dev", "main"):
                for args in [
                    ["add", ".github/scripts/blog-cd-ownership.py"],
                    [
                        "-c",
                        "user.name=Fixture",
                        "-c",
                        "user.email=fixture@example.invalid",
                        "commit",
                        "-qm",
                        "mutable branch helper",
                    ],
                ]:
                    subprocess.run(
                        ["git", "-C", str(root), *args], check=True, capture_output=True
                    )
                mutable_head = subprocess.check_output(
                    ["git", "-C", str(root), "rev-parse", "HEAD"], text=True
                ).strip()
                self.assertNotEqual(mutable_head, trusted_sha)
            temporary = root / "runner-temp"
            temporary.mkdir()
            output = root / "output"
            sentinel = root / "network-command-called"
            bin_dir = root / "bin"
            bin_dir.mkdir()
            for name in ["gh", "curl", "wget"]:
                trap = bin_dir / name
                trap.write_text(f'#!/bin/sh\nprintf bad > "{sentinel}"\nexit 90\n')
                trap.chmod(0o755)
            env = {
                **os.environ,
                "BRANCH_NAME": branch,
                "TRUSTED_WORKFLOW_SHA": trusted_sha,
                "RUNNER_TEMP": str(temporary),
                "BLOG_DEV_RELEASE_MANAGED": flag,
                "BLOG_PROD_RELEASE_MANAGED": production_flag,
                "REQUESTED": str(requested).lower(),
                "GITHUB_OUTPUT": str(output),
                "PATH": str(bin_dir) + os.pathsep + os.environ["PATH"],
                "PYTHONDONTWRITEBYTECODE": "1",
            }
            result = subprocess.run(
                ["bash", "-e", "-c", step["run"]],
                cwd=root,
                env=env,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertFalse(sentinel.exists())
            self.assertFalse(mutable_sentinel.exists())
            if helper_present and job == "detect-changes" and branch in ("dev", "main"):
                self.assertEqual(
                    subprocess.check_output(
                        ["git", "-C", str(root), "rev-parse", "HEAD"], text=True
                    ).strip(),
                    mutable_head,
                )
            self.assertFalse(list(temporary.iterdir()))
            return dict(line.split("=", 1) for line in output.read_text().splitlines())

    def test_detector_executes_trusted_git_object_not_mutable_branch_helper(self):
        self.assertEqual(
            self.run_policy_shell("detect-changes", "dev", "true")["website"], "false"
        )
        step = self.step("detect-changes", "ownership")
        self.assertEqual(
            step["env"]["TRUSTED_WORKFLOW_SHA"], "${{ github.workflow_sha }}"
        )

    def test_actual_detect_and_deploy_shell_policy_matrix(self):
        for job in ["detect-changes", "deploy"]:
            for branch in ["dev", "main", "feat/example", "DEV"]:
                for flag in [
                    "",
                    "false",
                    "FALSE",
                    "true",
                    "TRUE",
                    "unexpected",
                    "$(touch never-run)",
                ]:
                    for requested in [False, True]:
                        with self.subTest(
                            job=job, branch=branch, flag=flag, requested=requested
                        ):
                            expected = requested and (
                                branch != "dev" or flag.lower() in ["", "false"]
                            )
                            output = self.run_policy_shell(job, branch, flag, requested)
                            self.assertEqual(output["website"], str(expected).lower())
                            self.assertEqual(
                                output["dev"], str(branch == "dev").lower()
                            )

    def test_actual_production_managed_guard_preserves_product_scope(self):
        for job in ("detect-changes", "deploy"):
            for flag in ("true", "TRUE", "unknown"):
                with self.subTest(job=job, flag=flag):
                    result = self.run_policy_shell(
                        job, "main", "false", production_flag=flag
                    )
                    self.assertEqual(result["website"], "false")
                    self.assertEqual(result["controlled"], "true")
                    self.assertEqual(
                        self.step(job, "ownership")["env"]["BLOG_PROD_RELEASE_MANAGED"],
                        "${{ vars.BLOG_PROD_RELEASE_MANAGED }}",
                    )
        data = context("main")
        data["needs.build-website.result"] = "skipped"
        data["needs.deploy.outputs.website"] = "false"
        self.assertTrue(workflow_condition(self.jobs["verify"]["if"], data))
        self.assertFalse(workflow_condition(self.jobs["update-deploy-ref"]["if"], data))

    def test_nondev_older_checkout_does_not_require_the_new_helper(self):
        for job in ["detect-changes", "deploy"]:
            for branch in ["feat/example", "DEV"]:
                self.assertEqual(
                    self.run_policy_shell(job, branch, "true", helper_present=False)[
                        "website"
                    ],
                    "true",
                )

    def test_deploy_and_verification_use_actual_ownership_output(self):
        for job, step_name, expected_expression in [
            ("deploy", "Deploy to Linode", "steps.ownership.outputs.website"),
            ("verify", "Deployment Verification", "needs.deploy.outputs.website"),
        ]:
            step = next(
                s for s in self.jobs[job]["steps"] if s.get("name") == step_name
            )
            for allowed in ["true", "false"]:
                data = context()
                data[expected_expression] = allowed
                self.assertEqual(
                    workflow_condition(step["env"]["DEPLOY_WEBSITE"], data), allowed
                )

    def test_secret_acquisition_is_skipped_when_website_blocked_and_no_product(self):
        data = context()
        data["needs.build-product.result"] = "skipped"
        for name in [
            "Debug - Check secrets",
            "Set up SSH",
            "Add Linode to known_hosts",
            "Create environment files on Linode",
            "Deploy to Linode",
        ]:
            step = next(
                s for s in self.jobs["deploy"]["steps"] if s.get("name") == name
            )
            self.assertFalse(workflow_condition(step.get("if"), data), name)
        data["needs.build-product.result"] = "success"
        self.assertTrue(
            workflow_condition(
                next(
                    s
                    for s in self.jobs["deploy"]["steps"]
                    if s.get("name") == "Deploy to Linode"
                )["if"],
                data,
            )
        )

    def test_prod_job_uses_the_trusted_ownership_helper(self):
        checkout = self.step("deploy", "ownership-source")
        self.assertTrue(workflow_condition(checkout["if"], context("main")))
        self.assertEqual(checkout["with"]["ref"], "${{ github.workflow_sha }}")
        self.assertFalse(checkout["with"]["persist-credentials"])

    def test_production_deploys_from_main_and_frozen_prod_never_deploys(self):
        # 2026-12 cutover: main replaces prod as the production branch.
        workflow = yaml.safe_load(WORKFLOW.read_text())
        triggers = workflow.get("on", workflow.get(True))["workflow_run"]["branches"]
        self.assertIn("main", triggers)
        self.assertNotIn("prod", triggers)

        import importlib.util

        spec = importlib.util.spec_from_file_location("blog_cd_ownership", HELPER)
        helper = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(helper)
        main = helper.decide("main", True, "", "true")
        self.assertEqual((main["controlled"], main["managed"], main["website"]), (True, True, False))
        prod = helper.decide("prod", True, "", "true")
        self.assertEqual((prod["controlled"], prod["managed"]), (False, False))

        data = {**context("main"), "github.ref_name": "dev", "needs.deploy.outputs.product": "true"}
        expression = self.jobs["update-product-deploy-ref"]["if"]
        self.assertTrue(
            workflow_condition(expression, {**data, "github.event.workflow_run.head_branch": "main"})
        )
        self.assertFalse(
            workflow_condition(expression, {**data, "github.event.workflow_run.head_branch": "prod"})
        )

    def test_managed_dev_product_is_still_verified_without_website_job(self):
        data = context()
        data["needs.build-website.result"] = "skipped"
        self.assertTrue(workflow_condition(self.jobs["verify"]["if"], data))
        data["needs.build-product.result"] = "failure"
        self.assertFalse(workflow_condition(self.jobs["verify"]["if"], data))
        for branch in ["feat/example"]:
            data = context(branch)
            self.assertTrue(workflow_condition(self.jobs["verify"]["if"], data))
            data["needs.build-website.result"] = "skipped"
            self.assertFalse(workflow_condition(self.jobs["verify"]["if"], data))

    def test_filtered_snapshot_is_wired_to_website_build_without_changing_product(self):
        for branch in ["dev", "main", "feat/example", "DEV"]:
            selected = self.run_policy_shell("detect-changes", branch, "true")
            data = context(branch)
            data.update(
                {
                    "steps.changes.outputs.website": "true",
                    "steps.changes.outputs.product": "true",
                    "steps.ownership.outputs.website": selected["website"],
                    "steps.ownership.outputs.managed": selected["managed"],
                }
            )
            for key, expression in self.jobs["detect-changes"]["outputs"].items():
                data["needs.detect-changes.outputs." + key] = workflow_condition(
                    expression, data
                )
            self.assertEqual(
                workflow_condition(self.jobs["build-website"]["if"], data),
                branch != "dev",
            )
            self.assertTrue(workflow_condition(self.jobs["build-product"]["if"], data))

    def test_dev_notification_does_not_claim_blocked_website_was_deployed(self):
        step = self.jobs["notify"]["steps"][0]
        script = step["run"]
        start = script.index('DEPLOYED_APPS=""')
        script = (
            script[start : script.index("curl -X POST", start)]
            + '\nprintf "%s" "$DEPLOYED_APPS"\n'
        )
        for dev, selected, expected in [
            ("true", "false", "Product"),
            ("true", "true", "Website, Product"),
            ("false", "false", "Website, Product"),
        ]:
            result = subprocess.run(
                ["bash", "-e", "-c", script],
                env={
                    **os.environ,
                    "DEV_CHANNEL": dev,
                    "DEPLOY_WEBSITE_SELECTED": selected,
                    "BUILD_WEBSITE_STATUS": "success",
                    "BUILD_PRODUCT_STATUS": "success",
                },
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stdout, expected)

    def test_notification_names_managed_website_handoff(self):
        # daodao#563: a skipped managed website must not look like "nothing to do".
        step = self.jobs["notify"]["steps"][0]
        script = step["run"]
        start = script.index('DEPLOYED_APPS=""')
        script = (
            script[start : script.index("curl -X POST", start)]
            + '\nprintf "%s" "$DEPLOYED_APPS"\n'
        )
        handoff = "Website → managed 發布（Website managed sync）"
        for requested, managed, product, expected in [
            ("true", "true", "success", "Product; " + handoff),
            ("true", "true", "skipped", handoff),
            ("false", "true", "success", "Product"),
            ("true", "false", "success", "Product"),
        ]:
            with self.subTest(requested=requested, managed=managed, product=product):
                result = subprocess.run(
                    ["bash", "-e", "-c", script],
                    env={
                        **os.environ,
                        "DEV_CHANNEL": "true",
                        "DEPLOY_WEBSITE_SELECTED": "false",
                        "BUILD_WEBSITE_STATUS": "skipped",
                        "BUILD_PRODUCT_STATUS": product,
                        "WEBSITE_REQUESTED": requested,
                        "WEBSITE_MANAGED": managed,
                    },
                    capture_output=True,
                    text=True,
                    check=False,
                )
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stdout, expected)

    def test_managed_handoff_summary_only_when_website_changed_and_managed(self):
        step = next(
            s
            for s in self.jobs["detect-changes"]["steps"]
            if s.get("name") == "Explain managed website handoff"
        )
        for website, managed, expected in [
            ("true", "true", True),
            ("true", "false", False),
            ("false", "true", False),
        ]:
            data = {
                "steps.changes.outputs.website": website,
                "steps.ownership.outputs.managed": managed,
            }
            with self.subTest(website=website, managed=managed):
                self.assertEqual(workflow_condition(step["if"], data), expected)
        self.assertIn("website-managed-sync.yml", step["run"])

    def test_product_only_dev_ref_may_advance_but_requested_web_cannot(self):
        data = context()
        data["needs.detect-changes.outputs.build-website"] = "false"
        self.assertTrue(workflow_condition(self.jobs["update-deploy-ref"]["if"], data))
        data["needs.detect-changes.outputs.build-website"] = "true"
        self.assertFalse(workflow_condition(self.jobs["update-deploy-ref"]["if"], data))
        data["needs.deploy.outputs.website"] = "true"
        self.assertTrue(workflow_condition(self.jobs["update-deploy-ref"]["if"], data))


if __name__ == "__main__":
    unittest.main()
