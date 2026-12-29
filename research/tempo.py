"""Cross-person, cross-environment duration transfer using public step tables."""
import csv, json, math
from collections import Counter,defaultdict
from pathlib import Path
from statistics import median
from get import get

def read(name):
    with get(name).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

def run():
    metadata=read('metadata.csv')
    meta={r['recording_id']:r for r in metadata}
    assert len(meta)==len(metadata)
    rows=read('steps.csv')
    assert {r['has_errors'] for r in rows}=={'True','False'}
    bad={r['recording_id'] for r in rows if r['has_errors']=='True'}
    counts=Counter((r['recording_id'],r['step_id']) for r in rows)
    by_step=defaultdict(list)
    dropped=Counter()
    for r in rows:
        rid,sid=r['recording_id'],r['step_id']
        m=meta[rid]
        a,b=map(float,(r['start_time'],r['end_time']))
        if rid in bad: dropped['flagged_recording']+=1
        elif counts[rid,sid]>1: dropped['multiple']+=1
        elif not 0<=a<b or not math.isfinite(b): dropped['invalid']+=1
        else: by_step[rid.split('_')[0],sid].append((m['person_id'],m['environment_id'],b-a))
    pairs,medians,targets=defaultdict(list),[],[]
    for (recipe,step),items in by_step.items():
        for person,kitchen,t in items:
            others=[s for p,k,s in items if p!=person and k!=kitchen]
            if not others: continue
            pairs[recipe].extend(abs(s-t)/t for s in others)
            medians.append(abs(median(others)-t)/t)
            targets.append((recipe,step,t))
    errors=sum(pairs.values(),[])
    assert len(errors)%2==0
    return dict(recordings=len(meta),rows=len(rows),flagged_recordings=len(bad),dropped_rows=dropped,
       retained_rows=sum(map(len,by_step.values())),matched_targets=len(targets),directed_pairs=len(errors),
       distinct_steps=len(set(t[:2] for t in targets)),recipes=len(pairs),
       median_absolute_relative_error_single=median(errors),
       median_absolute_relative_error_group=median(medians),
       fraction_single_above_half=sum(e>.5 for e in errors)/len(errors),
       by_recipe={k:{'directed_pairs':len(v),'median_absolute_relative_error_single':median(v)}
                  for k,v in sorted(pairs.items(),key=lambda x:int(x[0]))})
if __name__=='__main__':
    result=run()
    print({k:v for k,v in result.items() if k!='by_recipe'})
    Path('reports/timing.json').write_text(json.dumps(result,indent=2)+'\n')
