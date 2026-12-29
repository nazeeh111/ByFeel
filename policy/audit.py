"""Independent exhaustive verifier using sets of possible action windows.

No Blood compiler or third-party modules are needed. Enumerate literal
opening and closing pairs and split by simulated human answers. In
particular, the solver is not given the planner's state recurrence.
"""
from collections import defaultdict
from functools import lru_cache
from hashlib import sha256
from itertools import combinations, combinations_with_replacement
from pathlib import Path
import json

def answer(i, a, b):
    return 0 if i<a else 1 if i<b else 2

def interval(n):
    return tuple(combinations_with_replacement(range(n+1),2))

def ambiguity(worlds):
    return max(max(z)-min(z) for z in zip(*worlds))

def check():
    record=json.loads(Path('reports/windows.json').read_text())
    for p,d in record['digests'].items():
        assert sha256(Path(p).read_bytes()).hexdigest()==d,p
    js=Path('app/window-table.mjs').read_text()
    stored=json.loads(js.split('export const windowGuide=')[1])
    lines=[]
    calls=0
    for allowance in (0,1):
        rows={}
        for n in range(13):
            @lru_cache(None)
            def solve(worlds,k,found):
                nonlocal calls
                calls+=1
                if k==0 or len(worlds)==1:
                    if not found and any(a<b for a,b in worlds):return None
                    if ambiguity(worlds)>allowance:return None
                    return (-int(len(worlds)==1),len(worlds)**2,0,-1)
                best=None
                for j in range(n):
                    parts=defaultdict(list)
                    for a,b in worlds:parts[answer(j,a,b)].append((a,b))
                    if len(parts)==1:continue
                    children=[solve(tuple(m),k-1,found or v==1) for v,m in parts.items()]
                    if None in children:continue
                    hits,mass,effort,_=map(sum,zip(*children))
                    option=(hits,mass,len(worlds)+effort,j)
                    if best is None or option<best:best=option
                return best

            def collect(k,s,cases,positive=None):
                val=solve(cases,k,positive is not None)
                if val is None:
                    row=(99,0,0,0)
                else:
                    neg,mass,cost,at=val
                    code=at+1 if positive is None or at<positive else 13+at-positive
                    row=(code,-neg,mass,cost)
                rows[k,s]=row
                if s<=12:
                    assert list(record['summaries'][allowance][k][s].values())==list(row)
            full=interval(n)
            for k in range(8):
                collect(k,n,full)
                for j in range(n):
                    known=tuple(p for p in full if answer(j,*p)==1)
                    collect(k,13+13*j+n-j-1,known,j)
            solve.cache_clear()
        for k in range(8):
            for s in range(182):
                value=rows.get((k,s),(99,0,0,0))
                if allowance==1 and k<=5:
                    assert value[0]==stored[k][s],(k,s,value,stored[k][s])
                lines.append(' '.join(map(str,(allowance,k,s,*value)))+'\n')
    calculated=sha256(''.join(lines).encode()).hexdigest()
    assert calculated==record['tableSHA256']
    return calculated,calls

def fixed(positions):
    groups=defaultdict(list)
    observed=0
    for a,b in interval(12):
        label=tuple(answer(i,a,b) for i in positions)
        groups[label].append((a,b))
        observed+=int(1 in label)
    return observed,sum(len(g)==1 for g in groups.values()),max(ambiguity(g) for g in groups.values())

if __name__=='__main__':
    digest,calls=check()
    rows=[fixed(c) for c in combinations(range(12),5)]
    observed,exact,worst=zip(*rows)
    result=dict(rows=2912,sha256=digest,explicitSubproblems=calls,combinations=len(rows),
                bestFixedHits=max(observed),bestFixedExact=max(exact),bestFixedWorstSpan=min(worst))
    print(result)
    p=Path('reports/window-audit.json')
    text=json.dumps(result,indent=2)+'\n'
    if p.exists():
        assert p.read_text()==text,'Previous audit differs from the current calculation'
    else:
        with p.open('x') as f:f.write(text)
