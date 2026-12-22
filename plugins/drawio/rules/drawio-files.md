---
paths: ["**/*.drawio", "**/*.dio", "**/*.drawio.svg", "**/*.drawio.png"]
description: "draw.io files: which skill to load before changing one."
---
# draw.io files

- A drawing job is the diagrammer subagent's, with a brief from the drawio plugin's prompts: see the **editor** skill.
- Writing or checking the XML yourself: the **xml** skill (`check.py`, and `--contrast` for colours). A kind's shapes: **diagram-types**. Colour and layout: **style**.
- Don't hand-edit a compressed `<diagram>`: decode it first.
