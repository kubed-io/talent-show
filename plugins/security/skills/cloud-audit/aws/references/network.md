# Network

What is reachable from outside, what can reach out, and what the network logs show. Per enabled
region.

## Exposure

| Check | Command | Severity guide |
|---|---|---|
| Security groups open to the world (`0.0.0.0/0`, `::/0`) on anything but web ports | `aws ec2 describe-security-groups --filters Name=ip-permission.cidr,Values=0.0.0.0/0 --query 'SecurityGroups[].{id:GroupId,name:GroupName,rules:IpPermissions}'` | critical for admin and database ports (22, 3389, 3306, 5432, 1433, 6379, 9200, 27017) when attached to something; medium when attached to nothing |
| What each open group is attached to | `aws ec2 describe-network-interfaces --filters Name=group-id,Values=<sg>` | An open group on nothing is hygiene; on a database it is the finding |
| Instances with public addresses | `aws ec2 describe-instances --query 'Reservations[].Instances[?PublicIpAddress].{id:InstanceId,ip:PublicIpAddress,sg:SecurityGroups[].GroupId,profile:IamInstanceProfile.Arn}'` | Join to open groups and to instance role strength |
| Internet-facing load balancers and their listeners | ``aws elbv2 describe-load-balancers --query 'LoadBalancers[?Scheme==`internet-facing`]'``, `describe-listeners` | Plain HTTP or old TLS policies: medium. Unexpected ports: lead |
| Public databases, caches, search and clusters | `aws rds describe-db-instances --query 'DBInstances[?PubliclyAccessible]'`; `aws eks describe-cluster --query cluster.resourcesVpcConfig`; `aws opensearch describe-domains`; `aws redshift describe-clusters` | high to critical |
| Default security groups with rules; default VPCs in use | `describe-security-groups --group-names default` | low |
| Peering, transit and VPN links | `describe-vpc-peering-connections`, `describe-transit-gateway-attachments`, `describe-vpn-connections` | An unknown peer account is a lead |
| Routes to an internet gateway from subnets meant to be private | `describe-route-tables` | medium |
| Public DNS records pointing at things that no longer exist | `route53 list-resource-record-sets` | medium: takeover risk |

Rank by reachability times what sits behind it: an open port on an instance whose role can
administer the account outranks ten open groups attached to nothing.

## Hunt side

| Look for | Where |
|---|---|
| A rule opened to the world inside the window, and by whom | `AuthorizeSecurityGroupIngress` in CloudTrail |
| Opened, used, then closed | `Authorize…` followed by `Revoke…` on the same group within hours |
| New peering, routes or mirror sessions | [hunt-workloads.md](hunt-workloads.md), lateral movement |
| How long an exposure has existed | Config history for the group (`configservice get-resource-config-history`), since the trail may not go back far enough |

## Flow logs

Only if they exist and scope allows the query cost. Fields include `srcaddr`, `dstaddr`,
`srcport`, `dstport`, `protocol`, `bytes`, `action`, `flow-direction`.

| Question | Shape of query |
|---|---|
| Who sends the most bytes to public addresses? | Sum `bytes` by source and destination where the destination is not private, accepted, outbound |
| Accepted inbound from the internet on admin or database ports | Filter `action` = `ACCEPT`, the port list above, a public source |
| Traffic to addresses named in detector findings | Filter on those addresses |
| Mining pools | Outbound to ports such as 3333, 4444, 14444; weak alone |

Traffic to the instance metadata address is not captured. A VPC with no flow logs is a coverage
row, not a clean result.

## DNS query logs

If Route 53 Resolver query logging is on: first-seen domains per instance, a high rate of
`NXDOMAIN` from one instance, long or random-looking labels and heavy `TXT` volume.
