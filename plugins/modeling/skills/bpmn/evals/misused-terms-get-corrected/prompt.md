---
tags: [bpmn]
max_turns: 20
timeout_seconds: 600
---

I'm writing up our order process in BPMN. Our shop's swimlane has a decision diamond after "Check stock". When stock is short, an arrow goes from our swimlane over to the supplier's swimlane, into their "Process order" task. I also put a non-interrupting error event on "Pack order", so packing carries on if the label printer fails. Does that all sound right?
