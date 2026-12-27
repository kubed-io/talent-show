"""The name `agent-name` gives a workspace on Hotline, run as Claude Code runs it."""

import json
import os
import re
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).with_name("agent-name")
# Hotline's own rule for a name and for a namespace.
PART = r"[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?"


def git(*args, cwd):
    subprocess.run(
        ["git", "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "protocol.file.allow=always", *args],
        cwd=cwd,
        check=True,
        capture_output=True,
    )


def headers(folder, cwd="/", **env):
    base = {k: v for k, v in os.environ.items() if k != "HOTLINE_AGENT" and not k.startswith("GIT_")}
    done = subprocess.run(["sh", str(SCRIPT), str(folder)], cwd=cwd, env=base | env, check=True, capture_output=True, text=True)
    return json.loads(done.stdout)


def name(folder, **env):
    given = headers(folder, **env)["Hotline-Agent"]
    assert re.fullmatch(f"({PART}/)?{PART}", given)
    return given


@pytest.fixture
def repo(tmp_path):
    folder = tmp_path / "docs-site"
    (folder / "guides" / "deep").mkdir(parents=True)
    git("init", "-q", cwd=folder)
    git("commit", "-q", "--allow-empty", "-m", "x", cwd=folder)
    return folder


def test_a_repository_gives_its_name_from_any_folder_in_it(repo):
    assert name(repo) == name(repo / "guides" / "deep") == "docs-site"


def test_a_linked_worktree_has_its_repositorys_name(repo, tmp_path):
    git("worktree", "add", "-q", "-b", "fix", str(tmp_path / "fix-42"), cwd=repo)
    assert name(tmp_path / "fix-42") == "docs-site"


def test_a_submodule_has_its_own_name(repo, tmp_path):
    outer = tmp_path / "outer"
    outer.mkdir()
    git("init", "-q", cwd=outer)
    git("submodule", "add", "-q", str(repo), "wiki", cwd=outer)
    assert name(outer / "wiki") == "wiki"
    assert name(outer) == "outer"


def test_a_folder_outside_git_gives_its_own_name(tmp_path):
    (tmp_path / "notes").mkdir()
    assert name(tmp_path / "notes") == "notes"


@pytest.mark.parametrize(
    "folder, given",
    [
        ("My Project_2.0", "my-project-2-0"),
        ("--edge--", "edge"),
        ('a"b\\c $(id)', "a-b-c-id"),
        ("x" * 63 + "-tail", "x" * 63),
    ],
)
def test_a_folders_name_is_written_as_hotline_takes_one(tmp_path, folder, given):
    (tmp_path / folder).mkdir()
    assert name(tmp_path / folder) == given


def test_a_name_with_no_letter_to_use_sends_no_header(tmp_path):
    (tmp_path / "___").mkdir()
    assert headers(tmp_path / "___") == {}


@pytest.mark.parametrize("given, sent", [("docs", "docs"), ("team/Docs Bot", "team/docs-bot"), ("team/", None), ("/docs", None)])
def test_the_variable_wins_over_the_project(repo, given, sent):
    assert headers(repo, HOTLINE_AGENT=given) == ({"Hotline-Agent": sent} if sent else {})


def test_an_empty_variable_leaves_the_project(repo):
    assert name(repo, HOTLINE_AGENT="") == "docs-site"
