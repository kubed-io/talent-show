---
paths: ["**/README.md"]
description: What a README holds, and what breaks where it is rendered.
---
# README

- It advertises: what the project is, why this one, how to start. A section is a pitch, one example and a link to the page that explains it. Reference tables and reasoning live in the docs.
- Every link and image is an absolute `https://` URL. A package index and a container registry render this file too, and a relative link breaks there. No alerts (`> [!NOTE]`) and no Mermaid, for the same reason.
- Every brand, protocol and tool is a link where the page first names it.
- Every claim is true of what is released. Nothing proposed, no roadmap, no version banner.
- Every command has been run as written. One that needs something from the reader says what, in the sentence before it.
