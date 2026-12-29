"""check.py, through its command line, against the book-loans fixture and small variations of it."""
import base64
import shutil
import subprocess
import sys
import urllib.parse
import zlib
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
CHECK = HERE / "check.py"
FIXTURE = HERE / "fixture"


def run(*args):
    return subprocess.run([sys.executable, str(CHECK), *map(str, args)], capture_output=True, text=True, check=False)


@pytest.fixture
def spec(tmp_path):
    folder = tmp_path / "loans"
    shutil.copytree(FIXTURE, folder)
    return folder


def append(path, text):
    path.write_text(path.read_text() + text)


def replace(path, old, new):
    text = path.read_text()
    assert old in text
    path.write_text(text.replace(old, new))


def problems(result):
    return [line for line in result.stdout.splitlines() if not line.startswith("warning:") and line != "ok"]


def warnings(result):
    return [line for line in result.stdout.splitlines() if line.startswith("warning:")]


def assert_ok(result):
    assert (result.returncode, result.stdout) == (0, "ok\n"), result.stdout + result.stderr


def assert_fails(result, *words):
    assert result.returncode == 1, result.stdout + result.stderr
    found = problems(result)
    assert any(all(w in line for w in words) for line in found), found


def compressed(model_xml):
    d = zlib.compressobj(9, zlib.DEFLATED, -15)
    return base64.b64encode(d.compress(urllib.parse.quote(model_xml).encode()) + d.flush()).decode()


# the clean fixture


def test_clean_fixture_prints_ok():
    assert_ok(run(FIXTURE, "--diagram", FIXTURE / "diagram.drawio"))


def test_without_a_diagram_prints_ok():
    assert_ok(run(FIXTURE))


def test_a_folder_with_no_vocabulary_prints_ok(tmp_path):
    (tmp_path / "rules.md").write_text(
        "# Rules\n\n## Loans\n\n**RULE-1.** A Member must hold one Library-Card.\\\nBehavioural.\n"
    )
    assert_ok(run(tmp_path))


def test_a_problem_names_its_file_and_line(spec):
    append(spec / "process.md", "\nSee PROC-9.\n")
    result = run(spec)
    assert_fails(result, "PROC-9")
    line = len((spec / "process.md").read_text().splitlines())
    assert f"{spec / 'process.md'}:{line}:" in problems(result)[0]


# 1. an ID is defined once


def test_an_id_defined_twice_fails(spec):
    append(spec / "process.md", "\n**PROC-1.** The desk lends a book again.\n")
    assert_fails(run(spec), "process.md:", "PROC-1", "twice")


def test_an_id_defined_in_two_files_fails(spec):
    append(spec / "process.md", "\n**RULE-2.** A second limit.\n")
    assert_fails(run(spec), "RULE-2", "twice", "rules.md")


def test_a_state_table_id_column_defines_its_ids(spec):
    (spec / "states.md").write_text(
        "# Loan states\n\n## States\n\n| ID | State | Kind | Drawn |\n|---|---|---|---|\n"
        "| STATE-1 | `open` | simple | — |\n| STATE-2 | `closed` | final | — |\n"
    )
    append(spec / "process.md", "- Moves: STATE-2\n")
    assert_ok(run(spec))


def test_an_id_cell_marked_proposed_still_defines_its_id(spec):
    (spec / "states.md").write_text(
        "# Loan states\n\n## Transitions\n\n| ID | Source | Target |\n|---|---|---|\n"
        "| **STATE-1** | `open` | `closed` |\n| **STATE-2** *(proposed)* | `closed` | `open` |\n"
        "\n## States\n\n| ID | State |\n|---|---|\n| STATE-3 *(proposed)* | `lost` |\n"
    )
    append(spec / "process.md", "- Moves: STATE-2, STATE-3\n")
    assert_ok(run(spec))


# 2. every cited ID and relative link resolves


def test_a_cited_id_defined_nowhere_fails(spec):
    replace(spec / "process.md", "Governed by: [RULE-1]", "Governed by: RULE-7, [RULE-1]")
    assert_fails(run(spec), "process.md:", "RULE-7")


def test_a_cited_id_in_a_table_defined_nowhere_fails(spec):
    append(spec / "requirements.md", "| PROC-8 | Renewal | `Desk.renew()` | `test_renew` | built |\n")
    assert_fails(run(spec), "requirements.md:", "PROC-8")


