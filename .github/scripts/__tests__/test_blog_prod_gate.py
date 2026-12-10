"""Production release authorization must bind CI, source and private approvals."""

import copy
import importlib.util
import json
import os
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / "blog_prod_gate.py"
SPEC = importlib.util.spec_from_file_location("blog_prod_gate", SCRIPT)
gate = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(gate)
SHA = "a" * 40
CONTENT = "b" * 40
REPOSITORY = "daodaoedu/daodao-f2e"


def environment():
    return {
        "GITHUB_REPOSITORY": REPOSITORY,
        "GITHUB_EVENT_NAME": "workflow_dispatch",
        "GITHUB_REF": "refs/heads/main",
        "GITHUB_SHA": SHA,
        "BLOG_PROD_CONTENT_SHA": CONTENT,
        "BLOG_PROD_RELEASE_MANAGED": "true",
        "BLOG_PROD_APPROVALS": json.dumps(
            [
                {
                    "id": "guide",
                    "digest": "c" * 64,
                    "reviewer": "pm",
                    "evidence": "review-539",
                }
            ]
        ),
    }


class GateTests(unittest.TestCase):
    def setUp(self):
        self.env = environment()
        self.workflow = {
            "id": 12,
            "path": ".github/workflows/linode-ci.yml",
            "state": "active",
        }
        self.run = {
            "id": 45,
            "workflow_id": 12,
            "path": ".github/workflows/linode-ci.yml",
            "repository": {"full_name": REPOSITORY, "fork": False},
            "head_repository": {"full_name": REPOSITORY, "fork": False},
            "head_branch": "main",
            "head_sha": SHA,
            "event": "push",
            "status": "completed",
            "conclusion": "success",
            "run_attempt": 2,
        }
        self.calls = []
        # What https://daodao.so/blog-release.json currently serves.
        self.marker = {"frontend_sha": "e" * 40, "content_sha": "d" * 40}
        self.marker_reads = 0

    def read_marker(self):
        self.marker_reads += 1
        return copy.deepcopy(self.marker)

    def api(self, endpoint):
        self.calls.append(endpoint)
        if endpoint.endswith("git/ref/heads/main"):
            return {"object": {"sha": SHA}}
        if endpoint.endswith("actions/workflows/linode-ci.yml"):
            return copy.deepcopy(self.workflow)
        if endpoint.endswith("actions/runs/45"):
            return copy.deepcopy(self.run)
        if "actions/workflows/linode-cd.yml/runs?" in endpoint:
            return {"workflow_runs": []}
        self.fail(f"Unexpected API endpoint: {endpoint}")

    def authorize(self, **kwargs):
        return gate.authorize(self.env, "45", SHA, self.api, self.read_marker, **kwargs)

    def test_success_binds_source_content_and_exact_ci(self):
        result = self.authorize()
        self.assertEqual(result["frontend_sha"], SHA)
        self.assertEqual(result["content_sha"], CONTENT)
        self.assertEqual(result["baseline_content_sha"], "d" * 40)
        self.assertEqual(result["ci_run_id"], 45)
        self.assertEqual(result["ci_run_attempt"], 2)
        self.assertEqual(result["approvals"][0]["reviewer"], "pm")
        self.assertIn(SHA, result["release_id"])
        self.assertIn(CONTENT, result["release_id"])
        self.assertEqual(len(self.calls), 4)

    def queue_environment(self):
        first_baseline = self.marker["content_sha"]
        second = "e" * 40
        first_approval = json.loads(self.env["BLOG_PROD_APPROVALS"])
        second_approval = [{
            "id": "following", "digest": "f" * 64, "reviewer": "pm", "evidence": "review-540",
        }]
        self.env.update(
            BLOG_PROD_PUBLICATION_QUEUE=json.dumps([
                {
                    "article_id": "guide",
                    "publish_at": "2020-01-01T09:00:00+08:00",
                    "content_sha": CONTENT,
                    "baseline_content_sha": first_baseline,
                },
                {
                    "article_id": "following",
                    "publish_at": "9999-01-02T09:00:00+08:00",
                    "content_sha": second,
                    "baseline_content_sha": CONTENT,
                },
            ]),
            BLOG_PROD_QUEUE_APPROVALS=json.dumps({
                CONTENT: first_approval, second: first_approval + second_approval,
            }),
            BLOG_PROD_EXPECTED_CONTENT_SHA=CONTENT,
            BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA=first_baseline,
        )
        return first_baseline, second

    def test_queue_freezes_only_the_selected_revision_and_its_approvals(self):
        baseline, _ = self.queue_environment()
        snapshot = self.authorize()
        self.assertEqual(snapshot["baseline_content_sha"], baseline)
        self.assertEqual(snapshot["content_sha"], CONTENT)
        self.assertEqual(snapshot["queue_article_id"], "guide")
        self.assertEqual([x["id"] for x in snapshot["approvals"]], ["guide"])

        approval_sets = json.loads(self.env["BLOG_PROD_QUEUE_APPROVALS"])
        approval_sets[CONTENT][0]["evidence"] = "changed"
        self.env["BLOG_PROD_QUEUE_APPROVALS"] = json.dumps(approval_sets)
        with self.assertRaises(ValueError):
            gate.check_snapshot(snapshot, self.env, SHA, self.api, self.read_marker)

    def test_queue_gate_rejects_future_or_stale_pairs_and_legacy_override(self):
        baseline, second = self.queue_environment()
        cases = [
            {"BLOG_PROD_EXPECTED_CONTENT_SHA": second,
             "BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA": CONTENT},
            {"BLOG_PROD_EXPECTED_CONTENT_SHA": second,
             "BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA": baseline},
            {"BLOG_PROD_QUEUE_APPROVALS": "{}"},
            {"BLOG_PROD_PUBLICATION_QUEUE": ""},
            {"BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA": ""},
            {"BLOG_PROD_PUBLICATION_SCHEDULE": "{}"},
            {"BLOG_PROD_LEGACY_BOOTSTRAP": "true"},
        ]
        for change in cases:
            with self.subTest(change=change), patch.dict(self.env, change):
                with self.assertRaises(ValueError):
                    self.authorize()
        self.assertEqual(self.calls, [])

    def test_queue_frontend_refresh_uses_the_live_versions_own_approvals(self):
        _, second = self.queue_environment()
        self.env.update(
            BLOG_PROD_EXPECTED_CONTENT_SHA=second,
            BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA=second,
        )
        self.marker["content_sha"] = second
        snapshot = self.authorize()
        self.assertEqual(snapshot["content_sha"], snapshot["baseline_content_sha"])
        self.assertEqual([x["id"] for x in snapshot["approvals"]], ["guide", "following"])
        self.assertNotIn("queue_article_id", snapshot)

    def test_queue_frontend_refresh_of_pre_queue_content_needs_no_published_variable(self):
        # Live content predates the queue (no queue approval set): its own
        # BLOG_PROD_APPROVALS apply because the live marker proves it is live.
        baseline, _ = self.queue_environment()
        self.env.update(
            BLOG_PROD_EXPECTED_CONTENT_SHA=baseline,
            BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA=baseline,
        )
        self.env.pop("BLOG_PROD_PUBLISHED_CONTENT_SHA", None)
        snapshot = self.authorize()
        self.assertEqual(snapshot["baseline_content_sha"], baseline)
        self.assertEqual([x["id"] for x in snapshot["approvals"]], ["guide"])

    def test_queue_frontend_refresh_rejects_content_that_is_not_live(self):
        baseline, _ = self.queue_environment()
        self.env.update(
            BLOG_PROD_EXPECTED_CONTENT_SHA=baseline,
            BLOG_PROD_EXPECTED_BASELINE_CONTENT_SHA=baseline,
            # A stale stored value must not vouch for it either.
            BLOG_PROD_PUBLISHED_CONTENT_SHA=baseline,
        )
        for marker in ({"frontend_sha": "e" * 40, "content_sha": "9" * 40}, None):
            self.marker = marker
            with self.subTest(marker=marker), self.assertRaises(ValueError):
                self.authorize()
        self.assertEqual(self.calls, [])

    def test_queue_changes_must_match_the_selected_article(self):
        previous = {"first": "review-one"}
        candidate = {**previous, "second": "review-two"}
        gate.require_only_queued_article("second", previous, candidate)
        for unexpected in (
            {**candidate, "third": "review-three"},
            {**candidate, "first": "another-review"},
            {"second": "review-two"},
            previous,
        ):
            with self.subTest(unexpected=unexpected), self.assertRaises(ValueError):
                gate.require_only_queued_article("second", previous, unexpected)

    def test_manual_nonprod_fork_and_disabled_managed_contexts_reject_before_api(self):
        for key, value in [
            ("GITHUB_REPOSITORY", "fork/daodao-f2e"),
            ("GITHUB_EVENT_NAME", "pull_request"),
            ("GITHUB_REF", "refs/heads/dev"),
            ("BLOG_PROD_RELEASE_MANAGED", "false"),
            ("BLOG_PROD_RELEASE_MANAGED", "yes"),
        ]:
            with self.subTest(key=key, value=value):
                self.env = environment()
                self.env[key] = value
                with self.assertRaises(ValueError):
                    self.authorize()
                self.assertEqual(self.calls, [])

    def test_invalid_sha_and_ci_ids_rejected_without_api(self):
        for ci in ("0", "-1", "45\n", "4e2", "+45", "４５", "4５", "4٥"):
            with self.subTest(ci=ci), self.assertRaises(ValueError):
                gate.authorize(self.env, ci, SHA, self.api, self.read_marker)
        for key in ("GITHUB_SHA", "BLOG_PROD_CONTENT_SHA"):
            for value in ("", "a" * 39, "A" * 40, "a" * 40 + "\n"):
                self.env = environment()
                self.env[key] = value
                with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                    self.authorize()
        self.assertEqual(self.calls, [])

    def test_checkout_or_current_prod_mismatch_rejects(self):
        with self.assertRaises(ValueError):
            gate.authorize(self.env, "45", "d" * 40, self.api, self.read_marker)
        self.env["GITHUB_SHA"] = "e" * 40
        with self.assertRaises(ValueError):
            gate.authorize(self.env, "45", "e" * 40, self.api, self.read_marker)

    def test_ci_identity_failure_incomplete_wrong_source_and_pull_request_reject(self):
        mutations = [
            ("id", 46),
            ("workflow_id", 99),
            ("path", ".github/workflows/fake.yml"),
            ("head_sha", "d" * 40),
            ("head_branch", "dev"),
            # CI on the frozen prod branch no longer certifies a production release.
            ("head_branch", "prod"),
            ("event", "pull_request"),
            ("status", "in_progress"),
            ("conclusion", "failure"),
            ("conclusion", "cancelled"),
            ("conclusion", "skipped"),
            ("conclusion", None),
            ("repository", {"full_name": "fork/daodao-f2e", "fork": False}),
            ("head_repository", {"full_name": REPOSITORY, "fork": True}),
            ("head_repository", {"full_name": REPOSITORY}),
        ]
        original = copy.deepcopy(self.run)
        for key, value in mutations:
            self.run = copy.deepcopy(original)
            self.run[key] = value
            with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                self.authorize()

    def test_manual_ci_for_exact_production_revision_is_allowed(self):
        self.run["event"] = "workflow_dispatch"
        self.assertEqual(self.authorize()["ci_run_id"], 45)

    def test_workflow_metadata_must_match_canonical_active_ci(self):
        for key, value in (
            ("path", "evil.yml"),
            ("state", "disabled_manually"),
            ("id", "12"),
        ):
            with self.subTest(key=key):
                original = self.workflow[key]
                self.workflow[key] = value
                with self.assertRaises(ValueError):
                    self.authorize()
                self.workflow[key] = original

    def test_missing_approval_never_produces_release(self):
        for approvals in ("", "[]", "{}", "not json"):
            self.env["BLOG_PROD_APPROVALS"] = approvals
            with self.subTest(approvals=approvals), self.assertRaises(ValueError):
                self.authorize()

    def test_recheck_rejects_changed_approval_content_or_ci_attempt(self):
        snapshot = self.authorize()
        for key, value in [
            ("BLOG_PROD_CONTENT_SHA", "e" * 40),
            (
                "BLOG_PROD_APPROVALS",
                self.env["BLOG_PROD_APPROVALS"].replace("review-539", "new-review"),
            ),
        ]:
            original = self.env[key]
            self.env[key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                gate.check_snapshot(snapshot, self.env, SHA, self.api, self.read_marker)
            self.env[key] = original
        self.run["run_attempt"] = 3
        with self.assertRaises(ValueError):
            gate.check_snapshot(snapshot, self.env, SHA, self.api, self.read_marker)

    def test_baseline_is_the_content_currently_live_not_a_stored_setting(self):
        # daodao-f2e incident 2026-12-06: a stale published variable must not
        # decide the baseline; whatever /blog-release.json serves does.
        self.env["BLOG_PROD_PUBLISHED_CONTENT_SHA"] = "f" * 40
        self.assertEqual(self.authorize()["baseline_content_sha"], "d" * 40)
        self.marker["content_sha"] = "9" * 40
        self.assertEqual(self.authorize()["baseline_content_sha"], "9" * 40)

    def test_unreadable_or_malformed_live_marker_rejects_before_api(self):
        for marker in (None, [], {}, {"content_sha": "d" * 39}, {"content_sha": "D" * 40}):
            self.marker = marker
            with self.subTest(marker=marker), self.assertRaises(ValueError):
                self.authorize()
        self.assertEqual(self.calls, [])

    def test_live_content_changing_during_the_run_rejects_the_recheck(self):
        snapshot = self.authorize()
        self.marker["content_sha"] = "9" * 40
        with self.assertRaises(ValueError):
            gate.check_snapshot(snapshot, self.env, SHA, self.api, self.read_marker)

    def test_legacy_bootstrap_uses_only_the_accepted_seed_without_a_marker(self):
        self.env["BLOG_PROD_LEGACY_BOOTSTRAP"] = "true"
        self.marker = None
        result = self.authorize()
        self.assertEqual(
            result["baseline_content_sha"], "0daa4231bb2072657c807813e960919b982f9d8e"
        )
        self.assertEqual(self.marker_reads, 0)
        deploy_spec = importlib.util.spec_from_file_location(
            "blog_prod_deploy_seed", SCRIPT.with_name("blog_prod_deploy.py")
        )
        deploy = importlib.util.module_from_spec(deploy_spec)
        deploy_spec.loader.exec_module(deploy)
        self.assertEqual(gate.LEGACY_CONTENT_SHA, deploy.LEGACY_CONTENT_SHA)

    def test_marker_reader_sends_browser_safe_request_and_fails_closed(self):
        class Response:
            status = 200

            def __init__(self, body):
                self.body = body

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def read(self, limit):
                return self.body[:limit]

        seen = []

        def opener(request, timeout):
            seen.append(request)
            return Response(b'{"frontend_sha": "' + b"e" * 40 + b'", "content_sha": "' + b"d" * 40 + b'"}')

        self.assertEqual(gate.read_live_marker(opener)["content_sha"], "d" * 40)
        self.assertTrue(seen[0].full_url.startswith("https://daodao.so/blog-release.json"))
        self.assertNotIn("Python-urllib", seen[0].get_header("User-agent"))

        def failing(request, timeout):
            raise OSError("network down")

        self.assertIsNone(gate.read_live_marker(failing))
        self.assertIsNone(gate.read_live_marker(lambda r, timeout: Response(b"<html>")))

    def test_equivalent_json_whitespace_does_not_require_new_approval(self):
        snapshot = self.authorize()
        self.env["BLOG_PROD_APPROVALS"] = json.dumps(snapshot["approvals"], indent=2)
        self.assertEqual(
            gate.check_snapshot(snapshot, self.env, SHA, self.api, self.read_marker), snapshot
        )

    def test_private_snapshot_and_public_outputs_do_not_expose_approval(self):
        snapshot = self.authorize()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            workspace = root / "workspace"
            workspace.mkdir()
            runner = root / "runner"
            runner.mkdir()
            self.env.update(GITHUB_WORKSPACE=str(workspace), RUNNER_TEMP=str(runner))
            path = gate.write_snapshot(snapshot, self.env)
            self.assertTrue(path.is_relative_to(runner))
            self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)
            self.assertEqual(stat.S_IMODE(path.parent.stat().st_mode), 0o700)
            output = gate.public_outputs(snapshot, path)
            self.assertNotIn("review-539", output)
            self.assertNotIn('"reviewer"', output)
            self.assertNotIn("c" * 64, output)
            self.assertEqual(gate.read_snapshot(path, self.env), snapshot)
            tampered = json.loads(path.read_text())
            tampered["release_id"] = "different"
            path.write_text(json.dumps(tampered))
            tampered_snapshot = gate.read_snapshot(path, self.env)
            with self.assertRaises(ValueError):
                gate.check_snapshot(tampered_snapshot, self.env, SHA, self.api, self.read_marker)

    def test_snapshot_rejects_workspace_location_symlink_and_public_mode(self):
        snapshot = self.authorize()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            workspace = root / "workspace"
            workspace.mkdir()
            self.env.update(GITHUB_WORKSPACE=str(workspace), RUNNER_TEMP=str(workspace))
            with self.assertRaises(ValueError):
                gate.write_snapshot(snapshot, self.env)
            runner = root / "runner"
            runner.mkdir()
            self.env["RUNNER_TEMP"] = str(runner)
            path = gate.write_snapshot(snapshot, self.env)
            link = runner / "link.json"
            link.symlink_to(path)
            with self.assertRaises(ValueError):
                gate.read_snapshot(link, self.env)
            for mode in (0o400, 0o640):
                os.chmod(path, mode)
                with self.subTest(mode=oct(mode)), self.assertRaises(ValueError):
                    gate.read_snapshot(path, self.env)

    def test_pending_legacy_deployment_on_second_page_blocks_release(self):
        pages = []

        def api(endpoint):
            if "linode-cd.yml/runs?" not in endpoint:
                return self.api(endpoint)
            pages.append(endpoint)
            if endpoint.endswith("page=1"):
                return {"workflow_runs": [{"status": "completed"}] * 100}
            return {"workflow_runs": [{"status": "queued"}]}

        with self.assertRaises(ValueError):
            gate.authorize(self.env, "45", SHA, api, self.read_marker)
        self.assertEqual(len(pages), 2)

    def test_legacy_failed_completed_run_does_not_block_new_release(self):
        self.assertIsNone(
            gate.require_idle_legacy_cd(
                lambda endpoint: {
                    "workflow_runs": [{"status": "completed", "conclusion": "failure"}]
                }
            )
        )

    def test_legacy_unknown_status_malformed_or_api_failure_reject(self):
        for result in (
            {},
            {"workflow_runs": {}},
            {"workflow_runs": [{}]},
            {"workflow_runs": [{"status": "waiting"}]},
        ):
            with self.subTest(result=result), self.assertRaises(ValueError):
                gate.require_idle_legacy_cd(lambda endpoint, value=result: value)

        def unavailable(endpoint):
            raise subprocess.CalledProcessError(1, ["gh", "api"])

        with self.assertRaises(subprocess.CalledProcessError):
            gate.require_idle_legacy_cd(unavailable)

    def prepare_content_fixture(
        self, root, article_id="guide", date="2026-11-12", slug="guide"
    ):
        root.mkdir()
        (root / "authors.json").write_text(
            json.dumps(
                [
                    {
                        "id": "team",
                        "name": {"zh-TW": "團隊", "en": "Team"},
                        "bio": {"zh-TW": "編輯", "en": "Editors"},
                    }
                ]
            )
        )
        (root / "topics.json").write_text(
            json.dumps(
                [{"id": "teaching", "name": {"zh-TW": "教學", "en": "Teaching"}}]
            )
        )
        self.add_pair(root, article_id, date, slug)

    def add_pair(self, root, article_id, date, slug):
        for folder, lang in (("zh-tw", "zh-TW"), ("en", "en")):
            article = root / "articles" / folder / (article_id + ".md")
            article.parent.mkdir(parents=True, exist_ok=True)
            article.write_text(
                f"---\nid: {article_id}\nlang: {lang}\nslug: {slug}\n"
                f"title: Guide\ndescription: Example\nauthor_id: team\npublished_at: {date}\n"
                "topic: teaching\ntags: []\ncta:\n  kind: beta_application\n"
                "  target_id: beta-interest\nsources: []\n---\n## Heading\n\nApproved article.\n"
            )

    def commit_fixture(self, source):
        for command in [
            ["git", "init", "-q"],
            ["git", "add", "."],
            [
                "git",
                "-c",
                "user.name=Fixture",
                "-c",
                "user.email=fixture@example.invalid",
                "-c",
                "core.hooksPath=/dev/null",
                "commit",
                "-qm",
                "content",
            ],
        ]:
            subprocess.run(command, cwd=source, check=True, capture_output=True)
        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=source, text=True
        ).strip()

    def stage_fixture(self, root, change="none"):
        self.env = environment()
        workspace, runner = root / "workspace", root / "runner"
        workspace.mkdir()
        runner.mkdir()
        source = workspace / ".blog-dev-preview-source"
        previous = workspace / ".blog-prod-published-source"
        self.prepare_content_fixture(previous)
        self.prepare_content_fixture(
            source,
            article_id="replacement" if change == "id" else "guide",
            date="2026-11-13" if change == "date" else "2026-11-12",
            slug="renamed" if change == "slug" else "guide",
        )
        if change in ("new-pair", "extra-pair"):
            self.add_pair(source, "second", "2026-11-13", "second")
        if change == "extra-pair":
            self.add_pair(source, "third", "2026-11-14", "third")
        snapshot = self.authorize()
        snapshot["content_sha"] = self.commit_fixture(source)
        snapshot["baseline_content_sha"] = self.commit_fixture(previous)
        draft = gate.shared_validation(source, runner)
        snapshot["approvals"] = [
            {
                "id": key,
                "digest": value,
                "reviewer": "pm",
                "evidence": "real-digest-fixture",
            }
            for key, value in draft["digests"].items()
        ]
        output = root / "github-env"
        output.touch()
        self.env.update(
            GITHUB_WORKSPACE=str(workspace),
            RUNNER_TEMP=str(runner),
            GITHUB_ENV=str(output),
        )
        # The stage function uses its already-authorized snapshot, not re-read approvals.
        self.env["BLOG_PROD_APPROVALS"] = "do not use this"
        return snapshot, output, workspace

    def test_stage_preserves_frozen_approvals_and_wires_trusted_baseline(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            snapshot, output, workspace = self.stage_fixture(root, "new-pair")
            gate.stage_snapshot(snapshot, self.env)
            values = dict(
                line.split("=", 1) for line in output.read_text().splitlines()
            )
            self.assertEqual(values["BLOG_CONTENT_MODE"], "publish")
            approvals = Path(values["BLOG_APPROVALS_FILE"])
            self.assertFalse(approvals.is_relative_to(workspace))
            self.assertEqual(json.loads(approvals.read_text()), snapshot["approvals"])
            baseline = Path(values["BLOG_PUBLISHED_BASELINE_FILE"])
            self.assertFalse(baseline.is_relative_to(workspace))
            self.assertEqual(
                json.loads(baseline.read_text()),
                {
                    "guide": {
                        "published_at": "2026-11-12",
                        "slugs": {"zh-TW": "guide", "en": "guide"},
                    }
                },
            )
            self.assertEqual(stat.S_IMODE(baseline.stat().st_mode), 0o600)
            self.assertTrue(
                (Path(values["BLOG_CONTENT_DIR"]) / "articles/en/second.md").is_file()
            )

    def test_shared_validator_rejects_changed_published_date_or_slug_despite_new_approval(
        self,
    ):
        for change in ("date", "slug", "id"):
            with (
                self.subTest(change=change),
                tempfile.TemporaryDirectory() as temporary,
            ):
                snapshot, output, _ = self.stage_fixture(
                    Path(temporary).resolve(), change
                )
                with self.assertRaises(ValueError):
                    gate.stage_snapshot(snapshot, self.env)
                self.assertNotIn("published-baseline.json", output.read_text())

    def test_queue_rejects_an_additional_article_even_if_its_digest_is_approved(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            snapshot, output, _ = self.stage_fixture(root, "extra-pair")
            snapshot["queue_article_id"] = "second"
            with self.assertRaisesRegex(ValueError, "only the selected bilingual article"):
                gate.stage_snapshot(snapshot, self.env)
            self.assertEqual(output.read_text(), "")

    def test_baseline_checkout_sha_mismatch_rejects_before_staging(self):
        with tempfile.TemporaryDirectory() as temporary:
            snapshot, output, _ = self.stage_fixture(Path(temporary).resolve())
            snapshot["baseline_content_sha"] = "f" * 40
            with self.assertRaises(ValueError):
                gate.stage_snapshot(snapshot, self.env)
            self.assertEqual(output.read_text(), "")

    def test_corrupted_helper_env_output_cannot_authorize_external_baseline_write(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            snapshot, output, _ = self.stage_fixture(root)
            outside = root / "outside-runner"
            outside.mkdir(mode=0o700)
            helper = gate.preview_helper()
            original = helper.prepare

            def corrupt_environment(staged, pin):
                original(staged, pin)
                with output.open("a") as stream:
                    stream.write(f"BLOG_EVIDENCE_ROOT={outside}\n")

            helper.prepare = corrupt_environment
            with patch.object(gate, "preview_helper", return_value=helper):
                try:
                    gate.stage_snapshot(snapshot, self.env)
                except ValueError:
                    pass  # Rejection is safe only if the external path stayed untouched.
            self.assertFalse((outside / "published-baseline.json").exists())

    def test_validator_rejects_unknown_mode_and_external_private_files_before_child(
        self,
    ):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            cli = root / "packages/blog-content/node_modules/tsx/dist/cli.mjs"
            cli.parent.mkdir(parents=True)
            marker = root / "child-ran"
            cli.write_text(
                "import fs from 'node:fs';\n"
                f"fs.writeFileSync({json.dumps(str(marker))}, 'unexpected');\n"
                "process.stdout.write(JSON.stringify({ok:true}));\n"
            )
            content = root / "content"
            content.mkdir()
            evidence = root / "evidence"
            evidence.mkdir(mode=0o700)
            outside = root / "outside.json"
            outside.write_text("[]")
            outside.chmod(0o600)
            linked = evidence / "approvals.json"
            linked.symlink_to(outside)
            inputs = [
                {"mode": "--version"},
                {"mode": "publish", "approvals": outside},
                {"mode": "publish", "approvals": linked},
                {"baseline": outside},
            ]
            for options in inputs:
                with self.subTest(options=options), patch.object(gate, "ROOT", root):
                    with self.assertRaises(ValueError):
                        gate.shared_validation(content, evidence, **options)
                    self.assertFalse(marker.exists())

    def test_validator_runtime_failure_and_malformed_report_fail_closed_without_stderr(
        self,
    ):
        # Exercise a real Node child for runtime failure paths; the native shared
        # CLI metadata/approval tests above continue to run the real package.
        programs = [
            (
                "process.stderr.write('private approval evidence'); process.exit(7)",
                "runtime failed",
            ),
            ("", "runtime failed"),
            ("process.stdout.write('not-json')", "invalid report"),
            ("process.stdout.write('[]')", "invalid report"),
            (
                "process.stdout.write(JSON.stringify({ok:false}))",
                "rejected the release",
            ),
            (
                "process.stdout.write(JSON.stringify({ok:true})); process.exit(8)",
                "runtime failed",
            ),
        ]
        for program, expected in programs:
            with (
                self.subTest(expected=expected, program=program),
                tempfile.TemporaryDirectory() as temporary,
            ):
                root = Path(temporary).resolve()
                cli = root / "packages/blog-content/node_modules/tsx/dist/cli.mjs"
                cli.parent.mkdir(parents=True)
                cli.write_text(program)
                with (
                    patch.object(gate, "ROOT", root),
                    self.assertRaisesRegex((TypeError, ValueError), expected) as error,
                ):
                    gate.shared_validation(root, root)
                self.assertNotIn("private approval evidence", str(error.exception))

    def test_frozen_snapshot_hash_rejects_modified_private_file(self):
        snapshot = self.authorize()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            (root / "workspace").mkdir()
            (root / "runner").mkdir()
            self.env.update(
                GITHUB_WORKSPACE=str(root / "workspace"),
                RUNNER_TEMP=str(root / "runner"),
            )
            path = gate.write_snapshot(snapshot, self.env)
            expected = gate.digest(path.read_bytes())
            self.assertEqual(gate.read_snapshot(path, self.env, expected), snapshot)
            path.write_text(path.read_text().replace("review-539", "different"))
            with self.assertRaises(ValueError):
                gate.read_snapshot(path, self.env, expected)


if __name__ == "__main__":
    unittest.main()
