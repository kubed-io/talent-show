# Book loan rules

> **Viewpoint.** For the desk staff, who ask: what must, must not and may happen when a member
> borrows a book?

| | |
|---|---|
| Vocabulary | [book loan vocabulary](vocabulary.md) |
| Process | [lending a book](process.md#lending) |

## Borrowing

**RULE-1.** *Valid Card.* A member may borrow a book only if the member's library card is valid.\
Behavioural · strict. Enforced by: `Desk.lend()`.

**RULE-2.** *Loan Limit.* A member must not hold more than five loans at a time.\
Behavioural · strict. Enforced by: `Desk.lend()`. Drawn: 1 · Loans, cell `lend`.

## Advices

**ADV-1.** *Early Return.* A member need not keep a book until its due date.\
Advice of permission.
