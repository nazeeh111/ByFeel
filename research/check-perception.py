"""Check public score tables. With --audit, independently rescore the pinned ratings.

The optional path reuses the small R data reader, but neither the JS policies nor
their scoring routines. Only aggregates leave this process.
"""
from collections import Counter
from functools import lru_cache
from hashlib import sha256
from itertools import combinations, permutations, product
from pathlib import Path
import json
import math
import sys

def report(name):
    data=json.loads(Path('reports',name+'.json').read_text())
    for f,pin in data['hashes'].items():
        assert Path(f).parent in (Path('research'),Path('app')) and Path(f).suffix in ('.py','.mjs','.md')
        assert sha256(Path(f).read_bytes()).hexdigest()==pin,f
    return data

def close(a,b,where=''):
    if isinstance(b,dict):
        assert a.keys()==b.keys(),(where,a.keys(),b.keys())
        for k,v in b.items():close(a[k],v,where+'/'+k)
    else:
        assert math.isclose(a,b,rel_tol=0,abs_tol=1e-6),(where,a,b)

def direction(x,y):
    return int(x>y)-int(x<y)

def orientation(row,pair):
    i,j=pair
    return direction(row[i],row[j])

# Search all four-edge subsets and require that after deleting any vertex,
# the retained questions still distinguish all four direction models.
@lru_cache(None)
def resolve(x,y):
    n=len(x)
    edges=list(combinations(range(n),2))
    answers={p:(orientation(x,p),orientation(y,p)) for p in edges}
    usable=[p for p in edges if all(answers[p])]
    span={p:min(abs(row[p[0]]-row[p[1]]) for row in (x,y)) for p in usable}
    same={p:answers[p][0]==answers[p][1] for p in usable}
    quick=tuple(max((p for p in usable if same[p]==k),key=span.get,default=None) for k in (True,False))
    best=None
    for subset in combinations(usable,4):
        group=tuple(sorted(set(sum(subset,()))))
        if len(group)!=4:continue
        if not all(len({same[p] for p in subset if v not in p})==2 for v in group):continue
        order=tuple(sorted(subset,key=lambda p:(not same[p],p)))
        key=(-min(span[p] for p in subset),-sum(span[p] for p in subset),group,order)
        if best is None or key<best:best=key
    return best[-1] if best else (),quick if all(quick) else ()

def dense(values):
    levels=sorted(set(values))
    return tuple(levels.index(x) for x in values)

def provisional(rows,reference,proxy,expanded=False):
    pool=tuple(range(6))
    splits=[()] if expanded else list(combinations(pool,2))
    cases=Counter(dict.fromkeys(['cases','noDesign','tiedReply','conflict','rule'],0))
    test=Counter(dict.fromkeys(['correct','wrong','bothTied','referenceTied','signTied','noRule'],0))
    again=Counter(dict.fromkeys(['fourAgain','correct','wrong','tie'],0))
    for learner in rows:
        for hidden in splits:
            avail=[i for i in pool if i not in hidden]
            features=[dense([learner[0][s][i] for i in avail]) for s in proxy]
            selected,_=resolve(*features)
            if not selected:
                cases['cases']+=len(rows)-1;cases['noDesign']+=len(rows)-1
                if not expanded:test['noRule']+=len(rows)-1
                continue
            qs=[(avail[i],avail[j]) for i,j in selected]
            pair=tuple(i for i in pool if i not in set(sum(qs,())))
            assert len(pair)==2 and (expanded or pair==hidden)
            alternatives={tuple(d*orientation(learner[0][s],p) for p in qs):(s,d)
                          for s in proxy for d in (1,-1)}
            assert len(alternatives)==4
            for maker in rows:
                if maker is learner:continue
                cases['cases']+=1
                pattern=tuple(orientation(maker[0][reference],p) for p in qs)
                if pattern not in alternatives:
                    cases['tiedReply' if 0 in pattern else 'conflict']+=1
                    test['noRule']+=1
                    continue
                cases['rule']+=1
                rule,sign=alternatives[pattern]
                left=maker[1][reference]
                right=learner[1][rule]
                a=orientation(left,pair);b=orientation(right,pair)*sign
                key=('bothTied' if a==b==0 else 'referenceTied' if not a else 'signTied' if not b
                     else 'correct' if a==b else 'wrong')
                test[key]+=1
                outcome=[orientation(left,p)*orientation(right,p)*sign for p in qs]
                again['fourAgain']+=int(outcome==[1]*4)
                for v,k in ((1,'correct'),(-1,'wrong'),(0,'tie')):again[k]+=outcome.count(v)
    return cases,test,again

