"""Local, masked two-teacher trial. No participant or video upload."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from datetime import datetime
from hashlib import sha256
from itertools import product
from math import comb, isfinite
from pathlib import Path
from random import Random
from statistics import median, mean
import csv, json, re, secrets

RECIPE = 'Stir cold plain yogurt and add water a little at a time until the sauce feels right.'
ARMS = ('lesson','film','text')
RATERS = ('oak','reed','pine')
PHASES = ('immediate','delayed')
OUTCOME = ['status','finished_utc','width_mm','cross_mm','access','unfamiliar']
KEY = ['code','role','participant','set','arm','phase','kitchen','order','target']
PROTOCOL = 'by-feel-transfer/3'
CHANNELS = ('result','technique')
PRESENTATIONS = ['judge','group','channel','alias','code','kitchen']

def check(ok, message):
    if not ok: raise ValueError(message)

def write_rows(path, fields, rows):
    with path.open('x', newline='', encoding='utf-8') as f:
        w=csv.DictWriter(f,fields,lineterminator='\n')
        w.writeheader()
        w.writerows(rows)

def load_rows(path, fields):
    with path.open(encoding='utf-8-sig',newline='') as f:
        reader=csv.DictReader(f)
        check(reader.fieldnames==fields,'Use the original columns in '+path.name)
        rows=list(reader)
    check(all(None not in r and None not in r.values() for r in rows),'Incomplete record in '+path.name)
    return rows

def by_code(path,fields,expected):
    rows=load_rows(path,fields)
    lookup={r['code']:r for r in rows}
    check(len(lookup)==len(rows) and set(lookup)==set(expected),'Missing, extra or duplicate codes in '+path.name)
    return lookup

def design(blocks,seed):
    check(isinstance(blocks,int) and 1<=blocks<=50,'Use 1 to 50 blocks of 12 adults.')
    rng=Random(seed)
    # One new prompt-order coin per matched set. Keep the rest of the
    # design, including the blind presentation aliases, on separate streams.
    prompt=Random(seed+'-return-prompts')
    codes=set()
    def code():
        c='%08X'%rng.getrandbits(32)
        check(c not in codes,'Collision. Use a different seed.')
        codes.add(c)
        return c
    key=[]
    def add(role,person,stratum,arm,phase,kitchen,order,target):
        key.append(dict(zip(KEY,[code(),role,person,stratum,arm,phase,kitchen,str(order),target])))
    for kitchen,target,repeat in product('XY','AB',range(3)):
        add('anchor' if repeat==0 else 'expert',target,'','','screen',kitchen,repeat+1,target)
    serial=0
    for b in range(blocks):
        strata=list(product(['AB','BA'],['XY','YX']))
        rng.shuffle(strata)
        for order,kitchens in strata:
            stratum=f'{b+1:02d}-{order}-{kitchens}'
            delayed_order=prompt.choice(('AB','BA'))
            methods=list(ARMS)
            rng.shuffle(methods)
            for arm in methods:
                serial+=1
                pid=f'N{serial:04d}'
                for phase,kitchen,targets in zip(PHASES,kitchens,[order,delayed_order]):
                    for i,target in enumerate(targets):
                        add('learner',pid,stratum,arm,phase,kitchen,i+1,target)
    mapping={judge:{mode:{k:rng.choice(['AB','BA']) for k in 'XY'} for mode in CHANNELS} for judge in RATERS}
    return key,mapping

def presentation_plan(key,seed):
    rng=Random(seed+'-presentations')
    used=set()
    table=[]
    for judge,group,channel in product(RATERS,['screen','learner'],CHANNELS):
        role='expert' if group=='screen' else 'learner'
        queue=[v for v in key if v['role']==role]
        rng.shuffle(queue)
        for v in queue:
            alias='V%012X'%rng.getrandbits(48)
            check(alias not in used,'Duplicate presentation alias. Discard this unused design.')
            used.add(alias)
            table.append(dict(zip(PRESENTATIONS,[judge,group,channel,alias,v['code'],v['kitchen']])))
    return table

def commitment(key,mapping,plan):
    return sha256(json.dumps([PROTOCOL,RECIPE,key,mapping,plan],sort_keys=True,separators=(',',':')).encode()).hexdigest()

def create(folder,blocks=1,seed=None):
    seed=seed or secrets.token_hex(16)
    key,mapping=design(blocks,seed)
    plan=presentation_plan(key,seed)
    folder.mkdir(mode=0o700,parents=True,exist_ok=False)
    masked=folder/'masked'
    masked.mkdir(mode=0o700)
    record={'protocol':PROTOCOL,'recipe':RECIPE,'blocks':blocks,'seed':seed,
            'digest':commitment(key,mapping,plan),'judge_reference_order':mapping}
    (folder/'assignment.json').write_text(json.dumps(record,indent=2)+'\n')
    write_rows(folder/'organizer.csv',KEY,key)
    write_rows(folder/'observations.csv',['code',*OUTCOME],({'code':r['code']} for r in key))
    write_rows(folder/'presentation.csv',PRESENTATIONS,plan)
    for judge,group,channel in product(RATERS,['screen','learner'],CHANNELS):
        votes=[dict(code=v['alias'],kitchen=v['kitchen']) for v in plan
               if v['judge']==judge and v['group']==group and v['channel']==channel]
        write_rows(masked/f'{judge}-{group}-{channel}.csv',['code','kitchen','vote'],votes)
    return record['digest']

def read_design(folder):
    spec=json.loads((folder/'assignment.json').read_text())
    check(spec['protocol']==PROTOCOL and spec['recipe']==RECIPE,
          'Wrong recipe or protocol. Use the original kit for existing data (v0.4.0 for protocol 2).')
    key,mapping=design(spec['blocks'],spec['seed'])
    plan=presentation_plan(key,spec['seed'])
    check(load_rows(folder/'presentation.csv',PRESENTATIONS)==plan,'Presentation key changed.')
    check(mapping==spec['judge_reference_order'] and spec['digest']==commitment(key,mapping,plan),'Design mismatch.')
    check(load_rows(folder/'organizer.csv',KEY)==key,'Allocation key changed. Preserve it as created.')
    return key,mapping,spec['digest']

def clock(value):
    check(re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?Z',value),
          'Use a UTC instant like 2026-01-05T14:21:00Z.')
    return datetime.fromisoformat(value)

def swap_probability(deltas):
    # Sum over every sign pattern. A change from reversed to correct
    # contributes two units, so counting only wins and losses is insufficient.
    counts={0:1}
    for d in deltas:
        if not d:continue
        updated=Counter()
        for value,n in counts.items():
            updated[value+d]+=n
            updated[value-d]+=n
        counts=updated
    observed=abs(sum(deltas))
    return sum(n for value,n in counts.items() if abs(value)>=observed)/sum(counts.values())

def switch_check(lesson,film,primary):
    # One learner per support per set. Each item is +1 (both targets),
    # -1 (both other), or 0 (same twice, uncertain or invalid).
    right=lesson.count(1)
    opposite=lesson.count(-1)
    informative=right+opposite
    prompt_p=sum(comb(informative,k) for k in range(right,informative+1))/2**informative
    deltas=[a-b for a,b in zip(lesson,film,strict=True)]
    signed_p=swap_probability(deltas)
    return {
        'sets':len(deltas),
        'lesson_prompt':{'as_requested':right,'opposite':opposite,'uninformative':len(lesson)-informative,
                         'one_sided_exact_p':prompt_p},
        'lesson_minus_film':{'mean_signed_difference':mean(deltas),'two_sided_exact_p':signed_p},
        'all_three_thresholds_met':(primary['risk_difference']>0 and primary['two_sided_exact_p']<=.05
                                    and prompt_p<=.05 and sum(deltas)>0 and signed_p<=.05)
    }

def pair_kind(rows):
    if not all(r['conditions'] for r in rows):return 'invalid'
    if any(r['chosen'] is None for r in rows):return 'unclear'
    if rows[0]['chosen']==rows[1]['chosen']:return 'both_'+rows[0]['chosen']
    return 'joint' if rows[0]['chosen']==rows[0]['teacher'] else 'opposite'

def assess(folder,screen_only=False,expected_screen=None):
    key,mapping,digest=read_design(folder)
    obs=by_code(folder/'observations.csv',['code',*OUTCOME],[r['code'] for r in key])
    masked=folder/'masked'
    ballot=defaultdict(dict)
    plan=load_rows(folder/'presentation.csv',PRESENTATIONS)
    groups_for_check=['screen'] if screen_only else ['screen','learner']
    for judge,group,channel in product(RATERS,groups_for_check,CHANNELS):
        want={r['alias']:r for r in plan if r['judge']==judge and r['group']==group and r['channel']==channel}
        panel=by_code(masked/f'{judge}-{group}-{channel}.csv',['code','kitchen','vote'],want)
        for alias,v in panel.items():
            check(v['kitchen']==want[alias]['kitchen'],'Kitchen changed on ballot.')
            ballot[judge,want[alias]['code']][channel]=v['vote']

    experts=defaultdict(list)
    expert_hits=Counter()
    learners=defaultdict(list)
    times=defaultdict(list)
    events=Counter()
    for r in key:
        role,k,t,c=r['role'],r['kitchen'],r['target'],r['code']
        if role=='learner' and screen_only: continue
        o=obs[c]
        missing=o['status']=='missing'
        check(o['status'] in ('done','missing'),f'Complete or explicitly mark missing for {c}.')
        if missing:
            check(role=='learner' and not any(o[x] for x in OUTCOME[1:]),f'Invalid missing observation {c}.')
            width=None
        else:
            stamp=clock(o['finished_utc'])
            a,b=float(o['width_mm']),float(o['cross_mm'])
            check(all(isfinite(x) and 10<=x<=110 for x in (a,b)),f'Check measurements for {c}.')
            width=(a+b)/2
            if role=='learner':
                check(o['unfamiliar'] in ['yes','no'] and o['access'] in [*ARMS,'none','other'],f'Check access and kitchen for {c}.')
                times[r['participant'],r['phase']].append((int(r['order']),stamp))
            else:
                check(o['unfamiliar']=='na' and o['access']=='text',f'Expert reference conditions invalid at {c}.')
                experts[k,t].append(width)
        if role=='anchor': continue
        results,techniques=[],[]
        for judge in RATERS:
            for field,bucket in [('result',results),('technique',techniques)]:
                answer=ballot[judge,c][field]
                check(answer in (['missing'] if missing else ['L','R','tie']),f'Invalid {judge} vote for {c}.')
                bucket.append(mapping[judge][field][k]['LR'.index(answer)] if answer in ('L','R') else None)
        # Decode the two reference maps separately. A tie, a missing vote or
        # a split across channels never votes for the other maker by default.
        votes=Counter(a for a,b in zip(results,techniques) if a and a==b)
        chosen=next((maker for maker,n in votes.items() if n>=2),None)
        joint=chosen==t
        if role=='expert':
            expert_hits[k,t]+=int(joint)
        else:
            arm,phase=r['arm'],r['phase']
            compliant=(not missing and o['unfamiliar']=='yes' and o['access']==(arm if phase=='immediate' else 'none'))
            learners[r['participant'],phase].append({'arm':arm,'stratum':r['set'],'teacher':t,'missing':missing,
                'conditions':compliant,'chosen':chosen,'joint':joint,
                'result':results.count(t)>=2,'technique':techniques.count(t)>=2,
                'width':width,'kitchen':k})
            events['missing']+=int(missing)
            events['wrong_setting_or_access']+=int(not missing and not compliant)
    centers={k+t:median(experts[k,t]) for k,t in product('XY','AB')}
    diffs=[centers[k+'B']-centers[k+'A'] for k in 'XY']
    separated=(diffs[0]*diffs[1]>0 and min(map(abs,diffs))>=6 and sum(expert_hits.values())>=6
               and all(expert_hits[k,t]>=1 for k,t in product('XY','AB')))
    summary={'digest':digest,'screen':{'eligible':separated,'median_width_mm':centers,
        'expert_joint_correct_out_of_8':sum(expert_hits.values()),'by_kitchen_teacher':{k+t:expert_hits[k,t] for k,t in product('XY','AB')}}}
    # Include the evidence as entered, not just the aggregate pass flag. This
    # can be pinned separately before any learner attempts are considered.
    screened={r['code']:obs[r['code']] for r in key if r['role']!='learner'}
    screen_votes={j:{c:v for (judge,c),v in ballot.items() if judge==j and c in screened} for j in RATERS}
    screen_bytes=json.dumps([digest,screened,screen_votes],sort_keys=True,separators=(',',':')).encode()
    summary['screen_digest']=sha256(screen_bytes).hexdigest()
    if expected_screen is not None:
        check(summary['screen_digest']==expected_screen, 'Screen inputs changed. Compare with the frozen expert record.')
    if screen_only or not separated:return summary
    for (pid,phase),entries in times.items():
        if len(entries)==2:
            check(sorted(entries)[0][1]<sorted(entries)[1][1],f'Attempt order does not match key for {pid} at {phase}.')
    for pid,phase in learners:
        if phase!='delayed': continue
        # Reassigning the two prompts must not change who passes the clock
        # check. Use the whole visit window, independent of target labels.
        first=[stamp for _,stamp in times[pid,'immediate']]
        originally_valid=all(row['conditions'] for row in learners[pid,'immediate'])
        last=dict(times[pid,'delayed'])
        for index,entry in enumerate(learners[pid,phase],1):
            if entry['missing']:continue
            if len(first)!=2 or any(not 6<=(last[index]-early).total_seconds()/86400<=8 for early in first):
                events['outside_window_or_no_first_attempt']+=1
                entry['conditions']=False
            if not originally_valid:entry['conditions']=False
    summary['events']=dict(events)
    groups=defaultdict(dict)
    endpoints=defaultdict(list)
    for (pid,phase),rows in learners.items():
        check(len(rows)==2 and {e['teacher'] for e in rows}=={'A','B'},'Each novice must attempt both teachers.')
        r=rows[0];arm=r['arm']
        valid=all(e['conditions'] for e in rows)
        score={k:int(valid and all(e[k] for e in rows)) for k in ('joint','result','technique')}
        score['missing']=int(any(e['missing'] for e in rows))
        kind=pair_kind(rows)
        for name in ('opposite','both_A','both_B','unclear','invalid'):
            score[name]=int(kind==name)
        score['signed']=score['joint']-score['opposite']
        score['raw_joint']=int(all(e['joint'] for e in rows))
        score['width_errors']=[abs(e['width']-centers[e['kitchen']+e['teacher']]) for e in rows if e['width'] is not None]
        endpoints[phase,arm].append(score)
        groups[phase,r['stratum']][arm]=score
    summary['endpoints']={}
    for (phase,arm),scores in endpoints.items():
        errors=sum((v['width_errors'] for v in scores),[])
        summary['endpoints'][phase+'_'+arm]=dict(n=len(scores),**{k:sum(s[k] for s in scores)
            for k in ['joint','opposite','both_A','both_B','unclear','invalid','signed','result','technique','missing','raw_joint']},
            width_readings=len(errors),median_absolute_error_mm=median(errors) if errors else None)
    contrasts={}
    for phase,control in product(PHASES,['film','text']):
        pairs=[(a['lesson'],a[control]) for (p,_),a in groups.items() if p==phase]
        wins=sum(aa['joint']>bb['joint'] for aa,bb in pairs)
        losses=sum(aa['joint']<bb['joint'] for aa,bb in pairs)
        discordant=wins+losses
        # Conditional exact randomization test, holding the third arm fixed.
        p=min(1,2*sum(comb(discordant,k) for k in range(min(wins,losses)+1))/2**discordant)
        rd=(wins-losses)/len(pairs)
        contrasts[phase+'_vs_'+control]={'strata':len(pairs),'wins':wins,'losses':losses,'risk_difference':rd,
            'two_sided_exact_p':p,'bounds_if_all_invalid_unknown':[rd-mean(b['invalid'] for a,b in pairs),rd+mean(a['invalid'] for a,b in pairs)]}
    summary['primary']='delayed_vs_film'
    summary['contrasts']=contrasts
    returned=[a for (p,_),a in groups.items() if p=='delayed']
    summary['switch_check']=switch_check([a['lesson']['signed'] for a in returned],
        [a['film']['signed'] for a in returned],contrasts['delayed_vs_film'])
    return summary

def power(n,p,q):
    # Planning only. Independent Bernoulli outcomes within a randomized pair.
    discord=p*(1-q)+q*(1-p)
    if not 0<discord<1:raise ValueError('Choose nondegenerate planning rates.')
    win=p*(1-q)/discord
    total=0.
    for m in range(1,n+1):
        limit=-1
        cum=0
        for k in range(m//2+1):
            cum+=comb(m,k)
            if 2*cum/(2**m)<=.05:limit=k
            else:break
        if limit<0:continue
        reject=sum(comb(m,k)*(win**k*(1-win)**(m-k)+win**(m-k)*(1-win)**k) for k in range(limit+1))
        total+=comb(n,m)*discord**m*(1-discord)**(n-m)*reject
    return total

if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('command',choices=['init','screen','analyze','plan'])
    ap.add_argument('folder',nargs='?',type=Path)
    ap.add_argument('--blocks',type=int,default=1)
    ap.add_argument('--expected-screen',help='Digest retained at the expert check, for comparison with the current records')
    args=ap.parse_args()
    if args.command=='analyze' and not args.expected_screen:
        ap.error('Supply --expected-screen from the saved expert check before any learner sessions.')
    if args.command=='plan':
        for blocks in (1,4,8,12,16,20,24,30):
            print(blocks,'blocks',blocks*12,'people',round(power(blocks*4,.5,.25),3),'illustrative power for the primary comparison only')
    elif args.folder is None:ap.error('Specify a private study folder.')
    elif args.command=='init':print(create(args.folder,args.blocks))
    else:print(json.dumps(assess(args.folder,args.command=='screen',args.expected_screen),indent=2))
