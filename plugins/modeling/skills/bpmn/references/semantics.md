# How a BPMN model behaves

BPMN describes behaviour with **tokens** that move along Sequence Flows (§7.2.1).
Clause 13, Execution Semantics ([PDF page 455](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=455)),
is normative, and most "is this model right?" questions come down to it. A
non-executable diagram still means what these rules say: someone reading it will
read it this way.

## Starting and finishing (§13.2)

- Each Start Event that fires creates a new Process instance, unless correlation
  routes it to an instance that already exists. Two Start Events are alternatives:
  an instance started by one doesn't wait for the other. To wait for several events
  before starting, use a Parallel Multiple Start Event.
- A Receive Task, or an Event-Based Gateway, with `instantiate=true` and no incoming
  flow can also start the Process. An exclusive one starts on the first event. A
  parallel one starts on the first and then waits for the rest, which must carry
  the same correlation.
- **No Start Event** (allowed at one process level): every Activity and Gateway
  without an incoming flow gets a token when the level starts (§10.3, §10.6.1).
  An embedded Sub-Process has either one None Start Event or none at all (§13.3.4).
- **No End Event**: every Flow Object without an outgoing flow is an implicit end.
  If there is a Start Event, there must be at least one End Event (§10.5.3).
- An instance completes when no token is left and no Activity is still running
  (and every event after an instantiating parallel Event-Based Gateway has
  happened). It does not complete at the first End Event reached (§13.2, §13.5.6).
- A **Terminate End Event** ends its level at once: every running Activity, every
  multi-instance branch, no compensation, no event handling. Inside a Sub-Process it
  ends only that Sub-Process. In a multi-instance Sub-Process it ends only the
  affected instance (§13.5.6).

## Sequence Flow without Gateways (§10.3)

| Shape of the model | What happens |
|---|---|
| Several flows **into** an Activity | Uncontrolled merge: the Activity starts once for **every** token that arrives. Parallel branches meeting here run it twice |
| Several unconditioned flows **out of** an Activity | Parallel split: a token on each |
| Conditioned flows (mini-diamond) out of an Activity | Inclusive split: a token on each flow whose condition is true, else on the default |
| A flow back to an upstream element | A loop. Allowed |

Joining parallel paths needs a Parallel (or Inclusive) Gateway. Merging alternative
paths needs nothing, but an Exclusive Gateway can make the merge visible.

## Gateways (§13.4)

| Gateway | Splitting | Joining | Fails when |
|---|---|---|---|
| Parallel | A token on every outgoing flow. Conditions are ignored | Waits for a token on **every** incoming flow, then fires once | A join that a token can never fully reach waits forever: a deadlock |
| Exclusive | Checks conditions **in order** and takes the first true one, else the default | Each arriving token passes straight through | No condition true and no default: an exception |
| Inclusive | A token on every flow whose condition is true (in any order), else the default | Waits until no more tokens can arrive upstream: it fires once every flow that has a token, or could still get one, is accounted for | As Exclusive |
| Complex | Like Inclusive | Fires when `activationCondition` holds over the tokens counted on each incoming flow (say 3 of 5), then waits for the late tokens it expects before it can fire again (§13.4.5) | As Exclusive |
| Event-Based | Waits. The first of the following events or Receive Tasks to complete takes the token, and the other branches are withdrawn | Pass-through | Never throws |

The Inclusive join is the subtle one. It doesn't need a token on every incoming
flow, only on every flow that could still receive one. A branch that was never
started doesn't hold it up. The precise rule is the path condition in Table 13.3
([PDF page 466](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=466)).

## Boundary events and exceptions (§10.5.4, §10.5.6, §13.5.3)

- An **interrupting** boundary event (`cancelActivity=true`, solid outline) cancels
  the Activity and sends a token down its exception flow. The Activity's normal
  outgoing flow is not taken.
