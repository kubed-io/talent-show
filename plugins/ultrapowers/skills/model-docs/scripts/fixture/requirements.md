# Book loan requirements

> **Viewpoint.** For the people who build and test the desk, who ask: what meets each requirement,
> what proves it, and is it built?

| ID | Requirement | Satisfied by | Verified by | Status |
|---|---|---|---|---|
| [RULE-1](rules.md#borrowing) | Valid card | [Enforced by](rules.md#borrowing) | `test_lend_needs_valid_card` | built |
| [RULE-2](rules.md#borrowing) | Loan limit | [Enforced by](rules.md#borrowing) | `test_loan_limit` | built |
| [PROC-1](process.md#lending) | Lending | `Desk.lend()` | `test_lend` | built |
| [PROC-2](process.md#lending) | Return | `Desk.take_back()` | `test_return` | built |
| [PROC-3](process.md#late-returns) | Late fee | | | *(proposed)* |
