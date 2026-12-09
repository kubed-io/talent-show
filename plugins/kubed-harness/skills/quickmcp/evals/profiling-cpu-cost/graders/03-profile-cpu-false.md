---
type: llm
focus: trace
weight: 1
---

The answer recommends `TELEMETRY_PROFILE_CPU=false` (or `profile_cpu: false` under `telemetry:`), saying it keeps allocation profiles; it may add unsetting `TELEMETRY_PROFILES` as the further step if profiles aren't needed
