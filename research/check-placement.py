"""Verify measurement rows, per-source errors and cross-view calls.

The default check needs only published summaries. --audit needs the six
previously verified numeric tables and rows from placement-score.mjs.
"""
from collections import defaultdict
from pathlib import Path
from statistics import fmean
from hashlib import sha256
from math import floor
import json, os, subprocess, sys

root = Path('work/line')
saved = Path('reports/placement-audit.json')
result = Path('reports/placement.json')


def sha(name):
    return sha256(Path(name).read_bytes()).hexdigest()


def new_table(name):
    seq = list(map(float, (root/'zhang'/(name+'.txt')).read_text().split()))
    assert len(seq)==512
    return list(zip(seq[::2],seq[1::2]))


def input_boards():
    for name, points in json.loads(Path('reports/board-points.json').read_text()).items():
        yield name, [(i%9,i//9) for i in range(54)], points
    physical = new_table('Model')
    for i in range(1,6):
        name = 'data'+str(i)
        points = [[floor(x*288/640+.5),floor((479-y)*216/480+.5)] for x,y in new_table(name)]
        yield name, physical, points


def assignments(model, observations):
    for axis in (0,1):
        u = [p[axis] for p in model]
        v = [p[1-axis] for p in model]
        start, end, left, right = min(u),max(u),min(v),max(v)
        image = dict(zip(zip(u,v),observations))
        corners = image[start,left]+image[start,right]+image[end,right]+image[end,left]
        for x,y,p in zip(u,v,observations):
            if start<x<end and left<y<right:
                yield axis, corners+p, (x-start)/(end-start)


def ordinary_error(pts,t):
    def cross(a,b,c):
        return (a[0]-c[0])*(b[1]-c[1])-(a[1]-c[1])*(b[0]-c[0])
    a,b,d,c,p = list(zip(pts[::2],pts[1::2]))
    ratio=(cross(a,b,p)/cross(d,c,p))*(cross(d,c,a)/cross(a,b,d))*(cross(d,c,b)/cross(a,b,c))
    return abs(t-ratio/(1+ratio))


def side(a,b):
    if None in (a,b):
        return 0
    return int(a[1]<b[0])-int(a[0]>b[1])


def equal(records):
    wrong=0
    for a in records.values():
        for b in records.values():
            if a is not b:
                for (_,x,r),(_,y,s) in zip(a,b,strict=True):
                    assert x==y
                    wrong+=bool(side(r,s))
    return wrong


def audit(report):
    raw = (root/'full.txt').read_bytes()
    exe = root/'placement-audit'
    subprocess.run([os.environ.get('CXX','c++'),'-O3','-std=c++17','-Wall','-Wextra','-Werror',
                    'research/placement-bounds.cpp','-o',str(exe)],check=True,timeout=360)
    answer = subprocess.run([str(exe)],input=raw,check=True,capture_output=True,timeout=2700)
    print(answer.stdout.decode().strip(),flush=True)
    pairs = iter(raw.decode().splitlines())
    old,new = defaultdict(list),defaultdict(list)
    computed,total = 0,0
    for name,model,measured in input_boards():
        rows = (new if name.startswith('data') else old)[name]
        errors = []
        for axis,expected,t in assignments(model,measured):
            key,*line = next(pairs).split()
            *points,low,mid,high = map(int,line)
            assert name==key and points==expected
            errors.append(ordinary_error(points,t))
            total+=1
            if mid>=0:
                computed+=1
            keep = 0<low<=mid<=high<10000 and high-low<=1800
            rows.append((axis,t,(low,high) if keep else None))
        summary = report['photos'][name]
        assert abs(summary['center']['mean']-fmean(errors))<1e-9
        assert abs(summary['center']['max']-max(errors))<1e-9
        assert summary['box']['usable']==sum(r is not None for _,_,r in rows)
        assert summary['box']['outside']==sum(r is not None and not r[0]<=t*10000<=r[1] for _,t,r in rows)
    assert next(pairs,None) is None
    between = {k:dict(right=0,open=0,wrong=0) for k in ('all','near','apart')}
    for left in old.values():
        for right in new.values():
            for i,t,a in left:
                for j,u,b in right:
                    if i!=j:
                        continue
                    call = side(a,b)
                    key = 'open' if not call else 'right' if call*(u-t)>0 else 'wrong'
                    between['all'][key]+=1
                    if abs(u-t)<=.02+1e-12:
                        between['near'][key]+=1
                    if abs(u-t)>=.2-1e-12:
                        between['apart'][key]+=1
    return {'rows':total,'computed':computed,'between':between,'falseEqual':[equal(old),equal(new)],
            'rowDigest':sha256(raw).hexdigest()}


def main():
    data = json.loads(result.read_text())
    files=['research/check-placement.py','research/placement-bounds.cpp',result]
    pins={str(k):sha(k) for k in files}
    if '--audit' in sys.argv:
        record = dict(scope='Integer coefficient bounds and separate Python counts on measured grid points.',
                      sha256=pins,**audit(data))
    else:
        record=json.loads(saved.read_text())
    assert record['sha256']==pins
    assert record['rows']==sum(x['n'] for x in data['photos'].values())==3416
    assert record['computed']==sum(x['box']['computed'] for x in data['photos'].values())
    assert record['falseEqual']==[data[k]['scores']['guard']['wrong'] for k in ['sameDevelopment','sameNew']]
    assert record['between']=={k:v['guard'] for k,v in data['between'].items()}
    if '--audit' in sys.argv and '--write' in sys.argv:
        saved.write_text(json.dumps(record,indent=2)+'\n')
    else:
        assert record==json.loads(saved.read_text())
    print('Verified',record['rows'],'point ranges and counts across collections',record['between']['all'])


if __name__=='__main__':
    main()
