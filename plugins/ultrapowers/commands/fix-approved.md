---
description: The bug report is approved and the fix has no plan. Read the code agent's skills, then build the report's fix test-first, in one run.
---
The bug report is approved, and the fix has no plan: the report in the linked issue's notes (`.issue/issues.md`) is the whole task. First read these skills:

- `skill://ultrapowers/superpowers/test-driven-development/SKILL.md`
- `skill://ultrapowers/superpowers/receiving-code-review/SKILL.md`
- `skill://ultrapowers/superpowers/verification-before-completion/SKILL.md`
- `skill://testing/tdd/tdd/tests.md` and `skill://testing/tdd/tdd/mocking.md`, from the `testing` server: which tests to write. The fix's regression test is the one it needs

Then build the fix. Check the report's cause against the code as it is now. Write a test that fails for the reason the report gives, then the smallest change that makes it pass. Run the checks the report names, and this repository's. When the fix is in, review the whole branch as subagent-driven development's final review does, and say `done`.

If the cause turns out not to be what the report says, or the fix is bigger than it looked, stop: hand over what is safe, and say in your reply what you found and that it needs a plan.