def test_an_id_with_a_prefix_the_spec_never_uses_is_not_a_citation(spec):
    append(spec / "README.md", "\nThe desk speaks HTTP-2 and stores dates as ISO-8601.\n")
    assert_ok(run(spec))


def test_a_link_to_a_missing_file_fails(spec):
    append(spec / "rules.md", "\nSee [fines](fines.md).\n")
    assert_fails(run(spec), "rules.md:", "fines.md")


def test_a_link_to_a_missing_anchor_fails(spec):
    append(spec / "rules.md", "\nSee [returns](process.md#returns).\n")
    assert_fails(run(spec), "rules.md:", "process.md#returns")


def test_a_link_to_an_id_paragraph_fails_and_to_its_heading_passes(spec):
    append(spec / "README.md", "\n[Late fees](process.md#late-returns) are PROC-3.\n")
    assert_ok(run(spec))
    append(spec / "README.md", "\n[The fee](process.md#proc-3) is proposed.\n")
    assert_fails(run(spec), "process.md#proc-3", "section heading")


def test_anchors_follow_githubs_slug_rules(spec):
    append(
        spec / "rules.md",
        "\n## Notes\n\nOne.\n\n## Notes\n\nTwo.\n\n## Fees & fines: the `late_fee` (v2)\n\n"
        "See [the second notes](#notes-1), [fees](#fees--fines-the-late_fee-v2) and "
        "[borrowing](#borrowing).\n",
    )
    assert_ok(run(spec))
    append(spec / "rules.md", "\nAnd [a third](#notes-2).\n")
    assert_fails(run(spec), "#notes-2")


def test_a_reference_style_link_is_checked(spec):
    append(spec / "rules.md", "\nSee [the fines][fines].\n\n[fines]: fines.md\n")
    assert_fails(run(spec), "fines.md")


def test_ids_and_links_in_code_are_ignored(spec):
    append(
        spec / "process.md",
        "\nAn example:\n\n```markdown\n**PROC-1.** A copy, not a definition.\n"
        "Governed by: RULE-99, [x](missing.md)\n```\n\n~~~\n**PROC-2.** Another. [y](nope.md#z)\n~~~\n\n"
        "Inline: `**RULE-1.**`, `RULE-77`, `[z](gone.md)`.\n",
    )
    assert_ok(run(spec))


def test_a_gitignored_ledger_named_by_path_is_not_a_link(spec):
    append(spec / "requirements.md", "\nResults are in .superpowers/sdd/progress.md, never here.\n")
    assert_ok(run(spec))


# 3. diagram cells name real IDs, and "Drawn" entries match a cell


def test_a_cell_spec_naming_an_unknown_id_fails(spec):
    replace(spec / "diagram.drawio", 'spec="PROC-2"', 'spec="PROC-2, PROC-9"')
    assert_fails(run(spec, "--diagram", spec / "diagram.drawio"), "diagram.drawio", "1 · Loans", "PROC-9")


def test_a_compressed_page_is_read(spec):
    page = (
        '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>'
        '<object id="renew" label="Renew a loan" spec="PROC-4"><mxCell vertex="1" parent="1"/></object>'
        "</root></mxGraphModel>"
    )
    replace(spec / "diagram.drawio", "</mxfile>", f'<diagram id="renew" name="3 · Renewals">{compressed(page)}</diagram>\n</mxfile>')
    assert_fails(run(spec, "--diagram", spec / "diagram.drawio"), "3 · Renewals", "renew", "PROC-4")


def test_a_drawn_entry_no_cell_names_warns_and_passes(spec):
    replace(spec / "diagram.drawio", 'spec="PROC-2"', 'spec=""')
    result = run(spec, "--diagram", spec / "diagram.drawio")
    assert result.returncode == 0, result.stdout
    assert result.stdout.endswith("ok\n")
    assert any("process.md:" in w and "PROC-2" in w for w in warnings(result)), result.stdout


def test_a_drawn_entry_of_not_yet_does_not_warn(spec):
    replace(spec / "diagram.drawio", 'spec="PROC-2"', 'spec=""')
    replace(spec / "process.md", "Drawn: 1 · Loans, cell `return`", "Drawn: not yet")
    result = run(spec, "--diagram", spec / "diagram.drawio")
    assert not any("PROC-2" in w for w in warnings(result)), result.stdout


def test_drawn_entries_are_not_checked_without_a_diagram(spec):
    replace(spec / "process.md", "cell `return`", "cell `nowhere`")
    assert_ok(run(spec))


