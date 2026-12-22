# SysML v2: behavior

Actions order and transform things over time; states say which actions are enabled;
calculations compute a result; constraints evaluate to true or false. Every one is a
kind of occurrence, so they follow the definition and usage pattern and can be
specialized, subsetted and redefined like parts
([§7.17.1, page 117](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=117),
[§7.18.1, page 145](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=145)).

## In the spec

| § | Title | Page |
|---|---|---|
| 7.17 | Actions (control nodes, successions, send, accept, assign, terminate, if, loops) | [117](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=117) |
| 7.18 | States (transitions, exhibit) | [145](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=145) |
| 7.19 | Calculations | [154](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=154) |
| 7.20 | Constraints (assert) | [157](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157) |
| 8.2.2.18.3 | Transition Usages: the grammar | [218](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=218) |
| 8.2.3.17–8.2.3.20 | Graphical notation | [254](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=254) |
| A.6, A.7 | Example Model: Actions, States | [677](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=677) |

## Actions

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| Action | `action def` / `action a : A;` | `«action def»` / `«action»` box; parameters as squares on the border | A performance; `in`/`out`/`inout` features are its parameters | [7.17.2, page 131](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=131), [Table 15, page 120](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=120) |
| Start, done | `first start;` ... `then done;` | Filled circle (start) | Inherited start and end snapshots of every action | [7.17.4, page 134](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=134), [page 124](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=124) |
| Succession | `first a then b;`, or `then b;` after `a` | Dashed line, open arrowhead | `b` starts after `a` ends | [7.17.4, page 134](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=134) |
| Conditional succession | `if guard then b;`, `else c;` | `[guard]` on the line | The succession holds only if the guard is true | [7.17.5, page 135](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=135) |
| Fork, join | `fork f;`, `join j;` | Heavy bar | Fork: all targets start after the source. Join: waits for all sources | [7.17.3, page 133](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=133), [page 124](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=124) |
| Decide, merge | `decide d;`, `merge m;` | Diamond | Decide: exactly one target starts. Merge: continues after any one source | [7.17.1, page 118](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=118) |
| Terminate | `terminate;`, `terminate x;` | Circle with a cross | Ends the containing action, or the occurrence `x` | [7.17.10, page 142](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=142) |
| Perform | `perform action a references x;`, `perform x;` | `«perform action»`; `«perform»` arrow | The owner carries out an action declared elsewhere. Always referential | [7.17.6, page 136](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=136), [Table 9, page 91](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=91) |
| Send | `send x via port to target;` | `«send action»` node | Transfers a payload from a sender to a receiver | [7.17.7, page 137](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=137) |
| Accept | `accept p : T via port;`, `accept when c;`, `accept at t;`, `accept after 5[s];` | `«accept action»` node | Waits for a transfer, a change, or a time | [7.17.8, page 139](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=139) |
| Assign | `assign target.f := expr;` | `«assign»` node | Sets a time-varying feature of an occurrence | [7.17.9, page 141](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=141) |
| If | `if c { ... } else { ... }` | `«if»` node | Performs the then or else clause | [7.17.11, page 143](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=143) |
| Loops | `while c { ... } until d;`, `loop { ... }`, `for i in 1..n { ... }` | `«loop»` node | Repeats a body clause | [7.17.12, page 143](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=143) |

```sysml
action def Assemble {
    first start;
    then fork fork1;
        then action1;
        then action2;
    action action1;
    then join1;
    action action2;
    then join1;
    join join1;
    then done;
}
```

Adapted from [§7.17.4, page 135](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=135).

§7.14.2 shows a client and a server that exchange `Request` and `Response` with
`send new Request() via clientPort;` and `accept Request via serverPort;`, and one
`interface` between the ports routes the transfers
([page 110](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110)).

## States

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| State | `state def` / `state s;` | `«state def»` / `«state»` rounded box | A kind of action that enables other actions while active | [7.18.1, page 145](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=145), [Table 17, page 146](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=146) |
| Entry, do, exit | `entry a;`, `do b;`, `exit c;` (at most one each) | `state actions` compartment | Run on activation; while active; on leaving | [7.18.2, page 149](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=149) |
| Initial substate | `entry; then off;` | Line from the entry | Entered when the entry action completes | [7.18.2, page 150](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=150) |
| Transition | `transition t first s1 accept T if g do e then s2;` | Arrow labelled `trigger[guard] / action` | Leaves `s1` for `s2` | [7.18.3, page 151](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=151), [Table 17, page 148](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=148) |
| Parallel state | `state def S parallel { ... }` | `«parallel»` compartment | Substates run concurrently | [7.18.2, page 151](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=151) |
| Exhibit | `exhibit state s;`, `exhibit x;` | `«exhibit state»`; `«exhibit»` arrow | The part is "in" these states. Always referential | [7.18.4, page 154](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=154) |

```sysml
item def TurnOn;
item def TimeoutSignal;
action def PowerUp;
state def OnOff {
    in attribute isEnabled : ScalarValues::Boolean;
    port commPort;
    entry; then off;
    state off;
    accept TurnOn via commPort
        if isEnabled
        do action powerUp : PowerUp
        then on;
    state on;
    accept after 5[SI::min]
        do send new TimeoutSignal() via commPort
        then off;
}
```

Adapted from [§7.18.3, page 153](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=153).

