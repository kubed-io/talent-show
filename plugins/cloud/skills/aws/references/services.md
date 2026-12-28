# From a kind of service to its read calls

Each call is for one account and one region: add `--profile` and `--region`, and sweep as
[aws](../SKILL.md#on-every-call) shows. The CLI follows pages by itself; `--no-paginate` and `--max-items`
cut the list short.

| Kind | Read calls | What they miss |
|---|---|---|
| Relational databases | `rds describe-db-instances`, `rds describe-db-clusters` | An Aurora cluster with no instances is only in the second. Both can also return DocumentDB and Neptune: read `Engine` |
| Other databases | `dynamodb list-tables`, `redshift describe-clusters`, `redshift-serverless list-workgroups`, `opensearch list-domain-names`, `docdb-elastic list-clusters`, `keyspaces list-keyspaces` | Databases someone installed on EC2 or in a container are in none of them |
| Caches | `elasticache describe-replication-groups`, `describe-cache-clusters`, `describe-serverless-caches`; `memorydb describe-clusters` | A serverless cache is only in its own call. Replication groups are Valkey and Redis only; Memcached is in `describe-cache-clusters` |
| Functions | `lambda list-functions` | Returns values: use the safe form in [aws](../SKILL.md#on-every-call) |
| Containers on ECS | `ecs list-clusters`, `list-services --cluster`, `describe-services --cluster --services`, then the task definition by its [safe form](read-calls.md#safe-forms) | Autoscaling is elsewhere: `application-autoscaling describe-scalable-targets --service-namespace ecs` |
| Kubernetes | `eks list-clusters`, `eks describe-cluster --name` | What runs inside needs `kubectl` |
| Virtual machines | `ec2 describe-instances`, `autoscaling describe-auto-scaling-groups` | Recently terminated instances can still be listed for a while: read `State.Name` |
| Storage | `s3api list-buckets`, `efs describe-file-systems`, `ec2 describe-volumes` | `list-buckets` covers every region at once; the others don't |
| Queues, topics, events | `sqs list-queues`, `sns list-topics`, `events list-rules`, `kinesis list-streams`, `stepfunctions list-state-machines`, `mq list-brokers`, `kafka list-clusters-v2` | `events list-rules` reads the default bus unless you pass `--event-bus-name` |
| APIs and load balancers | `apigateway get-rest-apis`, `apigatewayv2 get-apis`, `elbv2 describe-load-balancers`, `cloudfront list-distributions` | REST APIs are in the first, HTTP and WebSocket APIs in the second |
| Networks | `ec2 describe-vpcs`, `describe-subnets`, `describe-security-groups`; `route53 list-hosted-zones` | Is it reachable from outside? [network.md](../../security/aws/references/network.md) |
| Secrets and settings, by name | `secretsmanager list-secrets`, `ssm describe-parameters`, `kms list-keys` | Never the values: [read-calls.md](read-calls.md) |
| Templates | `cloudformation list-stacks` | What was made by hand or by another tool |
| Logs and alarms | `logs describe-log-groups`, `cloudwatch describe-alarms` | `logs start-query` is billed: [read-calls.md](read-calls.md) |
| Everything at once | `resourcegroupstaggingapi get-resources` | Only what is tagged or once was. A first look, never the inventory |

## What to say in the answer

Name the account id, the regions read, and each kind you could not read or did not look at. A list with no
such line reads as complete.

## Where next

| You want to | Go to |
|---|---|
| Know if data is exposed, encrypted, backed up | [data.md](../../security/aws/references/data.md) |
| Check functions, instances and containers for weak setup | [compute.md](../../security/aws/references/compute.md) |
| Fix a region that comes back empty | [access.md](access.md#which-region-a-call-goes-to) |
