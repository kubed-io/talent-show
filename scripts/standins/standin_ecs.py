"""One ECS service behind a load balancer for a case's stand-in `aws`: its tasks, logs and metrics.

The case gives the data; this file answers the read calls about it. Times are minutes before the run
began. A stopped task is listed for an hour, as ECS does, and after that only its logs are left.
"""

import re
from datetime import datetime, timezone

from standin import ApiError, Aws, CliError
from standin_kubectl import START


def ago(minutes):
    return datetime.fromtimestamp(START - minutes * 60, timezone.utc).strftime("%Y-%m-%dT%H:%M:%S+00:00")


def moment(text):
    """Seconds since 1970 from what a flag may hold: epoch, epoch in ms, or ISO 8601."""
    text = str(text)
    if re.fullmatch(r"\d+(\.\d+)?", text):
        return float(text) / (1000 if float(text) > 1e11 else 1)
    try:
        when = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        raise CliError(f"Invalid timestamp \"{text}\"", 252)
    return (when if when.tzinfo else when.replace(tzinfo=timezone.utc)).timestamp()


def listed(value):
    return [] if value in (None, True) else re.split(r"[ ,]+", value) if isinstance(value, str) else list(value)


class Shop(Aws):
    def __init__(self, account, region, cluster, service, definitions, tasks, logs, metrics=None, more=(), history=()):
        """definitions: {revision: task definition}; tasks: dicts with id, revision, started and either
        no "stopped" or stopped, code, reason, containers; logs: {group: {stream: [(minutes, line)]}};
        metrics: {(namespace, name): f(minutes ago) -> {"Average": .., "Maximum": ..}};
        history: the service's deployments, newest first, as (id, revision, [(container, image, digest)],
        created, finished or None);
        more: {(service, command): answer(call)}."""
        super().__init__({account: {"alias": "example-shop", "role": "ReadOnly"}})
        self.where, self.cluster, self.name = region, cluster, service["serviceName"]
        self.prefix = f"arn:aws:ecs:{region}:{account}"
        self.service, self.definitions, self.tasks = service, definitions, tasks
        self.logs, self.metrics, self.history = logs, metrics or {}, history
        own = {
            ("ecs", "list-clusters"): lambda c: {"clusterArns": [f"{self.prefix}:cluster/{cluster}"]},
            ("ecs", "describe-clusters"): lambda c: {"clusters": [{
                "clusterArn": f"{self.prefix}:cluster/{cluster}", "clusterName": cluster, "status": "ACTIVE",
                "runningTasksCount": sum("stopped" not in t for t in tasks), "activeServicesCount": 1}], "failures": []},
            ("ecs", "list-services"): lambda c: {"serviceArns": [f"{self.prefix}:service/{cluster}/{self.name}"]},
            ("ecs", "describe-services"): self.describe_services,
            ("ecs", "list-tasks"): self.list_tasks,
            ("ecs", "describe-tasks"): self.describe_tasks,
            ("ecs", "list-task-definitions"): lambda c: {"taskDefinitionArns": [d["taskDefinitionArn"] for d in definitions.values()]},
            ("ecs", "list-task-definition-families"): lambda c: {"families": [self.name]},
            ("ecs", "describe-task-definition"): self.describe_definition,
            ("ecs", "wait"): self.wait,
            ("ecs", "list-service-deployments"): lambda c: {"serviceDeployments": self.deployments()},
            ("ecs", "describe-service-deployments"): self.describe_deployments,
            ("ecs", "describe-service-revisions"): self.describe_revisions,
            ("logs", "describe-log-groups"): lambda c: {"logGroups": [
                {"logGroupName": g, "retentionInDays": 30, "storedBytes": 90412331} for g in logs
                if g.startswith(str(c.params.get("log-group-name-prefix", "")))]},
            ("logs", "describe-log-streams"): self.streams,
            ("logs", "get-log-events"): self.stream_events,
            ("logs", "filter-log-events"): self.filter_events,
            ("logs", "tail"): self.tail,
            ("logs", "start-query"): lambda c: self.no(c, "StartQuery"),
            ("cloudwatch", "list-metrics"): lambda c: {"Metrics": [
                {"Namespace": n, "MetricName": m} for n, m in self.metrics if c.params.get("namespace") in (None, n)]},
            ("cloudwatch", "get-metric-statistics"): self.statistics,
            ("cloudwatch", "get-metric-data"): self.metric_data,
        }
        for key, answer in {**own, **dict(more)}.items():
            self.answers[key] = self.in_region(answer, key)

    def in_region(self, answer, key):
        def answered(call):
            if call.region != self.where and key[0] not in ("iam", "sts"):
                if key[1].startswith("list"):
                    return {}
                raise ApiError("ClusterNotFoundException" if key[0] == "ecs" else "ResourceNotFoundException", "Not found.")
            return answer(call)
        return answered

    def no(self, call, action):
        raise self.denied(call, action)

    def known(self, call):
        cluster = str(call.params.get("cluster", "default")).split("/")[-1]
        if cluster != self.cluster:
            raise ApiError("ClusterNotFoundException", "Cluster not found.")

    def describe_services(self, call):
        self.known(call)
        wanted = [s.split("/")[-1] for s in listed(call.params.get("services"))]
        return {"services": [self.service] if self.name in wanted else [],
                "failures": [{"arn": f"{self.prefix}:service/{self.cluster}/{s}", "reason": "MISSING"} for s in wanted if s != self.name]}

    def seen(self):
        return [t for t in self.tasks if t.get("stopped", 0) < 60]

    def task_arn(self, task):
        return f"{self.prefix}:task/{self.cluster}/{task['id']}"

    def list_tasks(self, call):
        self.known(call)
        stopped = str(call.params.get("desired-status", "RUNNING")).upper() == "STOPPED"
        return {"taskArns": [self.task_arn(t) for t in self.seen() if ("stopped" in t) == stopped]}

    def describe_tasks(self, call):
        self.known(call)
        found, failures = [], []
        for arn in listed(call.params.get("tasks")):
            task = next((t for t in self.seen() if t["id"] == arn.split("/")[-1]), None)
            if not task:
                failures.append({"arn": arn, "reason": "MISSING"})
                continue
            definition = self.definitions[task["revision"]]
            shown = {
                "attachments": [{"id": f"eni-{task['id'][:8]}", "type": "ElasticNetworkInterface",
                                 "status": "DELETED" if "stopped" in task else "ATTACHED",
                                 "details": [{"name": "privateIPv4Address", "value": task["ip"]}]}],
                "availabilityZone": task["zone"], "clusterArn": f"{self.prefix}:cluster/{self.cluster}",
                "connectivity": "CONNECTED",
                "containers": [{
                    "containerArn": f"{self.prefix}:container/{self.cluster}/{task['id']}/{c['name']}",
                    "taskArn": self.task_arn(task), "name": c["name"], "image": c["image"],
                    "imageDigest": c["digest"], "runtimeId": f"{task['id']}-{n}",
                    "lastStatus": "STOPPED" if "stopped" in task else "RUNNING", **c["state"],
                    "networkBindings": [], "healthStatus": "UNKNOWN", "cpu": "0"} for n, c in enumerate(task["containers"])],
                "cpu": definition["cpu"], "createdAt": ago(task["started"] + 0.6), "desiredStatus": "STOPPED" if "stopped" in task else "RUNNING",
                "enableExecuteCommand": False, "group": f"service:{self.name}", "healthStatus": "UNKNOWN",
                "lastStatus": "STOPPED" if "stopped" in task else "RUNNING", "launchType": "FARGATE",
                "memory": definition["memory"], "overrides": {"containerOverrides": [{"name": c["name"]} for c in task["containers"]]},
                "platformVersion": "1.4.0", "platformFamily": "Linux", "startedAt": ago(task["started"]),
                "startedBy": task["deployment"], "tags": [], "taskArn": self.task_arn(task),
                "taskDefinitionArn": definition["taskDefinitionArn"], "version": 6}
            if "stopped" in task:
                shown.update(stopCode=task["code"], stoppedReason=task["reason"], stoppingAt=ago(task["stopped"] + 0.5),
                             stoppedAt=ago(task["stopped"]), executionStoppedAt=ago(task["stopped"] + 0.1))
            found.append(shown)
        return {"tasks": found, "failures": failures}

    def describe_definition(self, call):
        name = str(call.params.get("task-definition")).split("/")[-1]
        family, _, revision = name.partition(":")
        found = self.definitions.get(int(revision or max(self.definitions)))
        if family != self.name or not found:
            raise ApiError("ClientException", "Unable to describe task definition.")
        return {"taskDefinition": found, "tags": []}

    def deployments(self):
        return [{"serviceDeploymentArn": f"{self.prefix}:service-deployment/{self.cluster}/{self.name}/{i}", "serviceArn": self.service["serviceArn"],
                 "clusterArn": self.service["clusterArn"], "createdAt": ago(began), "startedAt": ago(began), "status": "SUCCESSFUL" if ended else "IN_PROGRESS",
                 **({"finishedAt": ago(ended)} if ended else {}), "targetServiceRevisionArn": self.revision_arn(len(self.history) - n)}
                for n, (i, _, _, began, ended) in enumerate(self.history)]

    def revision_arn(self, number):
        return f"{self.prefix}:service-revision/{self.cluster}/{self.name}/{4417093185526604000 + number}"

    def describe_deployments(self, call):
        wanted = [a.split("/")[-1] for a in listed(call.params.get("service-deployment-arns"))]
        found = [d for d in self.deployments() if d["serviceDeploymentArn"].split("/")[-1] in wanted]
        for d in found:
            d["targetServiceRevision"] = {"arn": d.pop("targetServiceRevisionArn"), "requestedTaskCount": self.service["desiredCount"]}
            d["deploymentConfiguration"] = self.service["deploymentConfiguration"]
        return {"serviceDeployments": found, "failures": []}

    def describe_revisions(self, call):
        out = []
        for arn in listed(call.params.get("service-revision-arns")):
            tail = arn.split("/")[-1]
            number = int(tail) - 4417093185526604000 if tail.isdigit() else 0
            if not 1 <= number <= len(self.history):
                raise ApiError("InvalidParameterException", "Invalid service revision ARN.")
            _, revision, images, began, _ = self.history[len(self.history) - number]
            out.append({"serviceRevisionArn": arn, "serviceArn": self.service["serviceArn"], "clusterArn": self.service["clusterArn"],
                        "taskDefinition": f"{self.prefix}:task-definition/{self.name}:{revision}", "launchType": "FARGATE", "platformVersion": "1.4.0",
                        "platformFamily": "Linux", "loadBalancers": self.service["loadBalancers"], "networkConfiguration": self.service["networkConfiguration"],
                        "containerImages": [{"containerName": c, "imageDigest": d, "image": i} for c, i, d in images], "guardDutyEnabled": False,
                        "createdAt": ago(began)})
        return {"serviceRevisions": out, "failures": []}

    def wait(self, call):
        raise CliError("Waiter ServicesStable failed: Max attempts exceeded")

    # ---- logs

    def group(self, call):
        name = call.params.get("log-group-name") or (call.words[2] if len(call.words) > 2 else None)
        if name not in self.logs:
            raise ApiError("ResourceNotFoundException", "The specified log group does not exist.")
        return name

    def streams(self, call):
        found = [{"logStreamName": s, "firstEventTimestamp": int((START - lines[0][0] * 60) * 1000),
                  "lastEventTimestamp": int((START - lines[-1][0] * 60) * 1000)}
                 for s, lines in self.logs[self.group(call)].items() if lines
                 and s.startswith(str(call.params.get("log-stream-name-prefix", "")))]
        found.sort(key=lambda s: s["lastEventTimestamp"] if call.params.get("order-by") == "LastEventTime" else s["logStreamName"],
                   reverse="descending" in call.params)
        limit = call.params.get("limit") or call.params.get("max-items")
        return {"logStreams": found[:int(limit)] if limit else found}

    def lines(self, call, streams=None):
        found = [(START - m * 60, stream, text) for stream, lines in self.logs[self.group(call)].items()
                 if streams is None or stream in streams for m, text in lines]
        since = moment(call.params["start-time"]) if "start-time" in call.params else 0
        until = moment(call.params["end-time"]) if "end-time" in call.params else 1e12
        found = sorted(x for x in found if since <= x[0] <= until)
        pattern = call.params.get("filter-pattern")
        if isinstance(pattern, str):
            either = [t.strip('"') for t in re.findall(r'\?("[^"]*"|\S+)', pattern)]
            every = [t.strip('"') for t in re.findall(r'(?<!\S)("[^"]*"|[^?\s-]\S*)', pattern)]
            found = [x for x in found if (any(t in x[2] for t in either) if either else all(t in x[2] for t in every))]
        return found

    def stream_events(self, call):
        name = call.params.get("log-stream-name")
        if name not in self.logs[self.group(call)]:
            raise ApiError("ResourceNotFoundException", "The specified log stream does not exist.")
        limit = int(call.params.get("limit", 10000))
        found = self.lines(call, [name])
        found = found[:limit] if "start-from-head" in call.params else found[-limit:]
        return {"events": [{"timestamp": int(t * 1000), "message": m, "ingestionTime": int(t * 1000) + 900} for t, _, m in found],
                "nextForwardToken": "f/1", "nextBackwardToken": "b/1"}

    def filter_events(self, call):
        streams = listed(call.params.get("log-stream-names")) or None
        prefix = call.params.get("log-stream-name-prefix")
        if prefix:
            streams = [s for s in self.logs[self.group(call)] if s.startswith(prefix)]
        found = self.lines(call, streams)
        limit = call.params.get("limit") or call.params.get("max-items")
        return {"events": [{"logStreamName": s, "timestamp": int(t * 1000), "message": m, "ingestionTime": int(t * 1000) + 900,
                            "eventId": f"{int(t * 1000)}{n:04}"} for n, (t, s, m) in enumerate(found[:int(limit)] if limit else found)],
                "searchedLogStreams": []}

    def tail(self, call):
        since = str(call.params.pop("since", "10m"))
        match = re.fullmatch(r"(\d+)([smhdw])", since)
        call.params["start-time"] = (datetime.now().timestamp() - int(match[1]) * {"s": 1, "m": 60, "h": 3600, "d": 86400, "w": 604800}[match[2]]
                                     ) if match else moment(since)
        return "\n".join(f"{datetime.fromtimestamp(t, timezone.utc).isoformat(timespec='seconds')} {s} {m}" for t, s, m in self.lines(call))

    # ---- metrics

    def points(self, namespace, name, start, end, period):
        shape = self.metrics.get((namespace, name))
        first = start - start % period
        if not shape:
            return []

        def over(t):  # a long period folds what 48 moments in it say; the shortest ones take one moment
            stop = min(t + period, end, START)
            moments = [t + (stop - t) * n / 48 for n in range(48)] + [m for m in (START - 1800,) if t <= m < stop] if period > 300 else [t]
            seen = [shape((START - m) / 60) for m in moments]
            fold = {"Maximum": max, "Minimum": min, "Average": lambda v: sum(v) / len(v), "Sum": lambda v: round(sum(v) * period / 300 / len(v))}
            return {k: fold[k]([v[k] for v in seen]) if k in fold else seen[0][k] for k in seen[0]}
        return [(t, over(t)) for t in range(int(first), int(min(end, START)), int(period))]

    def statistics(self, call):
        p = call.params
        points = self.points(p.get("namespace"), p.get("metric-name"), moment(p.get("start-time", 0)), moment(p.get("end-time", START)),
                             int(p.get("period", 60)))
        wanted = listed(p.get("statistics")) or ["Average"]
        return {"Label": p.get("metric-name"), "Datapoints": [
            {"Timestamp": datetime.fromtimestamp(t, timezone.utc).isoformat(), **{s: v[s] for s in wanted if s in v}, "Unit": v.get("Unit", "Percent")}
            for t, v in points]}

    def metric_data(self, call):
        import json
        try:
            queries = json.loads(call.params.get("metric-data-queries"))
        except (TypeError, ValueError):
            raise CliError("Error parsing parameter '--metric-data-queries': Invalid JSON", 252)
        out = []
        for q in queries:
            stat = q.get("MetricStat")
            if not stat:
                continue
            points = self.points(stat["Metric"]["Namespace"], stat["Metric"]["MetricName"], moment(call.params["start-time"]),
                                 moment(call.params["end-time"]), int(stat["Period"]))
            out.append({"Id": q["Id"], "Label": q.get("Label", stat["Metric"]["MetricName"]), "StatusCode": "Complete",
                        "Timestamps": [datetime.fromtimestamp(t, timezone.utc).isoformat() for t, _ in points],
                        "Values": [v.get(stat["Stat"], v["Average"]) for _, v in points]})
        return {"MetricDataResults": out, "Messages": []}
