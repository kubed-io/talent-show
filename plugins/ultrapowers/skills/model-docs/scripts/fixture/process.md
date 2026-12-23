# Lending a book

> **Viewpoint.** For the desk staff, who ask: what happens, in order, when a member borrows a book
> and brings it back?

## Lending

**PROC-1.** The desk lends a book to a member.
- Kind: User task
- Governed by: [RULE-1](rules.md#borrowing), [RULE-2](rules.md#borrowing)
- Drawn: 1 · Loans, cell `lend`

**PROC-2.** The member returns the book.
- Kind: Receive task
- Starts on: PROC-1's flow
- Drawn: 1 · Loans, cell `return`

## Late returns

**PROC-3.** *(proposed)* The desk charges a late fee when a book comes back after its due date.
- Kind: Service task
- Starts on: PROC-2's flow, when the due date has passed
- Drawn: 2 · Fees, cell `fee`