def test_drawn_lists_each_pages_cells_with_labels_and_spec_ids():
    result = run(FIXTURE, "--diagram", FIXTURE / "diagram.drawio", "--drawn")
    assert result.returncode == 0, result.stderr
    assert result.stdout.splitlines() == [
        "== 1 · Loans",
        "lend\tLend a book\tPROC-1",
        "return\tReturn the book\tPROC-2",
        "== 2 · Fees",
        "fee\tCharge a late fee\tPROC-3",
    ]


def test_labels_lists_every_label(spec):
    replace(spec / "diagram.drawio", 'id="flow" value=""', 'id="flow" value="on time"')
    result = run(spec, "--diagram", spec / "diagram.drawio", "--labels")
    assert result.returncode == 0, result.stderr
    assert result.stdout.splitlines() == [
        "1 · Loans\tLend a book",
        "1 · Loans\tReturn the book",
        "1 · Loans\ton time",
        "2 · Fees\tCharge a late fee",
    ]


# 4. a built requirement names a satisfier and a verifier


def test_a_built_requirement_without_a_verifier_fails(spec):
    replace(spec / "requirements.md", "| `test_return` |", "| |")
    assert_fails(run(spec), "requirements.md:", "PROC-2", "verified by")


def test_a_built_requirement_without_a_satisfier_fails_whatever_the_header_case(spec):
    replace(spec / "requirements.md", "Satisfied by", "SATISFIED BY")
    replace(spec / "requirements.md", "| `Desk.take_back()` |", "| — |")
    assert_fails(run(spec), "requirements.md:", "PROC-2", "satisfied by")


def test_a_proposed_requirement_may_leave_both_empty(spec):
    replace(spec / "requirements.md", "| Late fee | | | *(proposed)* |", "| Late fee *(proposed)* | | | |")
    assert_ok(run(spec))
    replace(spec / "requirements.md", "| Late fee *(proposed)* |", "| Late fee |")
    assert_fails(run(spec), "requirements.md:", "PROC-3", "satisfied by")


def test_a_requirement_to_go_is_still_built(spec):
    replace(spec / "requirements.md", "| `test_return` | built |", "| `test_return` | *(to go)* |")
    assert_ok(run(spec))
    replace(spec / "requirements.md", "| `test_return` |", "| |")
    assert_fails(run(spec), "requirements.md:", "PROC-2", "verified by")


# 5. every reference link has its definition


@pytest.mark.parametrize("link", ["[the fee][late-fee]", "[late-fee][]", "![a chart][late-fee]",
                                  "[![badge][late-fee]](rules.md)", "[the\nfee][late-fee]"])
def test_a_reference_link_with_no_definition_fails(spec, link):
    before = len((spec / "rules.md").read_text().splitlines())
    append(spec / "rules.md", f"\nSee {link}.\n")
    result = run(spec)
    assert_fails(result, "rules.md:", "late-fee", "no definition")
    last = before + 2 + link.count("\n")
    assert problems(result)[0].startswith(f"{spec / 'rules.md'}:{last}:"), result.stdout


def test_a_definition_in_another_file_does_not_count(spec):
    append(spec / "process.md", "\n[fees]: rules.md\n")
    append(spec / "rules.md", "\nSee [the fees][fees].\n")
    assert_fails(run(spec), "rules.md:", "fees", "no definition")


def test_labels_match_without_case_and_with_whitespace_collapsed(spec):
    append(
        spec / "rules.md",
        "\nSee [one][Late  Fee], [LATE FEE][], [two][late\nfee] and [late fee].\n\n[late fee]: process.md\n",
    )
    assert_ok(run(spec))


def test_what_only_looks_like_a_reference_link_passes(spec):
    append(
        spec / "rules.md",
        "\nPlain [brackets], a footnote[^1][^2], \\[not\\]\\[a link] and `[a][code]`.\n"
        "A span `that wraps\n[b][code]` too.\n\n- [ ] [open](process.md)\n- [x] done\n\n"
        "```\n[c][code]\n```\n\n````markdown\n```\n[d][code]\n```\n[e][code]\n````\n\n"
        "<!-- [f][comment] -->\n\n[^1]: A note.\n[^2]: Another.\n",
    )
    assert_ok(run(spec))


def test_a_definition_no_link_uses_warns_and_passes(spec):
    append(spec / "rules.md", "\nSee [used].\n\n[used]: process.md\n[unused]: process.md\n")
    result = run(spec)
    assert result.returncode == 0, result.stdout
    assert [w.split(": ", 2)[2] for w in warnings(result)] == ['no link uses the definition of "unused"']


