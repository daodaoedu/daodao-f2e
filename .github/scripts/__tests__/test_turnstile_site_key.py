"""Every website build path must ship the public Turnstile site key of its own channel.

f2e#1341 only injected NEXT_PUBLIC_TURNSTILE_SITE_KEY in linode-cd.yml, but the
managed release (BLOG_DEV/PROD_RELEASE_MANAGED=true) builds dev and production
website elsewhere, so action-maker never sent a Turnstile token
(daodaoedu/daodao-worker#36).

The same script also pins NEXT_PUBLIC_WORKER_URL for non-production builds: without
it action-maker falls back to the production worker (https://worker.daodao.so), whose
Origin allowlist rejects dev.daodao.so, so dev generation failed with 403.
"""

import importlib.util
import json
import os
import re
import shutil
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import yaml

ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / ".github/scripts/append-turnstile-site-key.sh"
WORKFLOWS = ROOT / ".github/workflows"
# Obviously fake, low-entropy values (real site keys are public anyway) so secret
# scanners do not flag the fixtures.
PROD_KEY = "fake-prod-site-key_1"
DEV_KEY = "fake-dev-site-key_2"
DEV_WORKER = "https://worker-dev.daodao.so"

SPEC = importlib.util.spec_from_file_location(
    "prepare_dev_turnstile",
    ROOT / ".github/scripts/blog_bootstrap/prepare_publication.py",
)
PREPARE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PREPARE)


def steps(workflow):
    data = yaml.safe_load((WORKFLOWS / workflow).read_text())
    for job_name, job in data["jobs"].items():
        for step in job.get("steps", []):
            yield job_name, step


def render(script, values):
    """Substitute ${{ ... }} expressions the way Actions does before bash runs."""

    def replace(match):
        expression = match.group(1).strip()
        if expression not in values:
            raise AssertionError(f"Unexpected expression in step: {expression}")
        return values[expression]

    return re.sub(r"\$\{\{(.*?)\}\}", replace, script)


class RunStep:
    """Run a workflow step's shell in a scratch workspace with pnpm stubbed out."""

    def __init__(self, step, expressions):
        self.step = step
        self.expressions = expressions

    def __call__(self):
        with tempfile.TemporaryDirectory() as temporary:
            workspace = Path(temporary)
            (workspace / ".github/scripts").mkdir(parents=True)
            shutil.copy(SCRIPT, workspace / ".github/scripts" / SCRIPT.name)
            (workspace / "apps/website").mkdir(parents=True)
            (workspace / "apps/product").mkdir(parents=True)
            bin_dir = workspace / "bin"
            bin_dir.mkdir()
            pnpm = bin_dir / "pnpm"
            pnpm.write_text("#!/bin/sh\nexit 0\n")
            pnpm.chmod(pnpm.stat().st_mode | stat.S_IEXEC)
            environment = {
                "PATH": f"{bin_dir}:{os.environ['PATH']}",
                "HOME": temporary,
            }
            for key, value in (self.step.get("env") or {}).items():
                environment[key] = render(str(value), self.expressions)
            subprocess.run(
                ["bash", "-e", "-c", render(self.step["run"], self.expressions)],
                cwd=workspace,
                env=environment,
                check=True,
                capture_output=True,
                text=True,
            )
            return (workspace / "apps/website/.env").read_text()


def site_keys(env_text):
    return [
        line.split("=", 1)[1]
        for line in env_text.splitlines()
        if line.startswith("NEXT_PUBLIC_TURNSTILE_SITE_KEY=")
    ]


def worker_urls(env_text):
    return [
        line.split("=", 1)[1]
        for line in env_text.splitlines()
        if line.startswith("NEXT_PUBLIC_WORKER_URL=")
    ]


EXPRESSIONS = {
    "secrets.ENV_PROD": "NEXT_PUBLIC_API_URL=https://server.daodao.so",
    "secrets.ENV_DEV": "NEXT_PUBLIC_API_URL=https://server-dev.daodao.so",
    "vars.TURNSTILE_SITE_KEY_PROD": PROD_KEY,
    "vars.TURNSTILE_SITE_KEY_DEV": DEV_KEY,
}


