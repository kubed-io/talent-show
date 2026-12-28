# Infrastructure

Accounts, networks, clusters and services, drawn one way in every tool. Colours and labels are in [look](look.md), directions and lines in [layout](layout.md).

## One question a page

| Question | Shows | Leaves out |
|---|---|---|
| How does a request travel? | The way in, each stop, the stores | Everything that no request passes |
| What runs where? | Accounts, networks, clusters, and the services in them | Most arrows |
| Who may reach what? | Boundaries, the open ways between them, who opens each | What runs inside, beyond its name |
| What depends on what? | Services and what each needs, other companies' too | Networks and subnets |
| How does a change get there? | Repository, pipeline, registry, target | The traffic of the running system |

"Draw our setup" is not a question yet. Ask which one, or take the first that the facts can answer, and say so. The title is the question. Under it stand the date and the source: the inventory, the code, or "as the team described it". A person is named by role only.

## Boxes

**Inside means inside.** Account or subscription, then region if there is more than one, then network, then cluster or subnet, then the service.

- A service of the account, such as an object store, a queue or a function that has no network, stands in the account's box and not in the network's.
- Whatever belongs to somebody else, users included, stands outside every box.
- Zones and subnets cut across each other. Draw the one that the question needs, and write the other in the label.
- An account's box carries its name and its number, if the reader may see it.

**One shape for several, with the number.** "checkout, 3 instances" is one shape. Three shapes make three sets of lines and say no more. Draw them apart only if they differ.

**Every shape has a name**: what it is called there, then what it is. "orders, PostgreSQL".

**The provider's icons, if the tool has them**: readers know them at a glance. The name goes with the icon, since an icon alone doesn't say which one it is. Boxes for account and network have an outline and no fill.

## Arrows

An arrow says **who calls**, in every tool, unless the question is about data. One meaning for the page, written in the key:

| Arrow | Points | Good for |
|---|---|---|
| Who calls | from the one that opens the connection to the one it calls | Requests, access, firewalls |
| Where data goes | from where the data is to where it lands | Pipelines, events |

- "Requests and data" is two meanings: take who calls. Then the worker points at the queue that it reads. If arrows say where data goes, the queue points at the worker.
- Label what the reader can't guess: the protocol, or the verb. No arrow for the reply.
- A dashed line for what doesn't always happen, if the key says so.

## Leave off

- What every account has: logs, audit, roles, default networks. One line of text, "not shown: ...", is enough.
- Sizes, versions, addresses and prices, unless the question is about them.
- Secrets, always. In a drawing that others will see, account numbers and internal names too.

## Before you hand it over

- Compare it with the source, both ways: what is in one and not in the other?
- Do the picture and the facts say the same? A line past a cache looks like a stop at the cache.
- Say what you assumed, such as the kind of a load balancer. Don't draw a guess as a fact.

A deployment in strict notation is [UML's](modeling:uml/references/deployment.md). To draw this page, go on to [the tool](../SKILL.md#find-the-tool).
