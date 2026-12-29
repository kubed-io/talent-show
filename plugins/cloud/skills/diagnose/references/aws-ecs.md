# A failed deployment on ECS

Read [the method](../SKILL.md#method) first. Which profile and region to name, and how to prove the account
before the first read: [aws](cloud:aws).

## First reads

```bash
# the deployment: which revision, since when, how many failed, what the service says
aws ecs describe-services --profile <name> --region <region> --cluster <c> --services <s> --query 'services[0].{desired:desiredCount,running:runningCount,grace:healthCheckGracePeriodSeconds,breaker:deploymentConfiguration.deploymentCircuitBreaker,deployments:deployments[].[status,taskDefinition,createdAt,failedTasks,rolloutState,rolloutStateReason],events:events[:15].[createdAt,message]}'

# the tasks that died, listed only with STOPPED and not for long
aws ecs list-tasks --profile <name> --region <region> --cluster <c> --service-name <s> --desired-status STOPPED --query 'taskArns[]' --output text
aws ecs describe-tasks --profile <name> --region <region> --cluster <c> --tasks <all of them> --query 'sort_by(tasks,&stoppedAt)[].[startedAt,stoppedAt,stopCode,stoppedReason,containers[].[name,exitCode,reason]]'

# what ran before, and the exact image of each deployment, gone tasks included
aws ecs list-service-deployments --profile <name> --region <region> --cluster <c> --service <s> --query 'serviceDeployments[].[createdAt,status,targetServiceRevisionArn]'
aws ecs describe-service-revisions --profile <name> --region <region> --service-revision-arns <those arns, 20 at most> --query 'serviceRevisions[].[createdAt,taskDefinition,containerImages[].[containerName,imageDigest]]'
```

Describe **every** stopped task. The one that names the cause can be one in ten.

What changed between revisions:

```bash
python3 scripts/taskdef-diff.py <family> --profile <name> --region <region>   # the last four active ones; or name them, <family>:85 <family>:87
```

The path is from this skill's folder. No such folder here? Save [the script](../scripts/taskdef-diff.py) first and
run that. It names every setting that changed, but gives an environment value only as a letter: same letter, same value.
`ecs describe-task-definition` by itself prints passwords: [how to read one](cloud:aws#on-every-call). A plain setting
whose value you need, such as a worker count, read by its name alone:
`--query "taskDefinition.containerDefinitions[].environment[?name=='WEB_CONCURRENCY'].value"`.

Did an older revision have the same difference? Then see how it ran, before you name that difference as the
cause or as part of the fix. Its dates are in the service deployments above:

```bash
aws cloudwatch get-metric-statistics --profile <name> --region <region> --namespace AWS/ECS --metric-name MemoryUtilization --dimensions Name=ClusterName,Value=<c> Name=ServiceName,Value=<s> --start-time <its first day> --end-time <its last> --period 86400 --statistics Maximum
```

## What a stopped task says

| You read | It means | Tell apart by |
|---|---|---|
| `Task failed ELB health checks` | The load balancer gave up. This is a result, not a cause | [Next section](#health-checks-fail) |
| Container `reason` `OutOfMemoryError` | The container was killed for memory | What filled it: the log lines before the kill |
| Exit code 137, no `reason` | Killed by SIGKILL. Either memory, or it ignored the stop signal for `stopTimeout` (30 s by default) | `MemoryUtilization`, **Maximum**; the average hides it behind the healthy tasks |
| `Essential container in task exited` | One container ended and took the task with it | That container's exit code and last lines; it may be a sidecar |
| `CannotPullContainerError` | Image, tag, right to pull, or no route to the registry | The text after it names which |
| `ResourceInitializationError` | Before the start: a secret, the log group or the network could not be reached | The execution role and the subnet's route, not the application |
| `stopCode` `UserInitiated`, `SpotInterruption` | Somebody stopped it, or the Spot capacity was taken back | Not the application. `cloudtrail lookup-events` for `StopTask` names who |
| No stopped task in the last hour, no running one | It was never placed | `events`: `was unable to place a task` gives the reason |

## Health checks fail

| Question | Read | Answer |
|---|---|---|
| Did it ever pass? | The first `200` for the health path in the task's log, against `startedAt` | Passed, then failed: it is not slow to start, and a longer grace period only delays the end. Look at what happened in between |
| | | Never passed, and the log shows it still starting: the grace period is too short |
| | | Never passed, and it was listening: path, port, status code or security group |
| How does it fail? | `elbv2 describe-target-health`, `TargetHealth.Reason` | `Target.Timeout`: busy, hung or blocked. `Target.ResponseCodeMismatch`: it answers, with the wrong code. `Target.FailedHealthChecks`: nothing listens or the answer is malformed |

## Logs around the first failure

```bash
aws logs filter-log-events --profile <name> --region <region> --log-group-name <g> --start-time <ms> --filter-pattern '?ERROR ?SIGKILL ?Exception' --max-items 20 --query 'events[].[timestamp,logStreamName,message]' --output text | cut -c1-300
# then what that task did just before
aws logs get-log-events --profile <name> --region <region> --log-group-name <g> --log-stream-name <stream> --end-time <ms of the first error> --limit 20 --query 'events[].message' --output text | tr '\t' '\n' | cut -c1-300
```

Check the pattern on a second task. What comes before every kill is a better suspect than what merely
changed in the same deployment. Don't save the lines to a file: they may hold secrets.

## A rollback that changed nothing

Both revisions name the same tag, and the tag moved. Pointing the service at the older task definition is a new
deployment, and ECS resolves the tag to a digest again: the new image. A rollback ECS makes by itself (circuit
breaker, alarm) goes back to the last successful **service revision** instead: compare digests before you say the
same of it.

1. Compare the digests in the service revisions above; the list goes back 90 days. Old and new with one digest:
   that is it. No digest there? Then `versionConsistency` may be off, and each task pulled what the tag meant when
   it started.
2. The digest to go back to is the one of the last **good** deployment there. Not the push before the last
   (`ecr describe-images`), which may never have been deployed, and not the one from the day the revision was
   registered.
3. Safest way back, for the person to take: a new revision that names that digest. Moving the tag back
   changes it for everything that pulls it.
4. An untagged image can be removed by a lifecycle rule: say so.

If they blame the database: did the old tasks work after the database changed? Compare the last success and
the first error with `rds describe-events --duration <minutes>`, which looks back one hour unless told.

## Still going?

With the circuit breaker off, ECS keeps retrying a failing deployment, and tasks that pass the check for a
while take live traffic between failures. Say it: it changes how soon the person must act.

## Where next

| You want | Go to |
|---|---|
| Scaling, networks, queues or databases behind the service | [services.md](cloud:aws/references/services.md) |
| A call you are not sure is safe | [read-calls.md](cloud:aws/references/read-calls.md) |
| The same on EKS | [kubernetes.md](kubernetes.md) |
| A task or image nobody recognises | [what an intruder starts, by event](cloud:security/aws/references/hunt-events.md) |