class AppendScriptTests(unittest.TestCase):
    def run_script(self, env_text, key, worker_url=None):
        environment = {"PATH": os.environ["PATH"], "TURNSTILE_SITE_KEY": key}
        if worker_url is not None:
            environment["WORKER_URL"] = worker_url
        with tempfile.TemporaryDirectory() as temporary:
            env_file = Path(temporary) / ".env"
            env_file.write_text(env_text)
            process = subprocess.run(
                ["sh", str(SCRIPT), str(env_file)],
                env=environment,
                capture_output=True,
                text=True,
            )
            return process.returncode, env_file.read_text()

    def test_appends_key_after_secret_without_trailing_newline(self):
        code, text = self.run_script("A=1", PROD_KEY)
        self.assertEqual(code, 0)
        self.assertEqual(text.splitlines()[0], "A=1")
        self.assertEqual(site_keys(text), [PROD_KEY])

    def test_secret_value_wins_and_is_not_duplicated(self):
        code, text = self.run_script(
            "NEXT_PUBLIC_TURNSTILE_SITE_KEY=fromsecret\n", PROD_KEY
        )
        self.assertEqual(code, 0)
        self.assertEqual(site_keys(text), ["fromsecret"])

    def test_empty_key_leaves_env_unchanged(self):
        code, text = self.run_script("A=1\n", "")
        self.assertEqual(code, 0)
        self.assertEqual(text, "A=1\n")

    def test_key_cannot_inject_extra_env_lines(self):
        for key in ["abc\nNEXT_PUBLIC_API_URL=https://evil", "a b", "a$b", "a=b"]:
            with self.subTest(key=key):
                code, text = self.run_script("A=1\n", key)
                self.assertNotEqual(code, 0)
                self.assertEqual(text, "A=1\n")

    def test_appends_worker_url_even_without_turnstile_key(self):
        code, text = self.run_script("A=1", "", DEV_WORKER)
        self.assertEqual(code, 0)
        self.assertEqual(text.splitlines()[0], "A=1")
        self.assertEqual(worker_urls(text), [DEV_WORKER])
        self.assertEqual(site_keys(text), [])

    def test_existing_worker_url_is_kept_and_not_duplicated(self):
        code, text = self.run_script(
            "NEXT_PUBLIC_WORKER_URL=https://worker.example.test\n", DEV_KEY, DEV_WORKER
        )
        self.assertEqual(code, 0)
        self.assertEqual(worker_urls(text), ["https://worker.example.test"])
        self.assertEqual(site_keys(text), [DEV_KEY])

    def test_no_worker_url_leaves_it_unset(self):
        code, text = self.run_script("A=1\n", PROD_KEY)
        self.assertEqual(code, 0)
        self.assertEqual(worker_urls(text), [])

    def test_worker_url_cannot_inject_extra_env_lines(self):
        for url in [
            "https://worker-dev.daodao.so\nNEXT_PUBLIC_API_URL=https://evil",
            "http://worker-dev.daodao.so",
            "https://worker-dev.daodao.so/path",
            "https://a b",
            "javascript:alert(1)",
        ]:
            with self.subTest(url=url):
                code, text = self.run_script("A=1\n", "", url)
                self.assertNotEqual(code, 0)
                self.assertEqual(text, "A=1\n")


