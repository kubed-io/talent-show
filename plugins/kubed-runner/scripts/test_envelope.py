"""The task schemas in tasks/: the output envelope is the same in each, and each takes the outputs it should."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

PLUGIN = Path(__file__).resolve().parent.parent
ENVELOPE = json.loads((PLUGIN / "envelope.json").read_text())
# The old agent workflows read these too.
SHARED = ["build", "initial-review", "plan", "review"]
NEW_FLOW = ["approve-sub-issue", "build-task", "bump-review", "fix", "review-pr", "write-sub-issue"]
CARRIERS = SHARED + NEW_FLOW
# The tasks whose ready answer waits for Dr K's approval, and what each has him approve
APPROVED = {"initial-review": "the issue's spec or bug report", "plan": "the pull request's plan"}
# The tasks whose boxes offer ideas, each an issue of its own, and no sub-issues
IDEAS = ["bump-review"]
# The tasks the agent of an epic does, whose output may speak to its sub-issues
EPIC = ["initial-review", "write-sub-issue"]
OLD_FLOW = ["assess-bug", "renovate", "spec-turn"]

# What each task's agent sends beside `boxes` and `open_questions`, which the workflows act on.
# The envelope requires `status`, so it is here with the task's own keys.
COMMENT = {"path": "reader.py", "line": 12, "body": "This reads the file twice."}
OWN = {
    "approve-sub-issue": {"decision": "message", "message": "The reader skips the cache.", "status": "working"},
    "build-task": {"commit_message": "Add the reader", "status": "working"},
    "bump-review": {
        "verdict": "looks good",
        "bumps": [{"package": "vitest", "from": "4.2.0", "to": "5.0.0", "jump": "major", "summary": "It shards by itself."}],
        "breaking": [{"package": "vitest", "change": "Node 20 is dropped.", "link": "https://example.com/v5", "here": "Not used: CI runs Node 26."}],
        "commit_message": "",
        "no_changelog": "Tests only.",
        "status": "ready",
    },
    "fix": {
        "commit_message": "",
        "rerun": True,
        "threads": [{"id": "T_1", "reply": "Fixed.", "resolve": True}],
        "status": "ready",
    },
    "review-pr": {
        "verdict": "changes requested",
        "review": {"comments": [COMMENT, {**COMMENT, "start_line": 10, "suggestion": "text = read()"}]},
        "summary": "The reader works.",
        "status": "working",
    },
    "write-sub-issue": {"type": "Feature", "title": "The reader", "body": "Read the file once.", "status": "ready"},
    "build": {
        "task": {"number": 2, "title": "The reader", "status": "blocked"},
        "commit_message": "Add the reader",
        "done": False,
        "rerun": False,
        "no_changelog": "",
        "status": "working",
    },
    "initial-review": {
        "open_questions": [{"text": "Keep the old name?", "key": "old-name", "from": 12}, {"text": "Which release?", "key": "release"}],
        "sub_issues": [{"type": "Feature", "title": "The reader", "why": "It merges on its own."}],
        "status": "working",
    },
    "plan": {"commit_message": "Plan the reader", "plan_path": "docs/plan.md", "spec_path": "docs/spec.md", "estimate": 2, "status": "ready"},
    "review": {"verdict": "changes requested", "review": {"comments": [COMMENT]}, "summary": "The reader works.", "status": "working"},
}
SUB_ISSUE = {"kind": "sub-issue", "title": "The reader", "key": "reader", "why": "It merges on its own.", "type": "Feature"}
IDEA = {"kind": "idea", "title": "Shard with vitest", "key": "sharding", "why": "scripts/shard.js does it by hand.", "type": "Task", "body": "Vitest 5 shards."}
CHOICE = {"kind": "choice", "question": "Which store?", "question_key": "store", "answer": "Redis", "key": "redis", "pick_one": True}
FULL = {
    "status": "ready",
    "boxes": [{"kind": "acceptance"}, CHOICE, {**CHOICE, "answer": "A file", "key": "file"}, SUB_ISSUE, IDEA],
    "open_questions": [{"text": "Which release?", "key": "release"}],
}


def schema(task):
    return json.loads((PLUGIN / "tasks" / f"{task}.json").read_text())


def accepts(task, output):
    return Draft202012Validator(schema(task)).is_valid(output)


def without(key, box):
    return {k: v for k, v in box.items() if k != key}


def run(plugin, *args):
    script = plugin / "scripts" / "envelope.py"
    return subprocess.run([sys.executable, str(script), *args], capture_output=True, text=True, check=False)


@pytest.fixture
def copy(tmp_path):
    for part in ("scripts", "tasks"):
        shutil.copytree(PLUGIN / part, tmp_path / part)
    shutil.copy(PLUGIN / "envelope.json", tmp_path)
    return tmp_path


def test_no_task_file_has_drifted():
    result = run(PLUGIN, "--check")
    assert result.returncode == 0, result.stdout


def test_every_task_carries_the_envelope_but_the_old_flows():
    assert sorted(p.stem for p in (PLUGIN / "tasks").glob("*.json")) == sorted(CARRIERS + OLD_FLOW)
    for task in CARRIERS:
        properties = schema(task)["properties"]
        shared = [key for key in ENVELOPE["properties"] if key != "boxes"]
        assert {key: properties.get(key) for key in shared} == {key: ENVELOPE["properties"][key] for key in shared}, task
    for task in OLD_FLOW:
        assert "boxes" not in schema(task)["properties"], task


def kinds(task):
    return {item["properties"]["kind"]["const"]: item for item in schema(task)["properties"]["boxes"]["items"]["anyOf"]}


@pytest.mark.parametrize("task", CARRIERS)
def test_only_a_task_that_waits_for_approval_can_offer_acceptance(task):
    offered = kinds(task)
    assert set(offered) == {"choice", "idea" if task in IDEAS else "sub-issue"} | ({"acceptance"} if task in APPROVED else set())
    assert accepts(task, {**OWN[task], "boxes": [{"kind": "acceptance"}]}) == (task in APPROVED)
    if task in APPROVED:
        description = offered["acceptance"]["description"]
        assert [what for what in APPROVED.values() if what in description] == [APPROVED[task]]


def test_drift_is_named_and_a_run_mends_it(copy):
    task = copy / "tasks" / "review.json"
    before = task.read_text()
    drifted = json.loads(before)
    drifted["properties"]["status"]["enum"].append("done")
    task.write_text(json.dumps(drifted, indent=2) + "\n")

    check = run(copy, "--check")
    assert (check.returncode, "review.json" in check.stdout, "plan.json" in check.stdout) == (1, True, False)
    assert run(copy).returncode == 0
    assert task.read_text() == before
    assert run(copy, "--check").returncode == 0


def test_the_envelope_requires_status_and_nothing_else():
    assert ENVELOPE["required"] == ["status"]


@pytest.mark.parametrize("task", CARRIERS)
def test_a_task_requires_status_and_takes_an_output_with_no_boxes_or_questions(task):
    assert accepts(task, OWN[task])
    # the flow picks the issue's position by status alone: without one, a box it drew moves nothing
    assert not accepts(task, without("status", OWN[task]))


def test_a_task_that_lost_status_from_required_has_drifted(copy):
    task = copy / "tasks" / "plan.json"
    before = task.read_text()
    drifted = json.loads(before)
    drifted["required"].remove("status")
    task.write_text(json.dumps(drifted, indent=2) + "\n")

    check = run(copy, "--check")
    assert (check.returncode, "plan.json" in check.stdout) == (1, True)
    assert run(copy).returncode == 0
    assert task.read_text() == before


@pytest.mark.parametrize("bad", [
    # the issue is filed from the box alone, with no other turn to write it
    {"boxes": [without("body", IDEA)]},
    {"boxes": [without("key", IDEA)]},
    {"boxes": [{**IDEA, "type": "Bug"}]},
    {"boxes": [SUB_ISSUE]},
    {"verdict": "approve"},
    {"bumps": [without("summary", OWN["bump-review"]["bumps"][0])]},
    {"breaking": [without("link", OWN["bump-review"]["breaking"][0])]},
], ids=json.dumps)
def test_a_bump_review_offers_ideas_written_up_and_sources_what_broke(bad):
    assert accepts("bump-review", {**OWN["bump-review"], "boxes": [IDEA]})
    assert not accepts("bump-review", {**OWN["bump-review"], **bad})


def frontmatter(agent):
    text = (PLUGIN / "agents" / f"{agent}.md").read_text().split("---")[1]
    return dict(line.split(": ", 1) for line in text.splitlines() if ": " in line), [line[2:] for line in text.splitlines() if line.startswith("- ")]


def test_the_renovate_agent_leads_its_two_subagents_and_neither_can_edit_a_file():
    _, tools = frontmatter("renovate")
    (allowed,) = [tool for tool in tools if tool.startswith("Agent(")]
    own = [name.removeprefix("kubed-runner:") for name in allowed[6:-1].split(", ") if name.startswith("kubed-runner:")]
    assert own == ["release-reader", "usage-finder"]
    for name in own:
        head, theirs = frontmatter(name)
        assert (head["name"], head["model"]) == (name, {"release-reader": "sonnet", "usage-finder": "sonnet"}[name])
        # a subagent starts no other, and leaves the repository as it is
        assert not [tool for tool in theirs if tool.split("(")[0] in {"Edit", "Write", "NotebookEdit", "Agent"}]
    # it reads what strangers wrote, so it has no shell
    assert "Bash" not in frontmatter("release-reader")[1]


@pytest.mark.parametrize("lead", ["spec", "plan"])
def test_the_spec_and_plan_agents_lead_a_reader_that_cannot_edit_and_an_editor_that_can(lead):
    _, tools = frontmatter(lead)
    assert [tool for tool in tools if tool.startswith("Agent")] == ["Agent(Explore, kubed-runner:workspace-reader, kubed-runner:docs-editor)"]
    editing = {}
    for name in ("workspace-reader", "docs-editor"):
        head, theirs = frontmatter(name)
        assert (head["name"], head["model"]) == (name, "sonnet")
        assert "Bash" in theirs
        editing[name] = [tool for tool in theirs if tool.split("(")[0] in {"Edit", "Write", "NotebookEdit", "Agent"}]
    # the editor changes files a lead wrote, and makes none
    assert editing == {"workspace-reader": [], "docs-editor": ["Edit"]}


@pytest.mark.parametrize("lead", ["spec", "plan"])
def test_a_lead_that_writes_documents_is_denied_neither_edit_tool(lead):
    # a deny rule wins over the agent's tools, and holds for its subagents too
    permissions = json.loads((PLUGIN / "settings" / f"{lead}.json").read_text())["permissions"]
    assert {"Edit", "Write"} <= set(permissions["allow"])
    assert not {"Edit", "Write", "Bash", "Agent"} & set(permissions["deny"])


def test_a_review_that_is_stuck_gives_no_verdict():
    assert accepts("bump-review", {**without("verdict", OWN["bump-review"]), "status": "stuck"})
    assert accepts("review-pr", {"status": "stuck", "open_questions": [{"text": "Is the cache in scope?", "key": "cache"}]})


@pytest.mark.parametrize("task", [*NEW_FLOW, "initial-review", "plan"])
def test_a_new_flow_task_has_a_prompt_of_its_name_in_ultrapowers(task):
    prompt = PLUGIN.parent / "ultrapowers" / "commands" / f"{task}.md"
    assert prompt.is_file()
    # served over MCP, $ARGUMENTS holds the first word alone: the prompt points at the words
    # after its name instead
    assert "$ARGUMENTS" not in prompt.read_text()


@pytest.mark.parametrize("task", CARRIERS)
def test_the_envelope_is_accepted_beside_the_tasks_own_keys(task):
    boxes = [box for box in FULL["boxes"] if box["kind"] in kinds(task)]
    assert accepts(task, {**OWN[task], **FULL, "boxes": boxes})
    assert accepts(task, {**OWN[task], "status": "stuck", "boxes": [], "open_questions": []})


@pytest.mark.parametrize("kind", ["Feature", "Task", "Bug"])
def test_a_sub_issue_is_of_any_type_that_may_stand_under_another(kind):
    assert accepts("initial-review", {**OWN["initial-review"], "sub_issues": [{**OWN["initial-review"]["sub_issues"][0], "type": kind}], "boxes": [{**SUB_ISSUE, "type": kind}]})
    assert accepts("write-sub-issue", {**OWN["write-sub-issue"], "type": kind})


def test_a_sub_issue_may_name_another_repository_and_never_has_to():
    far = {"repo": "example/other"}
    first = OWN["initial-review"]["sub_issues"][0]
    assert accepts("initial-review", {**OWN["initial-review"], "sub_issues": [{**first, **far}, first], "boxes": [{**SUB_ISSUE, **far}, SUB_ISSUE]})
    assert accepts("write-sub-issue", {**OWN["write-sub-issue"], **far})
    assert not accepts("write-sub-issue", {**OWN["write-sub-issue"], "repo": None})
    # an idea is filed in the repository of its bump, and a choice in none
    assert not accepts("bump-review", {**OWN["bump-review"], "boxes": [{**IDEA, **far}]})
    assert not accepts("initial-review", {**OWN["initial-review"], "boxes": [{**CHOICE, **far}]})


def test_a_sub_issue_in_another_repository_is_named_in_full():
    message = {"to": "example/other#12", "text": "Name it once."}
    question = {"text": "Which release?", "key": "release", "from": "example/other#12"}
    for task in EPIC:
        assert accepts(task, {**OWN[task], "messages": [message, {**message, "to": 12}], "open_questions": [question, {**question, "from": 12}]})


@pytest.mark.parametrize("task", CARRIERS)
@pytest.mark.parametrize("bad", [
    {"status": "done"},
    {"boxes": [{"kind": "approval"}]},
    {"boxes": [{}]},
    {"boxes": [{"kind": "acceptance", "question": "Which store?"}]},
    {"boxes": [without("pick_one", CHOICE)]},
    {"boxes": [without("question", CHOICE)]},
    {"boxes": [without("why", SUB_ISSUE)]},
    # the flow knows a question and an option by their keys, whatever comment shows them
    {"boxes": [without("question_key", CHOICE)]},
    {"boxes": [without("key", CHOICE)]},
    {"boxes": [without("key", SUB_ISSUE)]},
    {"open_questions": [{"text": "Which release?"}]},
    {"boxes": [{**SUB_ISSUE, "type": "Epic"}]},
    {"open_questions": ["Which release?"]},
    {"verdicts": "looks good"},
], ids=json.dumps)
def test_a_bad_envelope_is_refused(task, bad):
    assert not accepts(task, {**OWN[task], **bad})


@pytest.mark.parametrize(("task", "bad"), [
    ("build", {"task": {"number": 2, "title": "The reader", "status": "ready"}}),
    ("initial-review", {"sub_issues": [{"type": "Feature", "title": "The reader"}]}),
    ("plan", {"plan_path": None}),
    ("review", {"verdict": "ready"}),
    ("approve-sub-issue", {"decision": "merge"}),
    ("build-task", {"done": True}),
    ("fix", {"threads": [{"id": "T_1", "reply": "Fixed."}]}),
    ("review-pr", {"verdict": "needs a human"}),
    ("review-pr", {"review": {"comments": [{"path": "reader.py", "body": "Twice."}]}}),
    ("write-sub-issue", {"type": "Epic"}),
])
def test_a_tasks_own_keys_keep_their_rules(task, bad):
    assert not accepts(task, {**OWN[task], **bad})


def test_only_a_plan_has_an_estimate_and_it_is_a_whole_number():
    assert accepts("plan", {**OWN["plan"], "estimate": 4})
    # the flow bounds a pull request's fix and review turns by it, so a plan never leaves it out
    assert not accepts("plan", without("estimate", OWN["plan"]))
    assert not accepts("plan", {**OWN["plan"], "estimate": "four"})
    assert [t for t in CARRIERS if accepts(t, {**OWN[t], "estimate": 4})] == ["plan"]


# https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules
KEYWORDS = {"type", "description", "properties", "required", "additionalProperties", "items", "enum", "const", "anyOf"}


def nodes(node):
    yield node
    children = [*node.get("properties", {}).values(), *node.get("anyOf", []), *filter(None, [node.get("items")])]
    for child in children:
        yield from nodes(child)


@pytest.mark.parametrize("task", CARRIERS)
def test_a_schema_uses_only_what_structured_outputs_take(task):
    for node in nodes(schema(task)):
        assert set(node) <= KEYWORDS, node
        if "anyOf" in node:
            assert set(node) <= {"anyOf", "description"}, node
        if node.get("type") == "object":
            assert node["additionalProperties"] is False, node


def test_a_sub_issue_asks_through_its_open_questions_alone():
    # nothing reads a report, so a question put there would never reach the epic's agent
    assert not accepts("initial-review", {**OWN["initial-review"], "report": "Which separator?"})


MESSAGES = [
    {"to": 12, "text": "Name it once."},
    {"to": 13, "answers": [{"question": "spec", "option": "approve"}]},
]


def test_only_the_epics_agent_sends_messages_and_every_task_of_it_the_same_way():
    assert [t for t in CARRIERS if accepts(t, {**OWN[t], "messages": MESSAGES})] == EPIC
    assert len({json.dumps(schema(t)["properties"]["messages"]) for t in EPIC}) == 1


def test_an_epics_agent_may_give_a_commit_message_and_never_has_to():
    for task in EPIC:
        # on a lone issue there is no branch, and a turn that gave one would fail
        assert accepts(task, OWN[task])
        assert "commit_message" not in schema(task)["required"]
        assert accepts(task, {**OWN[task], "commit_message": "Plan #142: one inbox per name"})
        assert not accepts(task, {**OWN[task], "commit_message": None})
    assert len({json.dumps(schema(t)["properties"]["commit_message"]) for t in EPIC}) == 1


@pytest.mark.parametrize("bad", [
    {"text": "Name it once."},
    {"to": None, "text": "Name it once."},
    {"to": 1.5, "text": "Name it once."},
    {"to": ["example/other#12"], "text": "Name it once."},
    {"to": 12, "answers": [{"question": "spec"}]},
    {"to": 12, "decision": "approve"},
], ids=json.dumps)
def test_a_message_names_its_target_and_answers_by_keys(bad):
    assert not accepts("initial-review", {**OWN["initial-review"], "messages": [bad]})
