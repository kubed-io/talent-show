# A2A tasks and messages

Task states, multi-turn conversations, the shape of messages, parts and artifacts,
and the three ways to follow a task: polling, streaming and push. Rules are
**spec** A2A v1.0.1 ([specification](https://a2a-protocol.org/latest/specification/),
[`a2a.proto`](https://github.com/a2aproject/A2A/blob/v1.0.1/specification/a2a.proto))
unless a line says otherwise. JSON is camelCase; enums are their proto names as
strings (section 5.5).

## Task states

| State | Kind | Meaning, and what the client does |
|---|---|---|
| `TASK_STATE_SUBMITTED` | Active | Accepted, not started. Wait |
| `TASK_STATE_WORKING` | Active | In progress. Wait |
| `TASK_STATE_INPUT_REQUIRED` | Interrupted | The agent needs more from the user; `status.message` says what. Send a message with the same `taskId` |
| `TASK_STATE_AUTH_REQUIRED` | Interrupted | The agent needs a credential or approval to go on. Resolve it out of band, or answer on the task; then keep listening (below) |
| `TASK_STATE_COMPLETED` | Terminal | Done. Results are in `artifacts` |
| `TASK_STATE_FAILED` | Terminal | Ended with an error |
| `TASK_STATE_CANCELED` | Terminal | Cancelled (one L) |
| `TASK_STATE_REJECTED` | Terminal | The agent decided not to do it, at creation or later |
| `TASK_STATE_UNSPECIFIED` | | Proto default; never a real state |

A terminal task never changes again and takes no more messages: `SendMessage`,
`SendStreamingMessage` and `SubscribeToTask` on it answer
`UnsupportedOperationError` (`-32004`), and `CancelTask` answers
`TaskNotCancelableError` (`-32002`).

0.3 spelled these `submitted`, `working`, `input-required`, `auth-required`,
`completed`, `failed`, `canceled`, `rejected` (section "What's new in v1.0").

## Messages, parts, artifacts

```json
{"messageId": "msg-2", "contextId": "ctx-1", "taskId": "task-1", "role": "ROLE_USER",
 "parts": [{"text": "From San Francisco to New York"},
           {"data": {"seats": 2}, "mediaType": "application/json"},
           {"url": "https://files.example.com/itinerary.pdf", "mediaType": "application/pdf", "filename": "itinerary.pdf"}],
 "referenceTaskIds": ["task-0"], "metadata": {}, "extensions": []}
```

- **Message**: `messageId` (required, client-made; an agent may use it to spot
  duplicates), `role` (`ROLE_USER` or `ROLE_AGENT`), `parts` (required), optional
  `contextId`, `taskId`, `referenceTaskIds`, `metadata`, `extensions`.
- **Part**: exactly one of `text`, `raw` (bytes, base64 in JSON), `url`, `data` (any
  JSON value), plus optional `mediaType`, `filename`, `metadata`. 0.3's `TextPart`,
  `FilePart` and `DataPart` with a `kind` field are gone.
- **Artifact**: `artifactId` (required), `name`, `description`, `parts`
  (required), `metadata`, `extensions`. Results go here; messages are for
  conversation and status (section 3.7).
- **Task**: `id`, `contextId`, `status` (`state`, optional `message`, `timestamp`),
  `artifacts`, `history`, `metadata`. The agent decides which messages to keep in
  `history`.
- `historyLength` on `SendMessage`, `GetTask` and `ListTasks`: unset means the
  server's default, `0` means none, `n` means at most the last `n`.

## Multi-turn

Section 3.4.

- **Task ids are the server's.** A client never invents one to create a task; a
  `taskId` in a message must name an existing task, or the answer is
  `TaskNotFoundError` (`-32001`).
- **`contextId`** groups tasks and messages into one conversation. The agent may
  mint one and must return it. A client should send its own only if it knows how
  the agent treats it; an agent that won't accept it rejects the request rather
  than substituting another.
- To continue a task (answer `input-required`, refine it): same `taskId`, and the
  `contextId` if you send one. A mismatched pair is rejected; with only `taskId`
  the agent infers the context.
- To start new work in the same conversation: same `contextId`, no `taskId`, and
  `referenceTaskIds` naming the earlier tasks.

## Sending: blocking or not

`SendMessage` takes `configuration`:

| Field | Effect |
|---|---|
| `returnImmediately: false` (default) | Waits until the task is terminal **or interrupted** (`INPUT_REQUIRED`, `AUTH_REQUIRED`), then returns it with its artifacts |
| `returnImmediately: true` | Returns as soon as the task exists; follow it by `GetTask`, `SubscribeToTask` or push |
| `acceptedOutputModes` | Media types the client can take |
| `historyLength` | As above |
| `taskPushNotificationConfig` | Registers a webhook with the send (no `taskId` in it) |

`returnImmediately` doesn't apply to a direct Message reply, to streaming, or to
push. The prose of section 3.1.1 still says the operation "MUST return
immediately", while section 3.2.2 and the proto define blocking as the default; the
two disagree, and the proto and SDKs follow 3.2.2. A server may cap a blocking wait
and return the task as it stands: Hotline caps it at a configured `max_wait`
(**docs**, kubed-io/hotline spec A2A-9).

## Streaming

`SendStreamingMessage` and `SubscribeToTask` answer with SSE. Each event is a
`StreamResponse` holding exactly one of `task`, `message`, `statusUpdate`,
`artifactUpdate` (JSON-RPC wraps each in `{"jsonrpc","id","result"}`).

```text
data: {"task": {"id": "task-1", "contextId": "ctx-1", "status": {"state": "TASK_STATE_WORKING"}}}
data: {"artifactUpdate": {"taskId": "task-1", "contextId": "ctx-1", "artifact": {"artifactId": "a1", "parts": [{"text": "# Report\n"}]}, "append": false, "lastChunk": false}}
data: {"statusUpdate": {"taskId": "task-1", "contextId": "ctx-1", "status": {"state": "TASK_STATE_COMPLETED"}}}
```

- A stream is either one `message` and then closed, or a `task` first and then
  updates. `SubscribeToTask` always starts with the current `task`, so nothing is
  lost between a `GetTask` and the subscribe.
- **There is no `final` flag in 1.0.** The stream closes when the task reaches a
  terminal or interrupted state (section 11 and the bindings). Section 3.1.2 names
  only terminal states; section 11 and the blocking rule include interrupted ones.
  Treat either as the end of this stream and subscribe again after you answer.
- `artifactUpdate.append: true` adds the parts to the artifact with that id;
  `lastChunk: true` marks its last chunk.
- Events arrive in order. Several streams on one task all get every event, and
  closing one doesn't touch the task or the others. Reconnecting is a new
  `SubscribeToTask`.
- Streaming needs `capabilities.streaming: true` in the card, else `-32004`.
- The v1 "what's new" page shows stream keys as `taskStatusUpdate` and
  `taskArtifactUpdate`; the proto and the spec's examples say `statusUpdate` and
  `artifactUpdate`. Follow the proto.
- An A2A SDK server puts the agent's final reply in a completed task's
  `status.message`, so the last `statusUpdate` carries it. **tested** (Hotline
  conformance tests against `a2a-sdk` 1.x, 2026-12)

## Push notifications

Needs `capabilities.pushNotifications: true`, else `-32003`
`PushNotificationNotSupportedError`.

- Register with the send (`configuration.taskPushNotificationConfig`) or with
  `CreateTaskPushNotificationConfig`; read and remove with the Get, List and Delete
  methods. A config has `url` (required), `id`, `taskId`, `token`, and
  `authentication` (`scheme`, `credentials`).
- The agent POSTs a `StreamResponse` (`task`, `message`, `statusUpdate` or
  `artifactUpdate`) to the URL with `Content-Type: application/a2a+json` and the
  configured auth, at least once per change, perhaps with retries.
- The receiver must check the credentials and answer `2xx`; it should process
  idempotently (duplicates happen) and check the task id is one it created. Give
  each config its own single-purpose token and treat it as a secret (section 13.2).
- An agent should validate webhook URLs it is given (reject private ranges,
  localhost and link-local; allowlist where it can); otherwise a caller can make it
  POST anywhere (server-side request forgery). Hotline only allows hosts from a
  configured list (**docs**, hotline spec A2A-17).

## Auth inside a task

Section 7.6. An agent that needs a credential mid-task moves to
`TASK_STATE_AUTH_REQUIRED` with a status message explaining it, and should receive
the credential out of band (HTTPS to the agent), not through the chain of agents.
It may resume on its own once it has it, without a new message, so the client
should keep a stream open, subscribe, register a webhook or poll. A client that is
itself an agent may pass the request up by moving its own task to
`AUTH_REQUIRED`.

## Listing and cancelling

- `ListTasks` filters by `contextId`, `status`, `statusTimestampAfter`; pages with
  `pageSize` and `pageToken` (cursor, not page numbers, since 1.0); artifacts only
  with `includeArtifacts`.
- `CancelTask` is idempotent; a second cancel of a purged task may answer
  `TaskNotFoundError`.
