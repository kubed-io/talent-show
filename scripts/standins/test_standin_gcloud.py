"""The stand-in's --format, --filter and --flatten against the Cloud SDK's own library: same output, or an error.

Skipped where the SDK's library is not importable. It is in <sdk>/lib and <sdk>/lib/third_party: put both at the
end of sys.path, since the second has an old argparse. Only its formatting code is used, with an empty
configuration folder: no command, no login.
"""
import io
import os
import tempfile

import pytest

import standin_gcloud

os.environ["CLOUDSDK_CONFIG"] = tempfile.mkdtemp()
resource_printer = pytest.importorskip("googlecloudsdk.core.resource.resource_printer")
from googlecloudsdk.core.resource import resource_filter  # noqa: E402


def service(name, region, *env):
    return {"metadata": {"name": name, "labels": {"cloud.googleapis.com/location": region}, "generation": 3},
            "spec": {"template": {"spec": {"containers": [{"image": f"{region}-docker.pkg.dev/p/{name}:1", "env": list(env)}]}}},
            "status": {"url": f"https://{name}.example.com", "ready": True}}


DATA = [
    service("orders-api", "us-central1", {"name": "DB_HOST", "value": "10.20.0.9"}, {"name": "LOG", "value": "info"}),
    service("returns-api", "europe-west1", {"name": "DATABASE_URL", "value": "postgres://r:pw@10.20.0.5:5432/orders"}),
    service("billing", "us-central1", {"name": "URL", "valueFrom": {"secretKeyRef": {"name": "billing-url", "key": "latest"}}}),
    service("web", "us-central1"),
    service("near", "us-central1", {"name": "HOST", "value": "10.20.0.50"}),
    {"metadata": {"name": "bare"}, "count": 4},
]
ENV = "spec.template.spec.containers.env"
FILTERS = f"""
{ENV}.value~10.20.0.5
{ENV}.value:10.20.0.5
{ENV}.value~"10\\.20\\.0\\.5"
{ENV}[].value~10.20.0.5
spec.template.spec.containers[].env[].value:10.20.0.9
spec.template.spec.containers[0].env[0].value~orders
{ENV}.name=DB_HOST
{ENV}.name:DB*
{ENV}.name:*_HOST
{ENV}.name:DB*T
{ENV}.name:B_HOS
{ENV}.name=(DB_HOST,DATABASE_URL)
{ENV}.name:(DB_HOST OR LOG)
{ENV}.valueFrom.secretKeyRef.name:*
{ENV}:*
{ENV}.valueFrom:* OR spec.template.spec.volumes.secret:*
metadata.name=web
metadata.name!=web
metadata.name:api
metadata.name~^b
metadata.name!~^b
-metadata.name:api
NOT metadata.name:api
metadata.name:api AND status.ready=true
metadata.name=web OR metadata.name=bare
(metadata.name=web OR metadata.name=bare) AND status.url:*
metadata.name:api status.ready=true
metadata.name=web OR metadata.name=bare AND count=4
count>3
count<4
metadata.generation>=3
10.20.0.5
"DATABASE_URL"
"r:pw@10.20.0.5"
postgres://r:pw
"10.20.0.5" AND metadata.name:api
status.nothing=1
status.nothing!=1
metadata.labels."cloud.googleapis.com/location"=europe-west1
metadata.name=
""".strip().splitlines()
FORMATS = f"""
value(metadata.name)
value(metadata.name,status.url)
value(metadata.name, {ENV}.name)
value({ENV}[].name)
value(spec.template.spec.containers[0].env[].name.list())
value({ENV}.extract(name))
value({ENV}.extract(name).flatten())
value(spec.template.spec.containers[].env[].name.join(','))
value(status.url.basename())
value(metadata.labels)
value[separator="|"](metadata.name,status.url)
value(firstof(count,metadata.name))
value(metadata.name.len())
value({ENV}.name.list(separator=' '))
value(status.url.segment(2))
value(metadata.generation,status.ready)
value(metadata.name:label=N)
csv(metadata.name,status.url)
csv[no-heading](metadata.name,{ENV}.name)
csv(metadata.name:label=svc,metadata.labels)
table(metadata.name,status.url)
table(metadata.name:label=SERVICE,{ENV}.name)
table[no-heading](metadata.name)
table(metadata.name,metadata.generation:label="LAST ONE")
json
yaml
json(metadata.name,spec.template.spec.containers[].env[].name)
json({ENV}.name)
json(metadata.name,spec.template.spec.containers[0].env)
yaml(metadata.name,{ENV})
none
""".strip().splitlines()
LOCATION = "metadata.labels.'cloud.googleapis.com/location'"
FLATTENED = [f"{ENV}.value:10.20.0.5", f"{ENV}.value~10\\.20\\.0\\.5\\b", f"{ENV}.valueFrom:*",
             f"{ENV}.value:'10.20.0.5' OR {ENV}.valueFrom:*"]