- A **non-interrupting** one (dashed) leaves the Activity running and starts a
  parallel token on the exception flow. It can fire more than once while the
  Activity runs.
- Error, Cancel and Compensation boundary events are always interrupting.
- An Error or Escalation is **propagated** from where it is thrown to the innermost
  enclosing scope that catches it: a boundary event on an enclosing Activity, or an
  Event Sub-Process. A catch with no error code catches any Error. An Error stops
  execution where it was thrown, while an Escalation lets it continue. A throw that
  nothing catches is *unresolved* (§10.5.1).
- Message, Timer, Signal and Conditional boundary events react to the outside world.
  Error, Escalation, Cancel and Compensation react to something thrown inside the
  Activity.

## Event Sub-Processes (§10.3.5, §13.5.4)

- An Event Sub-Process has no incoming or outgoing flows, and one Start Event whose
  trigger starts it while its enclosing Process or Sub-Process is active.
- An interrupting start (solid) interrupts the enclosing level. Only one runs, no
  other handler can start, and the level ends when it finishes. A non-interrupting
  start (dashed) runs alongside, and several instances may run at once (§13.5.4).
- A level that is completing waits for its running Event Sub-Processes to finish.
- Use one to handle something anywhere in a scope. Use a boundary event to handle it
  for one Activity.

## Compensation (§10.7, §13.5.5)

- Compensation undoes work that **completed successfully**. Asking to compensate an
  Activity that hasn't completed does nothing, and raises no error (§10.5.1).
- A Compensation Activity (`isForCompensation`) is reached only through its
  compensation boundary event and Association, or as a compensation Event
  Sub-Process, never by Sequence Flow.
- Compensation is thrown with a Compensation intermediate or End Event. It can name
  one Activity, or the whole scope.
- A Sub-Process without its own handler is compensated by running the handlers of
  its completed Activities in the reverse order of their Sequence Flow dependencies
  (§10.5.1). Loop and sequential multi-instance iterations are compensated in reverse
  order of completion. Parallel instances may be compensated in parallel (§13.5.5).

## Transactions (§10.3.5)

A Transaction Sub-Process has three outcomes:

| Outcome | Shown by | Effect |
|---|---|---|
| Success | The normal outgoing Sequence Flow | Commit |
| Cancel | A Cancel End Event inside, or a cancel from the transaction protocol | Running Activities stop, completed ones are compensated, then the Cancel boundary event's flow is taken |
| Hazard | An Error boundary event | Something went wrong that neither succeeds nor cancels cleanly. No compensation |

An Error, Timer or other interruption of a Transaction does not trigger
compensation. Only a cancel does.

## Messages, Signals and Links

| | Message | Signal | Link |
|---|---|---|---|
| Goes to | One participant, over a Message Flow, matched to an instance by correlation | Everyone listening, in any process and any Pool | The one catching Link with the same name, at the same process level |
| Crosses Pools | Yes, that's its purpose | Yes | No |
| Crosses a Sub-Process boundary | — | Yes | No |
| Use for | B2B communication, requests and replies | "This happened" announcements | Long or off-page flows, loops back |

## Repeating Activities (§10.3.8, §13.3.6, §13.3.7)

- A **standard loop** repeats while `loopCondition` holds, tested before or after
  each run (`testBefore`), up to an optional `loopMaximum`.
- A **multi-instance** Activity runs once per item of `loopDataInput` (or
  `loopCardinality` times), all at once (`isSequential=false`) or one at a time. A
  `completionCondition` can stop the remaining instances early. The `behavior`
  attribute decides which events the instances throw as they complete:
  `All` (default, none thrown), `One`, `None` or `Complex`.
- An **Ad-Hoc** Sub-Process runs its inner Activities in any order and any number of
  times, as the performer chooses (`ordering` Parallel or Sequential), until its
  `completionCondition` holds. `cancelRemainingInstances` (default true) decides what
  happens to Activities still running at that point.
