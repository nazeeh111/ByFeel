"""Independent, synthetic checks of the return-order safeguard. No study files."""
from collections import Counter
from itertools import combinations_with_replacement, product
import json
import trial

def reference(values):
    # Keep the magnitudes in each set. Enumerate every label assignment.
    observed=abs(sum(values))
    alternatives=product(*( (v,-v) for v in values ))
    return sum(abs(sum(alt))>=observed for alt in alternatives)/2**len(values)

def primary(lesson,film):
    diff=[int(a==1)-int(b==1) for a,b in zip(lesson,film,strict=True)]
    return {'two_sided_exact_p':reference(diff),'risk_difference':sum(diff)/len(diff)}

def schedules():
    # "As requested" and "opposite" assume perfect blind recognition of
    # both movements and outcomes. A constant A/A film group scores zero.
    first=['AB','AB','BA','BA']*2
    replay=[s[::-1] for s in first]
    film=[0]*len(first)
    totals=Counter()
    for orders in product(('AB','BA'),repeat=len(first)):
        scores=[1 if out==asked else -1 for out,asked in zip(replay,orders)]
        contrast=primary(scores,film)
        checked=trial.switch_check(scores,film,contrast)
        right=scores.count(1)
        # Count other possible prompts on which this exact pair of
        # preparations would do at least as well, without a binomial formula.
        tails=sum(sum(x==y for x,y in zip(replay,other))>=right
                  for other in product(('AB','BA'),repeat=len(first)))
        assert checked['lesson_prompt']['one_sided_exact_p']==tails/256
        assert checked['lesson_minus_film']['two_sided_exact_p']==reference(scores)
        totals['orders']+=1
        totals['positive_primary']+=int(contrast['two_sided_exact_p']<=.05 and contrast['risk_difference']>0)
        totals['positive_prompt_only']+=int(tails/256<=.05)
        totals['positive_all_three']+=int(checked['all_three_thresholds_met'])
        assert checked['all_three_thresholds_met']==(tuple(replay)==orders)
    assert totals=={'orders':256,'positive_primary':37,'positive_prompt_only':9,'positive_all_three':1}
    return dict(totals)

def run():
    cases=0
    for n in range(1,9):
        for values in combinations_with_replacement((-2,-1,0,1,2),n):
            assert trial.swap_probability(values)==reference(values),values
            cases+=1
    # An exact switcher, a generic result repeated twice and a fully
    # inverted switcher have different meanings even with perfect judges.
    rates={}
    film=[0]*8
    for name,scores in [('requested',[1]*8),('opposite',[-1]*8),('same_twice',film),
                        ('distinct_ignoring_order',[1,-1]*4)]:
        c=primary(scores,film)
        r=trial.switch_check(scores,film,c)
        assert r['all_three_thresholds_met']==(name=='requested')
        rates[name]=dict(primary=c,**r)
    assert trial.swap_probability([1]*200)==2/2**200
    assert trial.swap_probability([2,-1,-1]*60)==1
    return {'scope':'Synthetic schedules and arithmetic only. No participant observations.',
            'signed_vectors':cases,'backward_replay':schedules(),'examples':rates}

if __name__=='__main__':
    print(json.dumps(run(),indent=2))
