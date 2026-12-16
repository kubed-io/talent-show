---
paths: ["**/dashboards/**/*.json", "**/grafana/**/*.json", "**/dashboard*.json", "**/dashboard*.yaml"]
description: Grafana dashboard JSON — portable datasources, stable uids, no instance details.
---
# Grafana dashboard JSON

- Leave `id` null. Set `uid` yourself and keep it stable, so links and provisioning survive a re-import.
- Reference a datasource through a `datasource` template variable (`${datasource}`), never a fixed uid.
- Filter with template variables (namespace, job, instance), never a hardcoded host or address.
- Give every panel a unit and a short description.
- Lay panels out on the 24-column `gridPos` grid, related panels grouped in rows.
- Leave `schemaVersion` as Grafana last wrote it.