def gap(row,p):
    if not orientation(row,p):return 0
    left,right=sorted(row[i] for i in p)
    return sum(left<t<right for t in row)+1

@lru_cache(maxsize=2048)
def rank_pairs(x,y,anchor):
    possible=list(combinations(range(len(x)),2))
    if anchor is not None:possible=[p for p in possible if anchor in p]
    def score(p):return sorted([gap(x,p),gap(y,p)])
    # Lexicographic maximization of the two sorted gaps is equivalent
    # to maximizing the smaller gap, then their sum.
    return sorted((p for p in possible if min(score(p))>0),key=score,reverse=True)

def status(p,source,later):
    if not p:return 'noPair'
    products=[orientation(s,p)*orientation(t,p) for s,t in zip(source,later,strict=True)]
    if -1 in products:return 'changed'
    return 'tie' if 0 in products else 'again'

def count_panel(rows,a,b,changed=False):
    total={k:Counter(dict.fromkeys(['again','changed','tie','noPair'],0)) for k in
           ['shared','maker','observer','gapTwo','half','withException','uniform','clear']}
    for first,second in permutations(rows,2):
        for u,v in permutations(range(3),2) if changed else [(None,None)]:
            def at(t,i):
                p=(first[t][a],second[t][b])
                return tuple(tuple(x if i is None else x[4*i:4*i+4]) for x in p)
            base,test=at(0,u),at(1,v)
            n=len(base[0])
            for i in range(n):
                allpairs=[tuple(sorted([i,j])) for j in range(n) if j!=i]
                ordered=rank_pairs(*base,i)
                best=ordered[0] if ordered else None
                total['shared'][status(best,base,test)]+=1
                size=min(gap(row,best) for row in base) if best else 0
                for k,minimum in [('gapTwo',2),('half',(n+1)//2)]:
                    total[k][status(best if size>=minimum else None,base,test)]+=1
                for k,row in zip(['maker','observer'],base):
                    p=max(allpairs,key=lambda q:gap(row,q))
                    total[k][status(p if p in ordered else None,base,test)]+=1
                for k,options in [('uniform',allpairs),('clear',ordered)]:
                    if not options:total[k]['noPair']+=1
                    for q in options:total[k][status(q if q in ordered else None,base,test)]+=1/len(options)
                observed=[]
                for direction_score in (-1,1):
                    q=next((p for p in ordered if orientation(base[0],p)*orientation(base[1],p)==direction_score),None)
                    observed.append(status(q,base,test))
                total['withException'][next(k for k in ['noPair','changed','tie','again'] if k in observed)]+=1
    return total

def change_check(raw,initial,second):
    modes=['old','observer','confirm','retry','randomRetry','local','localNext','randomLocalNext']
    result={m:Counter(dict.fromkeys(['again','changed','tie','noPair','questions','revised','revisedAgain','revisedChange','revisedTie'],0)) for m in modes}
    for i,j in permutations(range(8),2):
        for x,y in permutations((0,2,4),2):
            def at(k):return (tuple(raw[initial][i][k]),tuple(raw[second][j][k]))
            prior,here,check=at(x),at(y),at(y+1)
            for anchor in range(4):
                ordered=rank_pairs(*prior,anchor)
                facts={}
                for p in ordered:
                    now=[orientation(r,p) for r in here]
                    before=[orientation(r,p) for r in prior]
                    facts[p]=(before==now,before[1]==now[1],all(now),status(p,prior,check),status(p,here,check))
                # A random two-step policy needs just ordered prefixes,
                # with every distinct prefix given its actual probability.
                prefix=list(permutations(ordered,min(2,len(ordered))))
                for mode in modes:
                    random='andom' in mode
                    tries=prefix if random else [ordered[:(2 if mode in ('observer','retry','localNext') else 1)]]
                    local=mode in ('local','localNext','randomLocalNext')
                    weight=6//len(tries)
                    for trial in tries:
                        record=result[mode]
                        verdict='noPair'
                        for p in trial:
                            record['questions']+=weight*(0 if mode=='old' else 1 if mode=='observer' else 2)
                            same,right,clear,keep,updated=facts[p]
                            if local and clear:
                                verdict=updated
                                if not same:
                                    record['revised']+=weight
                                    record[{'again':'revisedAgain','changed':'revisedChange','tie':'revisedTie'}[verdict]]+=weight
                                break
                            if mode=='old' or same or (mode=='observer' and right):
                                verdict=keep
                                break
                        record[verdict]+=weight
    return result

def audit():
    from runpy import run_path
    import chocolates
    load=run_path('research/repeat-inputs.py')
    rows=chocolates.read()
    wine=load['wine']()
    tv=load['screens']()
    proposals=report('other-sign')
    for r in [proposals['primary'],*proposals['other'],proposals['selection']]:
        cases,test,again=provisional(rows,r['target'],r['signs'],r is proposals['selection'])
        close(cases,r['counts'])
        close(test,{k:r['all']['four'][k] for k in test})
        close(again,r['repeat'])
    print('Recomputed the four-answer model on 12 texture assignments and the selection follow-up.',flush=True)
    notice=report('notice')
    for data,r,change in [(rows,notice['chocolate'],False),(wine,notice['bottles'],False),
                          (tv,notice['pictures'],False),(tv,notice['changed'],True)]:
        observed=count_panel(data,r['one'],r['two'],change)
        close(observed,{k:v for k,v in r['each'].items() if k!='cases'})
    print('Recomputed primary anchored comparisons, thresholds and alternatives in all four settings.',flush=True)
    for name,flag in [('display',[]),('display-other',['--remaining'])]:
        import subprocess
        raw=json.loads(subprocess.check_output([sys.executable,'-B','research/display-inputs.py',*flag]))
        r=report(name)
        collected={k:Counter() for k in r['scores']}
        for pair in r['details']:
            scores=change_check(raw,pair['one'],pair['two'])
            for k,values in scores.items():
                collected[k].update(values)
                close(values['again']/6,pair['again'][k])
        close({k:{field:n/6 for field,n in v.items()} for k,v in collected.items()},r['scores'])
        print('Recomputed',r['opportunities'],'cross-display cases and all eight policies in',name,flush=True)

def quick():
    r=report('other-sign')
    for case in [r['primary'],r['selection'],*r['other']]:
        c=case['counts'];cal=case['repeat']
        assert c['cases']==c['noDesign']+c['tiedReply']+c['conflict']+c['rule']
        assert 4*c['rule']==cal['correct']+cal['wrong']+cal['tie']
        for part in ['all','matched']:
            for result in case[part].values():
                assert result['cases']==sum(result[k] for k in ['correct','wrong','referenceTied','signTied','bothTied','noRule'])
    notice=report('notice')
    for key in ['chocolate','bottles','pictures','changed']:
        for scene in ['each','free','high']:
            record=notice[key][scene]
            for method,counts in record.items():
                if method!='cases':assert abs(sum(counts.values())-record['cases'])<.00001
    for name,size in [('display',1),('display-other',156)]:
        result=report(name)
        assert len(result['details'])==result['comparisons']==size
        assert result['opportunities']==size*1344
        for method,counts in result['scores'].items():
            assert abs(sum(counts[k] for k in ['again','changed','tie','noPair'])-result['opportunities'])<.00001
            assert abs(counts['revised']-sum(counts[k] for k in ['revisedAgain','revisedChange','revisedTie']))<.00001
            assert abs(sum(d['again'][method] for d in result['details'])-counts['again'])<.0001
    print('Source digests and summaries agree. Use --audit for rescoring.',flush=True)

if __name__=='__main__':
    quick()
    if sys.argv[1:]==['--audit']:audit()
