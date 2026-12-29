"""Exact finite search over five-picture interviews. The input is only the count of pictures."""
from functools import cache
from math import prod
from hashlib import sha256
from itertools import combinations, product
from pathlib import Path
import json

@cache
def trees(a, b, left):
    """Ordered binary comparison trees on inclusive integer thresholds a through b."""
    if a == b:
        return (((),),)
    if b-a+1 > 2**left:
        return ()
    result = []
    for p in range(a,b):
        for low in trees(a,p,left-1):
            for high in trees(p+1,b,left-1):
                result.append(tuple((p,)+path for path in low+high))
    return tuple(result)

def span(n,t,questions):
    """Threshold bounds after allowing a single slip on a truthful path."""
    waiting = sorted(i for i in questions if i<t)
    acted = sorted(i for i in questions if i>=t)
    return (waiting[-2]+1 if len(waiting)>1 else 0, acted[1] if len(acted)>1 else n)

@cache
def complete(n,t,path):
    left = min(n,5)-len(path)
    # Once t is known, every unused check with a truthful answer can be
    # postponed to this leaf. Only the second no and second yes can help.
    def closeness(i):
        return (abs(2*i-(2*t-1)),i)
    pool = sorted(set(range(n)).difference(path),key=closeness)
    helpful = [i for i in pool if i in (t-2,t+1)]
    completions = []
    for keep in combinations(helpful, min(left,len(helpful))):
        extra = list(keep)+[i for i in pool if i not in keep]
        full = path+tuple(extra[:left])
        lo,hi = span(n,t,full)
        completions.append((lo,hi,full))
    return completions

def value(n,rows):
    return sum(u<l for _,u,_ in rows for l,_,_ in rows), -sum(u-l for l,u,_ in rows)

def as_rows(n,paths):
    return tuple((*span(n,t,path),path) for t,path in enumerate(paths))

def scores(n,rows):
    order=direct=precise=0
    for t,s in combinations(range(n+1),2):
        _,u,p=rows[t]
        l,_,q=rows[s]
        shared = [i for i in p if i in q and t<=i<s]
        if shared: direct+=1
        if u<l:
            order+=1
            if any(u<=i<l for i in shared):precise+=1
    return dict(direct=direct,ordered=order,orderedAtDirectPicture=precise,
                totalWidth=sum(u-l for l,u,_ in rows))

def balance(n,t):
    a,b,path=0,n,()
    while a<b:
        p=(a+b)//2
        path+=(p,)
        if t<=p:b=p
        else:a=p+1
    return path

def direct_design(n):
    """All trees with the tightest possible bounds. Prune only jointly impossible goals."""
    cap=min(n,5)
    joint_max=(n-1)*(n-2)//2
    best=-1
    best_paths=None
    data=dict(eligibleTrees=0,completions=0)
    rows=sorted(trees(0,n,cap),key=lambda x:(abs(2*x[0][0]+1-n),x))
    for tree in rows:
        options=[]
        for t,path in enumerate(tree):
            need=set(range(max(0,t-2),min(n,t+2)))-set(path)
            left=cap-len(path)-len(need)
            if left<0:
                break
            other=sorted(set(range(n))-set(path)-need,key=lambda i:abs(2*i-2*t+1))
            p=path+tuple(sorted(need,key=lambda i:abs(2*i-2*t+1)))
            options.append([p+ex for ex in combinations(other,left)])
        if len(options)!=n+1:
            continue
        data['eligibleTrees']+=1
        data['completions']+=prod(map(len,options))
        if best==joint_max:
            continue
        # Any two branches with distance >= 3 can certify an order.
        # Count overlap strictly within the interval the two people
        # separated even if one answer EACH was incorrect.
        choices={t:[sum(1<<i for i in p) for p in rows] for t,rows in enumerate(options)}
        order=sorted(choices,key=lambda t:(len(choices[t]),abs(n-2*t)))
        picked={}
        def search(step,lost):
            nonlocal best,best_paths
            if joint_max-lost<=best:
                return
            if step==n+1:
                best=joint_max-lost
                best_paths=[options[t][choices[t].index(picked[t])] for t in range(n+1)]
                return
            t=order[step]
            for p in choices[t]:
                extra=0
                for u,q in picked.items():
                    if abs(t-u)<3:continue
                    lo,hi=(u,t) if u<t else (t,u)
                    if not p&q&((1<<(hi-1))-(1<<(lo+1))):
                        extra+=1
                        if joint_max-lost-extra<=best:break
                if joint_max-lost-extra>best:
                    picked[t]=p
                    search(step+1,lost+extra)
                    del picked[t]
        search(0,0)
    data.update(scores(n,as_rows(n,best_paths)))
    assert data['orderedAtDirectPicture']==best
    return data,best_paths

def design(n):
    cap=min(5,n)
    count=0
    best=None
    for tree in trees(0,n,cap):
        for rows in product(*(complete(n,t,path) for t,path in enumerate(tree))):
            count+=1
            score=(*value(n,rows),-abs(2*tree[0][0]+1-n))
            if best is None or score>best[0]:
                best=(score,rows)
    _,policy=best
    fixed=[as_rows(n,[q]*(n+1)) for q in combinations(range(n),cap)]
    fixed_best=max(fixed,key=lambda rows: value(n,rows))
    balanced=tuple(complete(n,t,balance(n,t))[0] for t in range(n+1))
    proposed,paths=direct_design(n)
    assert proposed['ordered']==scores(n,policy)['ordered']
    assert proposed['totalWidth']==scores(n,policy)['totalWidth']
    return dict(trees=len(trees(0,n,cap)),prunedChoices=count,pairs=(n+1)*n//2,
        fixedBest=scores(n,fixed_best),fixedPictures=fixed_best[0][2],
        mostDirectFixed=max(scores(n,rows)['direct'] for rows in fixed),
        half=scores(n,balanced),chosen=proposed,paths=paths)

if __name__=='__main__':
    results={n:design(n) for n in range(4,13)}
    text='// Generated by research/call-trees.py. One row for each possible first action.\n'
    text+='export const callPaths='+json.dumps({n:x['paths'] for n,x in results.items()},separators=(',',':'))+'\n'
    target=Path('app/call-paths.mjs')
    if target.exists() and target.read_text()!=text:
        raise ValueError('Existing decision tables differ. Check the source and outputs before replacing.')
    if not target.exists():
        target.write_text(text)
    report=dict(digest=sha256(text.encode()).hexdigest(),results=results)
    Path('reports/call-design.json').write_text(json.dumps(report,indent=2)+'\n')
    print(results[12])
