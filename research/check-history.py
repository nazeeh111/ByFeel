"""Second calculation for history.py using the published JSON.

Enumerate unordered sets of four takes directly. Score both choices of
starting kitchen per person using lower and upper log-ratio endpoints.
No imports from the primary analysis.
"""
import csv
from collections import Counter, defaultdict
from hashlib import sha256
from itertools import combinations, permutations, product
from math import inf, log, isclose
from pathlib import Path
import json
import re


def records():
    path = Path('work/kitchens/public-steps.json')
    assert sha256(path.read_bytes()).hexdigest() == 'c9f3050b7f7487bbcf5f798f22a232a1030c92b8825da26b2dc08c889bb182cf'
    meta = Path('work/metadata.csv')
    assert sha256(meta.read_bytes()).hexdigest() == '51febe466df9d336eaca8c5a467475bc3909b9d597208861316be78f4dd50138'
    table = {r['recording_id']:r for r in csv.DictReader(meta.read_text().splitlines())}
    normalized = defaultdict(lambda:defaultdict(list))
    for rid, item in json.loads(path.read_text()).items():
        if any(s['has_errors'] for s in item['steps']):
            continue
        frequency = Counter(s['step_id'] for s in item['steps'])
        row = table[rid]
        steps = {}
        past = set()
        for step in sorted(item['steps'], key=lambda r:(r['start_time'],r['step_id'])):
            i = step['step_id']
            if frequency[i] != 1 or not 0 <= step['start_time'] < step['end_time']:
                continue
            text = step['description'].lower().strip()
            seconds = step['end_time'] - step['start_time']
            timing = re.search(r'(?:^|[^a-z])(?:sec(?:ond)?|min(?:ute)?|hr|hour)s?(?![a-z])|\d\s*[smh]\b',text)
            if not timing:
                steps[i] = (seconds, frozenset(past), text)
            past.add(i)
        normalized[rid.partition('_')[0]][row['person_id']].append((rid, row['environment_id'], steps))
    return normalized


def log_limits(a, b, i):
    x, y = a[i][0], b[i][0]
    return (log(x-2)-log(y+2) if x>2 else -inf,
            log(x+2)-log(y-2) if y>2 else inf, log(x/y))


def replay(quad):
    a,b,c,d = quad
    assert all(a.keys()==x.keys() for x in quad)
    src = {i:log_limits(a,b,i) for i in a}
    ranked = []
    for i,j in permutations(a,2):
        lo = src[i][0] - src[j][1]
        if lo > 0:
            ranked.append((lo,src[i][2]-src[j][2],-i,-j))
    result = {}
    for _,_,x,y in sorted(ranked,reverse=True):
        i,j = -x,-y
        positions = [(t[i][1],t[j][1]) for t in quad]
        valid = {
            'unrestricted': True,
            'source': positions[0]==positions[1],
            'order': len({i in past_j for _,past_j in positions}) == 1,
            'position': len({(len(pi),len(pj)) for pi,pj in positions}) == 1,
            'history': len(set(positions))==1,
        }
        r,s = log_limits(c,d,i),log_limits(c,d,j)
        value = 'robust' if r[0]>s[1] else 'reversed' if s[0]>r[1] else 'uncertain'
        for k,take in valid.items():
            if take and k not in result:
                result[k]=((i,j),value)
    return result


def verify():
    saved=json.loads(Path('reports/history.json').read_text())
    for name,digest in saved['digests'].items():
        assert sha256(Path(name).read_bytes()).hexdigest()==digest
    groups=[]
    initial=set()
    old_recipes=set()
    current=set()
    for recipe, people in records().items():
        for (_,a),(_,b) in combinations(sorted(people.items()),2):
            for aa,bb in product(combinations(a,2), combinations(b,2)):
                rooms=[t[1] for t in (*aa,*bb)]
                if aa[0][1]==aa[1][1] or bb[0][1]==bb[1][1]:
                    continue
                ids={t[0] for t in (*aa,*bb)}
                if len(set(rooms))<4:
                    old_recipes.add(recipe)
                    initial.update(ids)
                else:
                    current.update(ids)
                    views=[]
                    for (ax,ay),(bx,by) in product(permutations(aa),permutations(bb)):
                        views.append(replay([t[2] for t in (ax,bx,ay,by)]))
                    assert len(views)==4
                    groups.append((recipe,views))
    assert saved['overlap']==dict(previousRecordings=len(initial),recordings=len(current),sharedRecordings=len(initial&current))
    for label in ['all','otherRecipes']:
        part=[(r,g) for r,g in groups if label=='all' or r not in old_recipes]
        target=saved[label]
        assert target['groups']==len(part) and target['recipes']==len({r for r,_ in part})
        views=[v for _,g in part for v in g]
        assert target['comparisons']==len(views)
        for k,expected in target['methods'].items():
            used=[v for v in views if k in v]
            assert len(used)==expected['offered']
            assert sum(v[k][0]!=v['unrestricted'][0] for v in used)==expected['decisionsChanged']
            assert isclose(len(used)/len(views),expected['coverage'])
            for key,field in [(k,'selected'),('unrestricted','unrestrictedHere')]:
                counts=Counter(v[key][1] for v in used)
                assert counts==Counter(expected[field])
            assert isclose(expected['winYield'], expected['selected']['robust']/len(views))
            diff=(expected['selected']['reversed']-expected['unrestrictedHere']['reversed'])/len(used)
            assert isclose(diff,expected['reversalDifference'],abs_tol=1e-12)
        print('Verified',label,len(part),'unordered sets and',len(views),'directions across all five choices.')


if __name__=='__main__':
    verify()
