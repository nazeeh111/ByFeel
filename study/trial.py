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
import csv, json, secrets

RECIPE = 'Stir cold plain yogurt and add water a little at a time until the sauce feels right.'
ARMS = ('lesson','film','text')
RATERS = ('oak','reed','pine')
PHASES = ('immediate','delayed')
OUTCOME = ['status','finished_utc','width_mm','cross_mm','access','unfamiliar']
KEY = ['code','role','participant','set','arm','phase','kitchen','order','target']
PROTOCOL = 'by-feel-transfer/2'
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
            methods=list(ARMS)
            rng.shuffle(methods)
            for arm in methods:
                serial+=1
                pid=f'N{serial:04d}'
                for phase,kitchen,targets in zip(PHASES,kitchens,[order,order[::-1]]):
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
    check(spec['protocol']==PROTOCOL and spec['recipe']==RECIPE,'Recipe or protocol differs.')
    key,mapping=design(spec['blocks'],spec['seed'])
    plan=presentation_plan(key,spec['seed'])
    check(load_rows(folder/'presentation.csv',PRESENTATIONS)==plan,'Presentation key changed.')
    check(mapping==spec['judge_reference_order'] and spec['digest']==commitment(key,mapping,plan),'Design mismatch.')
    check(load_rows(folder/'organizer.csv',KEY)==key,'Allocation key changed. Preserve it as created.')
    return key,mapping,spec['digest']

def clock(value):
    check(value.endswith('Z'),'Use UTC instants ending in Z.')
    return datetime.fromisoformat(value)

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
            v=ballot[judge,c]
            for field,bucket in [('result',results),('technique',techniques)]:
                answer=v[field]
                check(answer in (['missing'] if missing else ['L','R','tie']),f'Invalid {judge} vote for {c}.')
                target_side='LR'[mapping[judge][field][k].index(t)]
                bucket.append(answer==target_side)
        joint=sum(a and b for a,b in zip(results,techniques))>=2
        if role=='expert':
            expert_hits[k,t]+=int(joint)
        else:
            arm,phase=r['arm'],r['phase']
            compliant=(not missing and o['unfamiliar']=='yes' and o['access']==(arm if phase=='immediate' else 'none'))
            learners[r['participant'],phase].append({'arm':arm,'stratum':r['set'],'teacher':t,'missing':missing,
                'conditions':compliant,'joint':joint,'result':sum(results)>=2,'technique':sum(techniques)>=2,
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
        first,last=times[pid,'immediate'],times[pid,'delayed']
        # Each delayed attempt needs a completed original attempt for the same teacher.
        for entry in learners[pid,phase]:
            row0=next(r for r in learners[pid,'immediate'] if r['teacher']==entry['teacher'])
            if entry['missing']: continue
            i1=learners[pid,phase].index(entry)+1
            late=dict(last)[i1]
            early=dict(first).get(3-i1)
            days=(late-early).total_seconds()/86400 if early else None
            if days is None or not 6<=days<=8:
                events['outside_window_or_no_first_attempt']+=1
                entry['conditions']=False
            if not row0['conditions']: entry['conditions']=False
    summary['events']=dict(events)
    groups=defaultdict(dict)
    endpoints=defaultdict(list)
    for (pid,phase),rows in learners.items():
        check(len(rows)==2 and {e['teacher'] for e in rows}=={'A','B'},'Each novice must attempt both teachers.')
        r=rows[0];arm=r['arm']
        valid=all(e['conditions'] for e in rows)
        score={k:int(valid and all(e[k] for e in rows)) for k in ('joint','result','technique')}
        score['missing']=int(any(e['missing'] for e in rows))
        score['invalid']=int(not valid)
        score['raw_joint']=int(all(e['joint'] for e in rows))
        score['width_errors']=[abs(e['width']-centers[e['kitchen']+e['teacher']]) for e in rows if e['width'] is not None]
        endpoints[phase,arm].append(score)
        groups[phase,r['stratum']][arm]=score
    summary['endpoints']={}
    for (phase,arm),scores in endpoints.items():
        errors=sum((v['width_errors'] for v in scores),[])
        summary['endpoints'][phase+'_'+arm]=dict(n=len(scores),**{k:sum(s[k] for s in scores)
            for k in ['joint','result','technique','missing','invalid','raw_joint']},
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
    if args.command=='plan':
        for blocks in (1,4,8,12,16,20,24,30):
            print(blocks,'blocks',blocks*12,'people',round(power(blocks*4,.5,.25),3),'illustrative power')
    elif args.folder is None:ap.error('Specify a private study folder.')
    elif args.command=='init':print(create(args.folder,args.blocks))
    else:print(json.dumps(assess(args.folder,args.command=='screen',args.expected_screen),indent=2))