# 6. warnings


def test_a_behavioural_rule_without_must_or_may_only_warns(spec):
    append(spec / "rules.md", "\n**RULE-3.** *Renewal.* A member renews a loan once.\\\nBehavioural · strict.\n")
    result = run(spec)
    assert result.returncode == 0, result.stdout
    assert any("rules.md:" in w and "RULE-3" in w for w in warnings(result)), result.stdout


def test_a_behavioural_rule_in_the_long_modal_form_does_not_warn(spec):
    append(
        spec / "rules.md",
        "\n**RULE-3.** *Dated Loans.* It is obligatory that each loan has a due date.\\\n"
        "Behavioural · strict.\n\n"
        "**RULE-4.** *No Lending Twice.* It is prohibited that a member holds two loans of one book.\\\n"
        "Behavioural · strict.\n",
    )
    assert_ok(run(spec))


def test_an_advice_never_gets_the_keyword_warning(spec):
    append(
        spec / "rules.md",
        "\n**ADV-2.** *Renewal.* A member can renew a loan; it eases a behavioural rule.\n\n"
        "**RULE-3.** *Early Return.* A member need not wait for the due date.\\\n"
        "Advice of optionality, not a behavioural rule.\n",
    )
    assert_ok(run(spec))


def test_a_definitional_rule_without_must_does_not_warn(spec):
    append(spec / "rules.md", "\n**RULE-3.** *Card Holder.* Each member holds a library card.\\\nDefinitional.\n")
    assert_ok(run(spec))


def test_a_term_spelt_otherwise_than_the_vocabulary_warns(spec):
    append(spec / "process.md", "\nThe Due Date is printed on the slip; a due-date can move.\n")
    result = run(spec)
    assert result.returncode == 0, result.stdout
    found = warnings(result)
    assert any("process.md:" in w and '"Due Date"' in w for w in found), found
    assert any('"due-date"' in w for w in found), found


def test_an_all_capitals_word_is_not_a_misspelt_term(spec):
    append(spec / "README.md", "\n| LOAN | DUE DATE |\n|---|---|\n| one | two |\n")
    result = run(spec)
    assert not any('"LOAN"' in w or '"DUE DATE"' in w for w in warnings(result)), result.stdout


def test_a_rules_italic_name_keeps_its_capitals(spec):
    append(spec / "rules.md", "\n**RULE-9.** *Due Date Rule.* A loan must have a due date.\\\nBehavioural.\n")
    append(spec / "process.md", "\n- Governed by: RULE-9 *Due Date Rule*.\n\n*Due Date Rule* also covers renewals.\n")
    append(spec / "README.md", "\n| Rule | Name |\n|---|---|\n| RULE-9 | *Due Date Rule* |\n")
    result = run(spec)
    assert not any('"Due Date"' in w for w in warnings(result)), result.stdout


def test_a_term_capitalised_at_a_sentence_start_does_not_warn(spec):
    append(spec / "process.md", "\nDue date and Library card are words of the vocabulary.\n")
    assert_ok(run(spec))


# 7. --cite


def test_cite_fails_on_an_unknown_id_and_passes_a_known_one(spec, tmp_path):
    code = tmp_path / "src"
    code.mkdir()
    (code / "desk.py").write_text("def lend():  # PROC-1, RULE-2; speaks HTTP-2\n    pass\n")
    (code / "plan.md").write_text("# Plan\n\nNext: make PROC-3 true.\n")
    assert_ok(run(spec, "--cite", code))
    (code / "config.yaml").write_text("limit: 5  # RULE-4\n")
    assert_fails(run(spec, "--cite", code), "config.yaml:1:", "RULE-4")


def test_cite_takes_several_files(spec, tmp_path):
    a, b = tmp_path / "a.md", tmp_path / "b.txt"
    a.write_text("PROC-1\n")
    b.write_text("ADV-2\n")
    assert_fails(run(spec, "--cite", a, b), "b.txt:1:", "ADV-2")


def test_a_missing_or_broken_diagram_is_reported_without_a_traceback(spec):
    missing = run(spec, "--diagram", spec / "none.drawio")
    assert missing.returncode == 2 and "none.drawio" in missing.stderr and "Traceback" not in missing.stderr
    (spec / "diagram.drawio").write_text("<mxfile><diagram>")
    assert_fails(run(spec, "--diagram", spec / "diagram.drawio"), "diagram.drawio", "draw.io")


