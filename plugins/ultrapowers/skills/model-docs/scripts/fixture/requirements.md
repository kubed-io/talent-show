# Book loan requirements

> **Viewpoint.** For the people who build and test the desk, who ask: what meets each requirement,
> what proves it, and is it built?

| ID | Text | Satisfied by | Verified by | Status |
|---|---|---|---|---|
| RULE-1 | A member may borrow only with a valid library card | `Desk.lend()` | `test_lend_needs_valid_card` | built |
| RULE-2 | At most five loans per member | `Desk.lend()` | `test_loan_limit` | built |
| PROC-1 | The desk lends a book | `Desk.lend()` | `test_lend` | built |
| PROC-2 | The member returns the book | `Desk.take_back()` | `test_return` | built |
| PROC-3 | A late return is charged a fee | | | *(proposed)* |
