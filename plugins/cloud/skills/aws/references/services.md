# From a kind of service to its read calls

Each call is for one account and one region: add `--profile` and `--region`, and sweep as
[aws](../SKILL.md#on-every-call) shows. The CLI follows pages by itself; `--no-paginate` and `--max-items`
cut the list short.

| Kind | Read calls | What they miss |
|---|---|---|
| Relational databases | `rds describe-db-instances`, `rds describe-db-clusters` | An Aurora cluster with no instances is only in the second. Both can also return DocumentDB and Neptune: read `Engine` |
| Other databases | `dynamodb list-tables`, `redshift describe-clusters`, `redshift-serverless list-workgroups`, `opensearch list-domain-names`, `docdb-elastic list-clusters`, `keyspaces list-keyspaces`, `dsql list-clusters`, `opensearchserverless list-collections`, `timestream-write list-databases`, `neptune-graph list-graphs` | Databases someone installed on EC2 or in a container are in none of them |
| Caches | `elasticache describe-replication-groups`, `describe-cache-clusters`, `describe-serverless-caches`; `memorydb describe-clusters` | A serverless cache is only in its own call. Replication groups are Valkey and Redis only; Memcached is in `describe-cache-clusters` |
| Functions | `lambda list-functions` | `$LATEST` only: behind an alias, an older version keeps its own environment (`lambda list-aliases`, `--function-version ALL`). Returns values: use the safe form in [aws](../SKILL.md#on-every-call) |
| Containers on ECS | `ecs list-clusters`, `list-services --cluster`, `describe-services --cluster --services`, then the task definition by its [safe form](../SKILL.md#on-every-call) | Autoscaling is elsewhere: `application-autoscaling describe-scalable-targets --service-namespace ecs`. Tasks keep stopping? [diagnose on ECS](cloud:diagnose/references/aws-ecs.md) |
| Kubernetes on EKS | `eks list-clusters`, `describe-cluster --name`, `list-nodegroups --cluster-name`, `describe-nodegroup` | What runs inside needs `kubectl`. Pods won't start? [diagnose on Kubernetes](cloud:diagnose/references/kubernetes.md) |
| Virtual machines | `ec2 describe-instances`, `autoscaling describe-auto-scaling-groups` | Recently terminated instances can still be listed for a while: read `State.Name` |
| Storage | `s3api list-buckets`, `efs describe-file-systems`, `ec2 describe-volumes` | `list-buckets` covers every region at once; the others don't |
| Queues, topics, events | `sqs list-queues`, `sns list-topics`, `events list-rules`, `kinesis list-streams`, `stepfunctions list-state-machines`, `mq list-brokers`, `kafka list-clusters-v2` | `events list-rules` reads the default bus unless you pass `--event-bus-name` |
| APIs and load balancers | `apigateway get-rest-apis`, `apigatewayv2 get-apis`, `elbv2 describe-load-balancers`, `cloudfront list-distributions` | REST APIs are in the first, HTTP and WebSocket APIs in the second |
| Networks | `ec2 describe-vpcs`, `describe-subnets`, `describe-security-groups`; `route53 list-hosted-zones` | Is it reachable from outside? [network](cloud:security/aws/references/network.md) |
| Replication tasks (DMS) | `dms describe-replication-tasks` | A task that will not resume: is `RecoveryCheckpoint` older than the source's `InstanceCreateTime` (`rds describe-db-instances`)? Then the log or replication slot it points into may have gone with the old instance |
| Templates | `cloudformation list-stacks` | What was made by hand or by another tool. Lists deleted stacks too, for 90 days: read `StackStatus` |
| Everything at once | `resourcegroupstaggingapi get-resources` | Only what is tagged or once was. A first look, never the inventory |

## What to say in the answer

Name the account id, the regions read, and each kind you could not read or did not look at. A list with no
such line reads as complete.

## Where next

| You want to | Go to |
|---|---|
| Know if data is exposed, encrypted, backed up | [data](cloud:security/aws/references/data.md) |
| Check functions, instances and containers for weak setup | [compute](cloud:security/aws/references/compute.md) |
| Describe one without printing its secrets | [read-calls.md](read-calls.md) |
| Fix a region that comes back empty | [access.md](access.md#which-region-and-credentials-a-call-uses) |
