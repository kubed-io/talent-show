# Network

What the internet can reach, what can reach out, and what the network logs show. Every enabled region.

| Check | Call | Severity |
|---|---|---|
| Groups open to the world, on anything but web ports | `ec2 describe-security-groups --filters Name=ip-permission.cidr,Values=0.0.0.0/0`, **and again** with `Name=ip-permission.ipv6-cidr,Values=::/0` | critical for admin and database ports on something that runs; low on nothing |
| What such a group is on | `ec2 describe-network-interfaces --filters Name=group-id,Values=<sg>` | |
| Instances with a public address | `ec2 describe-instances --query 'Reservations[].Instances[?PublicIpAddress].{id:InstanceId,ip:PublicIpAddress,sg:SecurityGroups[].GroupId,profile:IamInstanceProfile.Arn}'` | By the role behind it |
| Public load balancers | ``elbv2 describe-load-balancers --query 'LoadBalancers[?Scheme==`internet-facing`]'``, `describe-listeners` | medium for plain HTTP or old TLS; an odd port is a lead |
| Public databases, search, clusters | `rds describe-db-instances`, `redshift describe-clusters`, `opensearch describe-domains`, `eks describe-cluster --query cluster.resourcesVpcConfig` | high to critical |
| Links to other networks | `ec2 describe-vpc-peering-connections`, `describe-transit-gateway-attachments` | An unknown account is a lead |
| Names that point at nothing | `route53 list-resource-record-sets` | medium: someone else can claim the target |

Rank by what sits behind the door: one open port on an instance whose role is admin outranks ten open groups on nothing.
`describe-vpn-connections` returns the tunnels' shared keys: [select fields](cloud:aws/references/read-calls.md).

How long has it been open? `configservice get-resource-config-history` if Config records it, since event history ends after 90
days. A rule opened and closed again within hours was perhaps used.

## Flow logs

Only if they exist, and the scope allows the cost of a query.

| Question | Query |
|---|---|
| Who sends the most to public addresses? | Sum `bytes` by source and destination, accepted, outbound |
| Who got in on an admin or database port? | `action` is `ACCEPT`, that port, a public source |
| Who talked to an address from a detector's finding, or from the trail? | Filter on the address |

They leave out the metadata address and lookups at Amazon's DNS server
([docs](https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-limitations.html)). For the second, Resolver query logs: names seen for the first time, many `NXDOMAIN` from
one instance, long random labels. A VPC without flow logs is a line in the coverage, not a pass.

## Where next

| You want to | Go to |
|---|---|
| Who opened it | [workloads](hunt-events.md#workloads) |
| What the exposed thing can do | [compute.md](compute.md), [identity.md](identity.md) |
