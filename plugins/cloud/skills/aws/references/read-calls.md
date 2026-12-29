# Read calls that are not safe

A name that starts with `get`, `list` or `describe` says that a call changes nothing. It does not say that
the answer is safe to print, or free.

| Kind | Calls | Rule |
|---|---|---|
| Return a secret, and that is their purpose | `secretsmanager get-secret-value`, `batch-get-secret-value`; `ssm get-parameter`, `get-parameters`, `get-parameters-by-path` and `get-parameter-history` with `--with-decryption`; `kms decrypt`; `configure export-credentials`, and `configure get` of a key, secret or token; `sts assume-role`, `assume-role-with-web-identity`, `assume-role-with-saml`, `get-session-token`, `get-federation-token` (a profile with `role_arn` assumes the role without printing its keys); `sso get-role-credentials`; `eks get-token`; `ecr get-login-password`, `get-authorization-token`; `codeartifact get-authorization-token`; `rds generate-db-auth-token`; `redshift get-cluster-credentials`, `redshift-serverless get-credentials`; `ec2 get-password-data`; `lightsail get-instance-access-details`, `download-default-key-pair`, `get-relational-database-master-user-password`; `apigateway get-api-keys --include-values`, `get-api-key --include-value`; `s3 presign` (a link that works for anyone who has it) | Never. Listing secrets and parameters by name is fine: `secretsmanager list-secrets`, `ssm describe-parameters` |
| Return secrets among other fields | `lambda list-functions`, `get-function`, `get-function-configuration`; `ecs describe-task-definition` (`environment`, and `logConfiguration.options`), `describe-tasks` (`overrides`); `logs filter-log-events`, `get-log-events`, `tail`; `batch describe-job-definitions`, `describe-jobs`; `codebuild batch-get-projects`, `batch-get-builds`; `codepipeline get-pipeline`; `glue get-jobs`, `get-connections` (add `--hide-password`); `apprunner describe-service`; `elasticbeanstalk describe-configuration-settings`; `amplify list-apps`; `lightsail get-container-services`; `sagemaker describe-training-job`; `ec2 describe-instance-attribute --attribute userData`, `describe-launch-template-versions`, `describe-vpn-connections`; `autoscaling describe-launch-configurations`; `cognito-idp describe-user-pool-client`; `cloudformation describe-stacks`, `get-template`; `ssm get-parameter` on a plain `String` | Take only the fields you need with `--query`. To test for secrets, take the variable **names**, never the values. For logs, filter for the error you are after, take few lines, and cut each one short |
| Read data | `s3 cp`, `s3api get-object`, `dynamodb scan` | Only when the person names the object |
| Write or cost, despite the name | `sqs receive-message` (hides the message from its consumers for a while, and can push it to the dead-letter queue: read `sqs get-queue-attributes` instead); `iam generate-credential-report`, `generate-service-last-accessed-details`; `athena start-query-execution` (writes results to S3, bills per data scanned); `logs start-query` (bills per data scanned); `cloudtrail start-query` (bills); `ce get-*` (billed per request: [the bill on AWS](cloud:cost/references/aws.md)); `cloudwatch get-metric-data` (always billed); `accessanalyzer start-resource-scan` | Ask first, unless the job plainly includes it |

An attacker makes the same calls to steal credentials, so making them can raise the same alarms.

## Without printing the values

- The forms for functions and task definitions are in [aws](../SKILL.md#on-every-call). `--query` runs in the
  CLI, so what it leaves out never reaches your output. Shape the same kind of query for the other calls.
- In a task definition, `environment` holds plain values and `secrets` holds references. A name such as
  `DATABASE_URL` or `..._KEY` under `environment` is worth reporting by name.
- Names and dates usually answer the question. A function whose variable holds the key itself, last changed
  before the rotation, still has the old key. If only the value can tell, say so and ask; don't fetch it to
  compare.
- A query can mislead by leaving something out. ``keys(Environment.Variables || `{}`)`` turns a function whose
  environment could not be decrypted into one with no variables. Ask for `Environment.Error` beside it.

A call that printed a secret and is not listed here gets a place in the table, with how you know.

## Where next

| You want to | Go to |
|---|---|
| Find the call for a kind of service | [services.md](services.md) |
| Get a role that cannot read objects or stored secrets | [access.md](access.md#a-role-that-can-only-read) |
| Judge secrets found in functions, tasks or user data | [compute](cloud:security/aws/references/compute.md) |
| Record a secret you came across during an audit | [evidence](cloud:security/references/evidence.md#secrets) |