## Calculations and constraints

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| Calculation | `calc def` with `return r : T;` and a result expression | `«calc def»` with a `result` compartment | An action with one result parameter | [7.19.2, page 156](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=156) |
| Constraint | `constraint def` with a Boolean result expression | `«constraint def»` box | A predicate: satisfied or violated for given inputs | [7.20.1, page 157](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157) |
| Assert | `assert constraint { ... }`, `assert c;`, `assert not c;` | `«assert»` arrow; `assert constraints` compartment | The constraint must be true (or false) at all times | [7.20.3, page 160](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=160), [Table 19, page 159](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=159) |

```sysml
private import ScalarValues::*;
private import RationalFunctions::*;
private import SequenceFunctions::*;
calc def Average {
    in scores[1..*] : Rational;
    return : Rational;
    sum(scores) / size(scores)
}
```

From [§7.19.2, page 157](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157), with the imports `sum` and `size` need.

## Rules that trip people up

- A succession orders occurrences; it moves nothing. Use a flow to pass values between actions ([7.17.1, page 117](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=117), [page 118](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=118)).
- `then` takes its source from the nearest earlier occurrence, skipping non-occurrences and conditional successions. That is how several `then` lines follow one `fork` or `decide` ([7.17.4, page 135](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=135)).
- With no guards, a `decide` picks one target non-deterministically ([7.17.3, page 134](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=134)). `else` is taken when every guard of the preceding set is false ([7.17.5, page 135](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=135)).
- The target of a conditional succession must be a name, not a full action declaration ([7.17.5, page 136](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=136)).
- Control nodes impose multiplicities on their successions: into a join and out of a fork 1..1, into a merge and out of a decide 0..1 ([7.17.3, page 133](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=133)).
- Inside a part, a send's default sender and an accept's default receiver is the part. Inside a `perform`, it is the performed action, because perform is referential ([7.17.7, page 138](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=138), [7.17.8, page 140](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=140)).
- `accept T;` with a bare name declares the payload's type, not its name ([7.17.8, page 139](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=139)).
- `assign` targets an occurrence; attribute values never change ([7.17.1, page 118](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=118)).
- `terminate` with no argument ends the immediately containing action, not the outer one ([7.17.10, page 142](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=142)).
- `if`, `while` and `for` bodies need `{ }`; a lone `;` is not allowed ([7.17.11, page 143](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=143)). `until` is first checked after one pass ([7.17.12, page 144](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=144)).
- In a transition, the order is `accept`, then `if`, then `do`, then `then` ([8.2.2.18.3, page 218](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=218)).
- Firing a transition: interrupt the source's do, run its exit, the effect, the target's entry, then its do ([7.18.3, page 153](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=153)).
- A transition's source must be a state; its target may be any action. A transition to `done` makes the source final ([7.18.3, page 154](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=154)). Only a state source may have an `accept` ([7.18.3, page 152](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=152)).
- No transitions between the substates of a parallel state ([7.18.2, page 151](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=151)). In a non-parallel state, exactly one substate is active after entry ([7.18.1, page 146](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=146)).
- A result expression has no final semicolon ([7.19.2, page 157](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157)).
- A plain constraint may be true or false; only `assert` makes falsity an inconsistency ([7.20.1, page 158](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=158)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Activity | Action definition | Actions are occurrences decomposed into action trees ([7.17.1, page 117](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=117)) |
| Call behavior action | Perform action usage, or an action usage typed by the definition | Perform inside an action is a referential "call" ([7.17.6, page 136](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=136)) |
| Control flow | Succession | `first ... then` ([7.17.4, page 134](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=134)) |
| Object flow | Flow (streaming or succession flow) | [7.16.1, page 113](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=113) |
| Decision node | `decide` | Keyword is `decide`, element "decision node" ([7.17.3, page 133](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=133)) |
| Signal, signal event | An item (or attribute) sent and accepted as a payload | `send new Request()` / `accept Request` ([7.14.2, page 110](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110)) |
| State machine | State definition / state usage | A state definition is a kind of action definition; states nest into a hierarchy ([7.18.1, page 145](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=145)) |
| Constraint block | Constraint definition | [7.20.1, page 157](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157) |

## Neighbours

- [v2-structure.md](v2-structure.md): ports, interfaces and flows that behaviors use.
- [v2-requirements-and-cases.md](v2-requirements-and-cases.md): requirements are constraints; cases are calculations.
- [v2-views.md](v2-views.md): action flow and state transition views.

## Known issues in the spec

- §7.18.3 `OnOff4` puts `if` before `accept`, against the grammar and the text, which
  put the guard after the accepter; the pilot parser rejects it
  ([page 152](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=152), [page 153](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=153), [page 218](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=218)).
- §7.17.2 `TakePicture` binds `picture = focus.picture`, but `focus` has no `picture`;
  `shoot.picture` is meant ([page 132](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=132)).
- §7.17.10 flows to `terminateProcess` but declares `terminateProccess`, and mixes
  `ProcessWorkflow` with `ProcessWorkFlow` ([page 142](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=142), [page 143](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=143)).
- The swim-lane example declares `part def Part0` but types `part0 : PartDef0`
  ([page 122](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=122)).
- Library cross-references point back at the clause itself: states "(see 7.18)",
  calculations "(see 7.19)", constraints "(see 7.20)"; terminate cites 9.2.9 for the
  Actions library, which is 9.2.10 ([page 151](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=151), [page 157](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157), [page 160](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=160), [page 143](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=143)).
- §7.27.2 writes `redefine action doAction`; `redefine` is not a reserved word
  ([page 192](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=192), [page 197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197)).
