# Read calls that are not safe

A name that starts with `get`, `list` or `describe` says that a call changes nothing. It does not say that
the answer is safe to print, or free.

| Kind | Calls | Rule |
|---|---|---|
| Return a secret, and that is their purpose | `secretsmanager get-secret-value`, `batch-get-secret-value`; `ssm get-parameter`, `get-parameters`, `get-parameters-by-path` and `get-parameter-history` with `--with-decryption`; `ec2 get-password-data`; `apigateway get-api-keys --include-values`; `ecr get-login-password`, `get-authorization-token`; `kms decrypt`; `configure export-credentials`; `sts assume-role`, `get-session-token` (a profile with `role_arn` assumes the role without printing its keys) | Never. Listing secrets and parameters by name is fine: `secretsmanager list-secrets`, `ssm describe-parameters` |
| Return secrets among other fields | `lambda list-functions`, `get-function`, `get-function-configuration`; `ecs describe-task-definition`; `batch describe-job-definitions`; `codebuild batch-get-projects`; `glue get-jobs`, `get-connections` (add `--hide-password`); `elasticbeanstalk describe-configuration-settings`; `amplify list-apps`; `ec2 describe-instance-attribute --attribute userData`, `describe-launch-template-versions`; `autoscaling describe-launch-configurations`; `cloudformation describe-stacks`, `get-template`; `ssm get-parameter` on a plain `String` | Take only the fields you need with `--query`. To test for secrets, take the variable **names**, never the values |
| Read data | `s3 cp`, `s3api get-object`, `dynamodb scan`, `sqs receive-message` | Only when the person names the object |
| Write or cost, despite the name | `iam generate-credential-report`, `generate-service-last-accessed-details`; `athena start-query-execution` (writes results to S3, bills per data scanned); `logs start-query` (bills per data scanned); `cloudtrail start-query` (bills); `ce get-*` (billed per request); `accessanalyzer start-resource-scan` | Ask first, unless the job plainly includes it |

An attacker makes the same calls to steal credentials, so making them can raise the same alarms.

## Safe forms

`--query` runs in the CLI, so what it leaves out never reaches your output. Piping the whole answer through
`jq` works too, as long as nothing prints it first.

| Need | Command |
|---|---|
| A task definition without its values | `aws ecs describe-task-definition --task-definition <family> --query 'taskDefinition.{revision:revision,cpu:cpu,memory:memory,taskRole:taskRoleArn,executionRole:executionRoleArn,containers:containerDefinitions[].{name:name,image:image,ports:portMappings,env:environment[].name,secrets:secrets}}'` |
| Functions without their values | The sweep in [aws](../SKILL.md#on-every-call) |
| Whether a variable is a plain value or a reference | In a task definition, `environment` holds plain values and `secrets` holds references. A name such as `DATABASE_URL` or `..._KEY` under `environment` is worth reporting by name |

Names and dates usually answer the question. A function last changed before a key was rotated still has the
old key, whatever the value is. If only the value can tell, say so and ask; don't fetch it to compare.

**Names can mislead by leaving something out.** ``keys(Environment.Variables || `{}`)`` turns a function whose
environment could not be decrypted into one with no variables. Ask for `Environment.Error` beside it.

## Where next

| You want to | Go to |
|---|---|
| Find the call for a kind of service | [services.md](services.md) |
| Get a role that cannot read objects or secrets at all | [access.md](access.md#a-role-that-can-only-read) |
| Judge secrets found in functions, tasks or user data | [compute.md](../../security/aws/references/compute.md) |
| Record a secret you came across during an audit | [evidence.md](../../security/references/evidence.md#secrets) |
