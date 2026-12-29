"""Independent verification with analytic inverse of a circular frustum."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import math,json

def height(g,volume):
    # Integrating the square of the diameter and solving the cubic directly.
    b,t,h=(g[k] for k in ('b','t','h'))
    if b==t:return volume*4000/math.pi/b**2
    k=(t-b)/h
    return (math.cbrt(b**3+12000*k*volume/math.pi)-b)/k

def ml(g,y):
    b=g['b'];k=(g['t']-b)/g['h']
    return math.pi*(b*b*y+b*k*y*y+k*k*y**3/3)/4000

def maximum(g):
    return g['h']-max(6,math.ceil(.06*g['h']))

def predictions(a,g):
    y=a['stop'];pre=a['start'];already=g['start']
    from_volume,to_volume=ml(a,pre),ml(a,y)
    rules={'added':height(g,ml(g,already)+to_volume-from_volume),
           'layer':already+y-pre,'gap':g['h']+y-a['h'],'fraction':g['h']*y/a['h']}
    if pre>=5:
        rules.update(balance=height(g,to_volume*ml(g,already)/from_volume),total=height(g,to_volume))
    return {r:v for r,v in rules.items() if already+5-.001<=v<=maximum(g)+.001}

def correct_stops(y,q,band):
    margin=max(3,band*q['h']/100)
    return set(range(max(q['start']+5,math.ceil(y-margin-1e-9)),min(maximum(q),math.floor(y+margin+1e-9))+1))

def verify(row,counts):
    a,first,band=row['a'],row['first'],row['band']
    if not row['separated']:
        counts['unseparated']+=1
        return
    counts['checked_sources']+=1
    counts['percent_'+str(band)]+=1
    p=predictions(a,first)
    assert len(p)==(6 if a['start']>=5 else 4)
    first_answers={k:correct_stops(v,first,band) for k,v in p.items()}
    all_stops=set()
    for group in row['branches']:
        stops=set(range(group['lo'],group['hi']+1))
        assert not stops & all_stops
        all_stops.update(stops)
        second=group['second']
        for y in stops:
            live={k for k,v in first_answers.items() if y in v}
            assert live<=set(group['live']),(a,first,band,y,live,group['live'])
            counts['first_positions']+=1
            if not live:continue
            if len(live)>1:counts['ambiguous_first_positions']+=1
            if not second:
                assert len(live)==1
                counts['identified_after_one']+=1
                continue
            remaining=predictions(a,second)
            seen=set()
            for rule in live:
                assert rule in remaining
                answers=correct_stops(remaining[rule],second,band)
                assert answers and not seen & answers,(a,first,second,live,rule)
                lo,hi=group['final'][rule]
                assert answers<=set(range(lo,hi+1)),(a,first,second,band,rule,remaining[rule],(min(answers),max(answers)),(lo,hi))
                seen.update(answers)
                counts['valid_answer_pairs']+=len(answers)
    assert all_stops==set(range(first['start']+5,maximum(first)+1))

source=json.loads(Path('work/question-tables.json').read_text())
for k,v in source['digests'].items():
    assert sha256(Path('app',k+'.mjs').read_bytes()).hexdigest()==v
counts=Counter()
for row in source['plans']:verify(row,counts)
print(dict(counts))
result={'source_count':len(source['plans']),'digests':source['digests'],'counts':dict(counts),
        'example':source['plans'][0],
        'scope':'Integer slider placements within the margin of the stated geometric rule. Synthetic inputs. No claim about users, measurement errors or rules outside the candidate set.'}
Path('reports/questions.json').write_text(json.dumps(result,indent=2)+'\n')
