"""The stand-in's --query against jmespath, the library the real aws CLI uses: same answer, or an error from both.

Skipped where jmespath is not installed. The CLI's own copy will do: put its site-packages on PYTHONPATH.
"""
import pytest

import standin

jmespath = pytest.importorskip("jmespath")

DATA = {
    "Functions": [
        {"FunctionName": "a", "LastModified": "2026-01-02", "MemorySize": 128, "Tags": ["x", "y"],
         "Environment": {"Variables": {"K_API": "1", "Z": "2"}}},
        {"FunctionName": "b", "LastModified": "2026-12-02", "MemorySize": 512, "Tags": [],
         "Environment": {"Error": {"ErrorCode": "E"}}},
        {"FunctionName": "c", "LastModified": "2025-12-02", "MemorySize": 256}],
    "R": [{"I": [{"n": 1}, {"n": 2}]}, {"I": [{"n": 3}]}], "s": "str", "e": [], "two words": 5,
}
EXPRESSIONS = """
Functions[].FunctionName
Functions[*].[FunctionName,LastModified]
Functions[].{n:FunctionName,k:Environment.Variables}
Functions[?Environment.Variables].{n:FunctionName,k:keys(Environment.Variables)}
Functions[].{n:FunctionName,k:keys(Environment.Variables)}
Functions[].{n:FunctionName,k:keys(Environment.Variables || `{}`)}
Functions[].{n:FunctionName,k:Environment.Variables && keys(Environment.Variables),e:Environment.Error.ErrorCode}
Functions[].[FunctionName,Environment.Variables && join(',',keys(Environment.Variables))]
Functions[?LastModified<'2026-06-01'].FunctionName
Functions[?LastModified<`2026-06-01`].FunctionName
Functions[?contains(keys(Environment.Variables || `{}`), 'K_API')].[FunctionName]
Functions[?contains(FunctionName,'a') || MemorySize>`200`].FunctionName
length(Functions)
sort_by(Functions,&LastModified)[].FunctionName
sort_by(Functions,&LastModified)[-1].FunctionName
Functions[0]
Functions[0].Tags[1]
Functions[-1].FunctionName
Functions[:2].FunctionName
Functions[::2].FunctionName
R[].I[].n
R[*].I[*].n
R[].I[?n>`1`].n
R[*].I[0].n
*
Functions[0].*
Functions[].Tags[]
Functions[].Tags
e
e[].x
nothing
nothing[].x
"two words"
join(',',Functions[].FunctionName)
Functions[?!Environment].FunctionName
Functions[?Environment.Error].{n:FunctionName,c:Environment.Error.ErrorCode}
Functions[?MemorySize==`128`]|[0].FunctionName
max_by(Functions,&MemorySize).FunctionName
Functions[].Environment.Variables.keys(@)
Functions[].Environment.Variables.K_API
Functions[?starts_with(FunctionName,'a')&&MemorySize==`128`].FunctionName
to_string(Functions[0].MemorySize)
Functions[].[FunctionName,Environment.Variables.K_API||'none']
map(&FunctionName,Functions)
Functions[].Environment.Variables[]
Functions[].not_null(Nope,FunctionName)
{a:s,b:length(e)}
Functions[?Environment.Variables!=null].FunctionName
Functions[?Environment.Variables!=`null`].FunctionName
(Functions)[0].FunctionName
Functions[*].Environment.Variables.[K_API,Z]
Functions[]|[].FunctionName
keys(s)
bad((
Functions[?FunctionName=="a"].FunctionName
values(Functions[0].Environment.Variables)
""".strip().splitlines()


def outcome(search):
    try:
        return search()
    except Exception:
        return "an error"


@pytest.mark.parametrize("expression", EXPRESSIONS)
def test_query_answers_as_the_real_library_does(expression):
    assert outcome(lambda: standin.query(expression, DATA)) == outcome(lambda: jmespath.search(expression, DATA))