class WorkflowInjectionTests(unittest.TestCase):
    def step(self, workflow, job, name):
        return next(
            step
            for job_name, step in steps(workflow)
            if job_name == job and step.get("name") == name
        )

    def test_managed_production_publication_ships_the_prod_key(self):
        build = self.step(
            "blog-prod-publish.yml", "publish", "Build approved website only"
        )
        env_text = RunStep(build, EXPRESSIONS)()
        self.assertEqual(site_keys(env_text), [PROD_KEY])
        self.assertIn("NEXT_PUBLIC_API_URL=https://server.daodao.so", env_text)

    def test_linode_cd_website_and_product_use_branch_channel_key(self):
        for job, name in [
            ("build-website", "Create environment files"),
            ("build-product", "Create environment files"),
        ]:
            step = self.step("linode-cd.yml", job, name)
            for branch, expected in [
                ("main", PROD_KEY),
                ("dev", DEV_KEY),
                ("feat/x", DEV_KEY),
            ]:
                with self.subTest(job=job, branch=branch):
                    env_text = RunStep(
                        step, {**EXPRESSIONS, "env.BRANCH_NAME": branch}
                    )()
                    self.assertEqual(site_keys(env_text), [expected])

    def test_linode_cd_points_non_main_builds_at_the_preview_worker(self):
        for job in ["build-website", "build-product"]:
            step = self.step("linode-cd.yml", job, "Create environment files")
            for branch, expected in [
                ("main", []),
                ("dev", [DEV_WORKER]),
                ("feat/x", [DEV_WORKER]),
            ]:
                with self.subTest(job=job, branch=branch):
                    env_text = RunStep(
                        step, {**EXPRESSIONS, "env.BRANCH_NAME": branch}
                    )()
                    self.assertEqual(worker_urls(env_text), expected)

    def test_linode_cd_keeps_worker_url_already_in_env_secret(self):
        step = self.step("linode-cd.yml", "build-website", "Create environment files")
        expressions = {
            **EXPRESSIONS,
            "secrets.ENV_DEV": "NEXT_PUBLIC_WORKER_URL=https://worker.example.test",
            "env.BRANCH_NAME": "dev",
        }
        env_text = RunStep(step, expressions)()
        self.assertEqual(worker_urls(env_text), ["https://worker.example.test"])

    def test_managed_production_publication_does_not_use_the_preview_worker(self):
        build = self.step(
            "blog-prod-publish.yml", "publish", "Build approved website only"
        )
        env_text = RunStep(build, EXPRESSIONS)()
        self.assertNotIn("worker-dev", env_text)

    def test_every_step_writing_website_env_injects_the_site_key(self):
        writers = []
        for workflow in sorted(WORKFLOWS.glob("*.yml")):
            for job, step in steps(workflow.name):
                run = step.get("run", "")
                if re.search(r"(cp|>)\s*[^\n]*apps/website/\.env", run):
                    writers.append((workflow.name, job, step.get("name")))
                    self.assertIn(
                        "append-turnstile-site-key.sh",
                        run,
                        f"{workflow.name}:{job}:{step.get('name')} writes apps/website/.env "
                        "without the Turnstile site key",
                    )
        self.assertIn(
            ("blog-prod-publish.yml", "publish", "Build approved website only"),
            writers,
        )


class ManagedDevelopmentBuildTests(unittest.TestCase):
    def test_dev_bootstrap_prepare_step_receives_only_the_dev_key(self):
        data = yaml.safe_load((WORKFLOWS / "blog-dev-bootstrap.yml").read_text())
        prepare = next(
            step for step in data["jobs"]["prepare"]["steps"] if step.get("id") == "prepare"
        )
        self.assertEqual(
            prepare["env"]["TURNSTILE_SITE_KEY"], "${{ vars.TURNSTILE_SITE_KEY_DEV }}"
        )
        self.assertNotIn("TURNSTILE_SITE_KEY_PROD", json.dumps(data))

    def test_dev_build_environment_carries_the_site_key(self):
        environment = PREPARE.public_environment({"TURNSTILE_SITE_KEY": DEV_KEY})
        self.assertEqual(environment["NEXT_PUBLIC_TURNSTILE_SITE_KEY"], DEV_KEY)
        self.assertEqual(environment["NEXT_PUBLIC_WEBSITE_URL"], "https://dev.daodao.so")
        self.assertEqual(environment["NEXT_PUBLIC_WORKER_URL"], DEV_WORKER)
        self.assertEqual(
            PREPARE.public_environment({})["NEXT_PUBLIC_WORKER_URL"], DEV_WORKER
        )
        self.assertNotIn(
            "NEXT_PUBLIC_TURNSTILE_SITE_KEY", PREPARE.public_environment({})
        )
        with self.assertRaises(ValueError):
            PREPARE.public_environment({"TURNSTILE_SITE_KEY": "a\nb"})

    def test_prepare_passes_the_site_key_to_the_controller_build_env(self):
        captured = {}

        def fake_run(command, **kwargs):
            build_env = Path(command[command.index("--build-env") + 1])
            captured.update(json.loads(build_env.read_text()))
            return subprocess.CompletedProcess(command, 0, '{"ok": true}', "")

        with tempfile.TemporaryDirectory() as temporary:
            private = Path(temporary)
            build = PREPARE.DevelopmentBuild(
                "a" * 40,
                private,
                private / "store",
                "actor",
                "https://github.com/daodaoedu/daodao-f2e/actions/runs/1",
            )
            with patch.dict(os.environ, {"TURNSTILE_SITE_KEY": DEV_KEY}), patch.object(
                PREPARE, "draft_digests", return_value={"article": "b" * 64}
            ), patch.object(PREPARE.subprocess, "run", side_effect=fake_run):
                PREPARE.prepare_one("official-a", "/content", "c" * 40, build)
        self.assertEqual(captured["NEXT_PUBLIC_TURNSTILE_SITE_KEY"], DEV_KEY)


if __name__ == "__main__":
    unittest.main()
