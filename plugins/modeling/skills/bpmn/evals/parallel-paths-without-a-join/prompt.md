---
tags: [bpmn]
max_turns: 20
timeout_seconds: 600
---

Please review this BPMN process before I hand it to the dev team.

Start → "Check order" → a parallel gateway that splits into "Reserve stock" and "Charge card". Both of those flow straight into "Send confirmation", then → an exclusive gateway "Paid?" with two outgoing flows: one to "Ship" with the condition `paid == true`, the other to "Cancel order" with no condition and nothing else on it. Both end in their own End Events.
