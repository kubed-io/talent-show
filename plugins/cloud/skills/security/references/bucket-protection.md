# Does this bucket need versioning, a lock, or nothing?

Versioning matters in an audit for one reason: **could an intruder, or an admin they have become, erase or overwrite
this for good?** Read what the bucket is for first: its tags, its keys, who writes to it. If you can't tell, ask;
a name alone misleads.

| It holds | It needs | Because |
|---|---|---|
| What users upload or the app creates, and has nowhere else | Versioning | It is the only copy |
| Terraform or other state | Versioning, always | One bad write breaks every later change |
| Files partners send | Versioning | Your proof of what arrived |
| Files that a database row or a job points at, or that are overwritten in place | Versioning | A delete breaks what refers to them |
| **Audit logs**: trail, flow, access, detector exports | **A retention lock** | Versioning alone falls to anyone who may delete versions |
| Build output, caches, intermediates | Nothing | Make them again |
| Operational logs, written once | Nothing, with a rule that expires them | Versioning keeps nothing new |
| Session data, short-lived secrets | Nothing | Old versions keep old credentials |
| What a cloud service made for itself | Nothing | The service owns it |
| Nothing, or nobody knows it | The owner to delete it | An exception costs more than a deletion |

With versioning, recommend a rule that expires old versions, 30 days for example, or the storage grows without end. For
a big bucket that is rewritten often, say what that costs.

## How to report it

| You see | Report |
|---|---|
| Logs that an admin, a pipeline or another account can delete or rewrite | High, under logging: whoever takes that role erases their tracks |
| A bucket from the versioning rows, without it and with no backup | Medium. High if a lead touched it, or a rule that deletes was added in the window |
| A bucket from the "nothing" rows | Fine as it is, with the reason. Don't drop it silently: the next scanner will flag it again |
| You can't tell what it holds | A question for the person |

## Where next

| You want to | Go to |
|---|---|
| The calls for S3, and what its lock really does | [data on AWS](../aws/references/data.md#s3) |
| See whether the log bucket is safe | [logging on AWS](../aws/references/logging.md) |
| Rate it | [severity.md](severity.md) |