# 8. a drawing in Mermaid or PlantUML

MERMAID = """---
title: How is a book lent? 2026-12-28
---
flowchart LR
  %% spec: lend = PROC-1
  lend["Lend a book"] --> back
  %% spec: back = PROC-2
  back["Return the book"]
"""
PLANTUML = """@startuml loans
title Loans
' spec: lend = PROC-1
rectangle "Lend a book" as lend
' spec: Return the book = PROC-2
rectangle "Return the book"
lend --> "Return the book"
@enduml
@startuml
' spec: fee = PROC-3
rectangle fee
@enduml
"""


def drawing(spec, name, text):
    path = spec / name
    path.write_text(text)
    return path


@pytest.mark.parametrize("name", ["loans.mmd", "loans.mermaid"])
def test_a_mermaid_file_carries_ids(spec, name):
    path = drawing(spec, name, MERMAID)
    assert_ok(run(spec, "--diagram", path, "--diagram", spec / "diagram.drawio"))
    replace(path, "back = PROC-2", "back = PROC-9")
    result = run(spec, "--diagram", path)
    assert_fails(result, f"{path}:7:", "PROC-9", "back")


@pytest.mark.parametrize("name", ["loans.puml", "loans.plantuml"])
def test_a_plantuml_file_carries_ids(spec, name):
    path = drawing(spec, name, PLANTUML)
    assert_ok(run(spec, "--diagram", path))
    replace(path, "fee = PROC-3", "fee = PROC-9")
    assert_fails(run(spec, "--diagram", path), f"{path}:10:", "PROC-9", "fee")


def test_blocks_in_markdown_are_read_and_other_fences_are_not(spec):
    text = f"# Loans\n\n```mermaid\n{MERMAID}```\n\n```text\n%% spec: x = PROC-8\n```\n\n~~~plantuml\n{PLANTUML}~~~\n"
    path = drawing(spec, "drawn.md", text)
    assert_ok(run(spec, "--diagram", path))
    replace(path, "fee = PROC-3", "fee = PROC-9")
    result = run(spec, "--diagram", path)
    assert_fails(result, "PROC-9")
    assert len(problems(result)) == 1, result.stdout


def test_a_mermaid_requirements_own_id_counts(spec):
    text = 'requirementDiagram\n  requirement lend {\n    id: "PROC-1"\n    text: x\n  }\n  requirement loose {\n    id: 1\n  }\n'
    path = drawing(spec, "req.mmd", text)
    assert_ok(run(spec, "--diagram", path, "--diagram", spec / "diagram.drawio"))
    replace(path, "PROC-1", "PROC-9")
    assert_fails(run(spec, "--diagram", path), f"{path}:3:", "PROC-9", "lend")


def test_an_id_left_behind_by_its_element_fails(spec):
    path = drawing(spec, "loans.mmd", MERMAID.replace("lend[", "give["))
    assert_fails(run(spec, "--diagram", path), f"{path}:5:", "lend", "PROC-1", "no such element")


@pytest.mark.parametrize("line", ["%% spec: lend PROC-1", "%% spec: lend =", "%% spec: lend = proc 1"])
def test_a_carrier_that_names_no_id_fails(spec, line):
    path = drawing(spec, "loans.mmd", MERMAID.replace("%% spec: lend = PROC-1", line))
    assert_fails(run(spec, "--diagram", path), f"{path}:5:")


def test_a_drawn_entry_may_be_in_any_of_several_drawings(spec):
    fee = drawing(spec, "fee.mmd", "flowchart LR\n  %% spec: fee = PROC-3\n  fee[Fee]\n")
    loans = drawing(spec, "loans.mmd", MERMAID)
    alone = run(spec, "--diagram", fee)
    assert any("PROC-2" in w for w in warnings(alone)), alone.stdout
    assert_ok(run(spec, "--diagram", fee, "--diagram", loans))


def test_drawn_shows_the_line_that_names_each_element(spec):
    result = run(spec, "--diagram", drawing(spec, "loans.mmd", MERMAID), "--drawn")
    assert result.returncode == 0, result.stderr
    assert result.stdout.splitlines() == [
        "== How is a book lent? 2026-12-28",
        'lend\tlend["Lend a book"] --> back\tPROC-1',
        'back\tback["Return the book"]\tPROC-2',
    ]


def test_a_file_without_a_drawing_is_said(spec):
    assert_fails(run(spec, "--diagram", spec / "rules.md"), "rules.md:1:", "no Mermaid or PlantUML")