MACHINES = [
    {"name": "reporting-1", "zone": "https://example.com/zones/us-central1-b", "metadata": {"items": [
        {"key": "startup-script", "value": "export PGHOST=10.20.0.5 PGPASSWORD=pw\n/run"}, {"key": "role", "value": "db"}]}},
    {"name": "idle", "zone": "https://example.com/zones/us-central1-a", "metadata": {"kind": "compute#metadata"}}]
FLATTENS = ["spec.template.spec.containers[]", "spec.template.spec.containers[].env[]"]


def outcome(work):
    try:
        return work()
    except Exception:
        return "an error"


def printed(data, form):
    out = io.StringIO()
    resource_printer.Print(data, form, out=out)
    return "\n".join(line.rstrip() for line in out.getvalue().rstrip("\n").split("\n"))


def rendered(data, form):
    return "\n".join(line.rstrip() for line in standin_gcloud.render(data, form, True).rstrip("\n").split("\n"))


@pytest.mark.parametrize("expression", FILTERS)
def test_filter_picks_what_the_sdk_picks(expression):
    real, ours = resource_filter.Compile, standin_gcloud.Filter
    expected = outcome(lambda: [d["metadata"]["name"] for d in DATA if real(expression).Evaluate(d)])
    assert outcome(lambda: [d["metadata"]["name"] for d in DATA if ours(expression).test(d)]) in (expected, "an error")


@pytest.mark.parametrize("form", FORMATS)
def test_format_prints_what_the_sdk_prints(form):
    assert outcome(lambda: rendered(DATA, form)) in (outcome(lambda: printed(DATA, form)), "an error")


def flattened(data, key):
    display_taps = pytest.importorskip("googlecloudsdk.calliope.display_taps")
    from googlecloudsdk.core.resource import resource_lex
    from googlecloudsdk.core.util import peek_iterable
    rows, done = iter(data), []
    for part in resource_lex.Lexer(key).Key():
        if part is None:
            rows = peek_iterable.Tapper(rows, display_taps.Flattener(list(done)))
        else:
            done.append(part)
    return list(rows)


@pytest.mark.parametrize("key", FLATTENS)
def test_flatten_gives_the_rows_the_sdk_gives(key):
    form = f"value(metadata.name,{ENV})"
    assert rendered(standin_gcloud.flatten(DATA, key), form) == printed(flattened(DATA, key), form)


@pytest.mark.parametrize("data, key, expression, form", [
    *((DATA, FLATTENS[1], e, f"value(metadata.name,{LOCATION},{ENV}.name,{ENV}.valueFrom.secretKeyRef.name)") for e in FLATTENED),
    (MACHINES, "metadata.items[]", "metadata.items.value:10.20.0.5", "value(name,zone.basename(),metadata.items.key)")])
def test_flatten_comes_before_the_filter(data, key, expression, form):
    real, ours = resource_filter.Compile(expression), standin_gcloud.Filter(expression)
    expected = printed([r for r in flattened(data, key) if real.Evaluate(r)], form)
    assert expected and rendered([r for r in standin_gcloud.flatten(data, key) if ours.test(r)], form) == expected
