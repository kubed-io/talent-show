# Telemetry: profiles, traces, metrics and their CPU cost

Continuous profiles to Pyroscope and traces and metrics through OpenTelemetry, what
each costs in CPU, and how to lower it. Open it before turning a signal on, or when a
server uses more CPU than it should.

## Settings

Every signal is off by default. The image needs `kubed-mcp[telemetry]`; a signal turned
on without it logs one warning and the server serves without it (**spec** PKG-22,
TEL-4).

| Field | Env | Default | Does |
|---|---|---|---|
| `profiles` | `TELEMETRY_PROFILES` | unset | The Pyroscope address. Profiles are on when it is set. A secret |
| `profile_cpu` | `TELEMETRY_PROFILE_CPU` | `true` | Sample CPU while profiles are on |
| `profile_memory` | `TELEMETRY_PROFILE_MEMORY` | `true` | Sample allocations while profiles are on |
| `otel` | `TELEMETRY_OTEL` | `false` | Run OpenTelemetry: traces and metrics, configured by `OTEL_*` |
| `tags` | `TELEMETRY_TAGS` | `{}` | Labels on every profile, resource attributes on traces and metrics |

(**spec** TEL-2.) Setting `TELEMETRY_PROFILES` alone turns on both samplers.

## What it costs

Measured on a bare kubed-mcp server with one tool (kubed-mcp 0.4.x, Python 3.14,
pyroscope-io 1.4.0), median of 3 runs, millicores (**docs** [Telemetry
Guide](https://github.com/kubed-io/quick-mcp/wiki/Telemetry-Guide)):

| Config | Idle | Under load (10 calls/s) |
|---|---|---|
| off | 1 | 24 |
| cpu only | 5 | 24 |
| memory only | 2 | 27 |
| both (the default once `profiles` is set) | 5 | 29 |
| otel, no profiles (another session, its `off` was 28) | 1 | 26 |

- CPU sampling is most of the idle cost: 1 to 5 millicores. Allocation sampling is 1
  to 2 (**docs** Telemetry Guide).
- The bare figures are a floor. The CPU sampler's cost grows with threads and stack
  depth: on mcp-kb in production, `profile_cpu: false` took it from 27 millicores to
  14 (**docs** Telemetry Guide).
- OpenTelemetry cost no more than `off` in its session (**docs** Telemetry Guide).
- With profiles on, the server also checks the Pyroscope address every 10 seconds
  (**spec** TEL-19).

## Lowering it

In order of what you keep:

1. `TELEMETRY_PROFILE_CPU=false`: keeps allocation profiles, gives up CPU flame
   graphs. The biggest single saving (**docs** Telemetry Guide).
2. `TELEMETRY_PROFILE_MEMORY=false`: keeps CPU flame graphs, gives up allocations.
3. Leave `TELEMETRY_PROFILES` unset: no profiles at all, the `off` row.
4. Profiles off and `TELEMETRY_OTEL=true`: traces and metrics alone, measured no dearer
   than `off`.

pyroscope-io's own `sample_rate` (default 100) at 20 took idle from 5 to 3 in one
session, but it is not a kubed-mcp setting (**docs** Telemetry Guide). Measure your own
server with `scripts/profile_cost.py` from a quick-mcp checkout (**docs** Telemetry
Guide, "Measuring it again").

## OpenTelemetry

- With `otel` on, the server runs OpenTelemetry's standard configuration, the one
  `opentelemetry-instrument` runs; `OTEL_*` variables decide what exports where (**spec**
  TEL-11).
- Defaults it sets when unset: `OTEL_SERVICE_NAME` the server's name,
  `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf` (the extra carries no gRPC),
  `OTEL_LOGS_EXPORTER=none`, `OTEL_PYTHON_LOG_CORRELATION=true` (**spec** TEL-12).
- A tracer provider already set is kept, and then OpenTelemetry isn't configured a
  second time (**spec** TEL-13).
- FastMCP's call metrics record tools, prompts, reads and listings (**spec** TEL-16). Log
  lines inside a span end with `trace_id=… span_id=…` (**spec** TEL-18).
- With profiles on too, a profile carries its request span's id; the link is exact
  only while calls don't overlap (**spec** TEL-14).

## Profiles

- Service name: `OTEL_SERVICE_NAME`, else the server's name, so profiles and traces
  match (**spec** TEL-7).
- `POD_NAMESPACE` and `POD_NAME` from the downward API become labels (**spec** TEL-9).
- No per-call labels: the profiler's labels are per OS thread, and an async server runs
  many calls on one (**spec** TEL-10).
- Source links from a flame graph to GitHub: set `SERVICE_REPOSITORY` and
  `SERVICE_GIT_REF` in the image's final stage, then commit the output of
  `python -m kubed.mcp.pyroscope --write <distribution>` as `.pyroscope.yaml` and
  `--check` it in CI (**spec** TEL-25, TEL-26; **docs** Telemetry Guide). mcp-kb
  generates the file in the image instead. Either way it maps installed paths, so a
  kubed-mcp, FastMCP or Python bump makes it stale (**code** mcp-kb `AGENTS.md`).
- Set `SERVICE_GIT_REF` after the final stage's last `RUN`: a build argument that changes
  on every commit invalidates every layer below the line that uses it (**code** mcp-kb
  `AGENTS.md`; Docker's layer cache).

A signal that fails to start logs its error's type and the server serves without it:
telemetry never stops a server (**spec** TEL-6).

## Common mistakes

| Mistake | Instead |
|---|---|
| `TELEMETRY_PROFILES` set "just in case" on every replica | Both samplers run; leave it unset, or set `TELEMETRY_PROFILE_CPU=false` (**docs** Telemetry Guide) |
| Blaming OpenTelemetry for the idle CPU | Measured no dearer than off; CPU sampling is the cost (**docs** Telemetry Guide) |
| A CPU limit sized from the bare-server table | Measure your own server; mcp-kb paid 13 millicores for CPU sampling (**docs** Telemetry Guide) |
| A `sample_rate` key under `telemetry:`, or `TELEMETRY_SAMPLE_RATE` | Not a setting. The file key stops the load (**spec** TEL-3); the env var is silently ignored, as every undeclared var is (**spec** CFG-7, CFG-21) |
| Tagging profiles with the tool name | Labels are per thread and would land on other calls' samples (**spec** TEL-10) |
| `ARG SERVICE_GIT_REF` before `FROM` | Put it in the final stage, or profiles get no ref (**docs** Telemetry Guide) |
| `OTEL_EXPORTER_OTLP_PROTOCOL=grpc` | The extra carries the HTTP exporter only (**spec** TEL-12) |

## Where the truth is

`telemetry.md` in the spec; the wiki's
[Telemetry Guide](https://github.com/kubed-io/quick-mcp/wiki/Telemetry-Guide);
`kubed/mcp/telemetry.py`, `_otel.py` and `pyroscope.py` at main.
