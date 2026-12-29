"""Which order checks help? New four-kitchen comparison on reused records."""
from collections import defaultdict
from hashlib import sha256
from itertools import combinations, product
from pathlib import Path
import json

from crossover import TIMED, contrasts, load, score, select

POLICIES = ('unrestricted','source','order','position','history')
PLAN = '3a6c7574a177407b51f6583727bbfaf098416ffc6475112fb7e0fb93789021cd'


def filter_pairs(takes):
    # The fourth take's step timing is never read when selecting a pair.
    a, b, c, d = takes
    eligible = [s for s in a.text if not TIMED.search(a.text[s])
                and all(t.text.get(s) == a.text[s] for t in takes)]
    times = contrasts(a.time, b.time, eligible)
    index = [{s: t.order.index(s) for s in eligible} for t in takes]
    prior = [{s: frozenset(t.order[:order[s]]) for s in eligible} for order,t in zip(index,takes)]
    pairs = {k: [] for k in POLICIES}
    for option in times:
        i, j, _, lower = option
        if lower <= 1:
            continue
        pairs['unrestricted'].append(option)
        if all(prior[0][s]==prior[1][s] for s in (i,j)):
            pairs['source'].append(option)
        if len({r[i]<r[j] for r in index})==1:
            pairs['order'].append(option)
        if len({(r[i],r[j]) for r in index})==1:
            pairs['position'].append(option)
        if len({(r[i],r[j]) for r in prior})==1:
            pairs['history'].append(option)
            assert option in pairs['source'] and option in pairs['position'] and option in pairs['order']
    return {k:select(v,True) for k,v in pairs.items()}


def paired_rows():
    before_rooms = set()
    before_recipes = set()
    four_rooms = set()
    # These local counters index the recordings for deduplication only.
    index = {}
    rows=[]
    for recipe, people in load().items():
        for records in people.values():
            for _,record in records:
                index[id(record)] = len(index)
        for one,two in combinations(sorted(people),2):
            A,B=people[one],people[two]
            for (x,a),(y,b),(z,c),(w,d) in product(A,B,A,B):
                if z in (x,y) or w in (x,y):
                    continue
                takes = [a,b,c,d]
                group = tuple(sorted(index[id(t)] for t in takes))
                if x==y:
                    before_rooms.update(group)
                    before_recipes.add(recipe)
                elif z!=w:
                    four_rooms.update(group)
                    choices=filter_pairs(takes)
                    scores={key:score(pair,c.time,d.time) for key,pair in choices.items()}
                    same=all(t.text==a.text for t in takes)
                    rows.append((group,recipe,same,choices,scores))
    assert len(rows)==288 and len(index)==164
    return rows,before_recipes,dict(previousRecordings=len(before_rooms),recordings=len(four_rooms),
                                   sharedRecordings=len(four_rooms & before_rooms))


def summarize(rows):
    if not rows:
        return None
    by_group = defaultdict(list)
    for group,recipe,same,choices,scores in rows:
        by_group[group].append((choices,scores))
    report = dict(comparisons=len(rows), groups=len(by_group), recipes=len({r[1] for r in rows}),
                  stepListMismatch=sum(not r[2] for r in rows), methods={})
    weighted=[(1/(len(by_group)*len(group)),choices,scores) for group in by_group.values() for choices,scores in group]
    assert abs(sum(w for w,_,_ in weighted)-1)<1e-10
    for method in POLICIES:
        offered=[row for row in weighted if row[1][method] is not None]
        denom=sum(row[0] for row in offered)
        def counts(k):
            return {outcome:sum(row[2][k][outcome] for row in offered)
                    for outcome in ('robust','reversed','uncertain')}
        def rates(k):
            if not denom:
                return None
            return {outcome:sum(w*scores[k][outcome] for w,_,scores in offered)/denom
                    for outcome in ('robust','reversed','uncertain')}
        filtered=counts(method)
        assert sum(filtered.values())==sum(counts('unrestricted').values())==len(offered)
        rate,baseline=rates(method),rates('unrestricted')
        report['methods'][method]=dict(offered=len(offered), decisionsChanged=sum(
            c[method]!=c['unrestricted'] for _,c,_ in offered),
            selected=filtered,unrestrictedHere=counts('unrestricted'),coverage=denom,weighted=rate,
            weightedUnrestrictedHere=baseline,winYield=(rate['robust']*denom if rate else 0),
            reversalDifference=rate['reversed']-baseline['reversed'] if rate else None)
    return report


def run():
    sources=('research/history.py','research/HISTORY.md','research/crossover.py','reports/crossover.json','reports/crossover-check.json')
    digests={p:sha256(Path(p).read_bytes()).hexdigest() for p in sources}
    assert digests['research/HISTORY.md']==PLAN
    rows,previous,overlap=paired_rows()
    return dict(scope='Different four-kitchen groupings of existing annotated times. No learner trials. Uses destination order for retrospective screens.',
                digests=digests,overlap=overlap,all=summarize(rows),
                otherRecipes=summarize([row for row in rows if row[1] not in previous]))


if __name__=='__main__':
    data=run()
    for name in ['all','otherRecipes']:
        panel=data[name]
        if not panel:
            print(name,'no observations')
            continue
        print(name,data['overlap'],{k:v for k,v in panel.items() if k!='methods'})
        for k,v in panel['methods'].items():
            print(k,v['offered'],v['decisionsChanged'],tuple(v['selected'].values()),tuple(v['unrestrictedHere'].values()),
                v['coverage'],v['winYield'],v['reversalDifference'])
    Path('reports/history.json').write_text(json.dumps(data,indent=2,allow_nan=False)+'\n')
