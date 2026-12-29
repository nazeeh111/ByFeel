"""Independent calculation of timing and held-out response checks.

This file does not import the product model or prediction/evaluation scripts.
Use with NumPy. The R data reader is the only shared parsing dependency.
"""
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median
from itertools import combinations, combinations_with_replacement
import csv,json
import numpy as np
from cream import load

def timing():
    with open('work/metadata.csv',newline='') as f:
        lookup={r['recording_id']:(r['person_id'],r['environment_id']) for r in csv.DictReader(f)}
    with open('work/steps.csv',newline='') as f:
        rows=list(csv.DictReader(f))
    def key(r):
        return r['recording_id'],r['step_id']
    flagged={key(r)[0] for r in rows if r['has_errors']!='False'}
    n=Counter(map(key,rows))
    buckets=defaultdict(list)
    for r in rows:
        rid,step=key(r)
        start,end=float(r['start_time']),float(r['end_time'])
        if rid not in flagged and n[rid,step]==1 and end>start>=0:
            buckets[rid.partition('_')[0],step].append((*lookup[rid],end-start))
    individual=[]; pooled=[]
    for group in buckets.values():
        m=len(group)
        valid=np.array([[a!=x and b!=y for (a,b,_) in group] for (x,y,_) in group])
        assert valid.shape==(m,m) and np.array_equal(valid.T,valid)
        duration=np.array([x[-1] for x in group])
        individual.extend(np.abs(duration[np.newaxis,:]/duration[:,np.newaxis]-1)[valid])
        pooled.extend(abs(median(duration[mask])/d-1) for mask,d in zip(valid,duration) if np.any(mask))
    result=json.loads(Path('reports/timing.json').read_text())
    assert len(individual)==result['directed_pairs'] and len(pooled)==result['matched_targets']
    np.testing.assert_allclose([median(individual),median(pooled)],
        [result['median_absolute_relative_error_single'],result['median_absolute_relative_error_group']])
    return [len(individual),median(individual),median(pooled)]

def predict(hyps, prior, truth, t, rounds):
    # Matrix of the cost of each action for every hypothesized profile.
    damage=np.abs(hyps[:,t,None]-np.arange(-1,2))
    available=np.ones(9,bool)
    available[t]=False
    weights=prior.copy()
    out=[]
    for r in range(rounds+1):
        cost=weights@damage
        # Match the product tie break, which favors the middle decision.
        out.append(0 if cost[1]<=cost.min()+1e-12 else int(np.argmin(cost))-1)
        if r==rounds: break
        # Expected loss after each possible noisy reply. No query entropy.
        risks=np.zeros(9)
        for answer in [-1,0,1]:
            likelihood=np.where(hyps==answer,.88,.06)
            risks+=np.min((likelihood.T*weights)@damage,axis=1)
        risks[~available]=np.inf
        i=int(np.flatnonzero(risks<=risks.min()+1e-10)[0])
        assert i!=t and available[i]
        weights*=np.where(hyps[:,i]==truth[i],.88,.06)
        weights/=weights.sum()
        available[i]=False
    return out

def replay():
    data=load('work/cream_id.rda')
    people=list(dict.fromkeys(r['juge'] for r in data))
    foods=sorted(set(r['produit'] for r in data))
    pairs={(r['juge'],r['produit']):r for r in data}
    x=np.array([[pairs[p,f]['fermete'] for f in foods] for p in people])
    y=np.array([[pairs[p,f]['id_fermete'] for f in foods] for p in people])
    labels=np.where(abs(x-y)<=1,0,np.sign(x-y)).astype(int)
    probes=np.arange(9)
    bands=np.array([np.where(probes<l,-1,np.where(probes<r,0,1))
                    for l,r in combinations_with_replacement(range(10),2)])
    scores=defaultdict(list)
    for u in range(86):
        donor=(u+43)%86
        for mode in ('main','ablation'):
            keep=np.ones(86,bool);keep[u]=False
            if mode=='ablation': keep[donor]=False
            order=np.argsort(x[keep].sum(axis=0),kind='stable')
            ref=labels[keep][:,order]
            truth=labels[u,order]
            h=np.vstack((bands,ref))
            w=np.concatenate((np.full(len(bands),.5/len(bands)),np.full(len(ref),.5/len(ref))))
            for target in range(9):
                def add(name,action):
                    scores[mode+'_'+name].append(abs(truth[target]-action))
                add('group',int(np.median(ref[:,target])))
                history=predict(h,w,truth,target,3)
                if mode=='main':
                    add('cohort',history[-1])
                    base=predict(bands,np.full(len(bands),1/len(bands)),truth,target,3)
                    add('active',base[-1])
                    add('initial',base[0])
                else:
                    for name,pred in zip(('zero','one','two','three'),history):add(name,pred)
                    add('otherPerson',predict(h,w,labels[donor,order],target,3)[-1])
    primary=json.loads(Path('reports/panel.json').read_text())['results'][0]['summary']
    controls=json.loads(Path('reports/ablation.json').read_text())['summary']
    actual={k:[sum(map(int,v)),v.count(0)] for k,v in scores.items()}
    print('Per-method [sum of distances, exact hits], each over 774 attempts:',actual,flush=True)
    for key,value in actual.items():
        split,name=key.split('_')
        ref=(primary if split=='main' else controls)[name]
        np.testing.assert_allclose(np.array(value)/774,[ref['loss'],ref['accuracy']],rtol=0,atol=1e-10,err_msg=key)
    return actual

if __name__=='__main__':
    print('Timing audit',timing(),flush=True)
    print('Firmness audit',replay())
