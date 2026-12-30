"""Independent primary replay. Eliminate the longer vector's error first.

In contrast to the JS bound on a circle around the longer vector this uses
a circle around the SHORTER vector. No browser or product code is loaded.
"""
from pathlib import Path
from hashlib import sha256
from cmath import rect
from math import sin, pi, isfinite, dist, floor
from itertools import product
import json, sys

ROOT = Path('work/twins')
R = 5.76  # maximum error of one hand relative to its reference
K = 1.25
C, S = (K - 1/K)/2, (K + 1/K)/2

def robust(x,y):
    a,b = sorted((x,y), key=abs, reverse=True)
    if abs(a) - abs(b) <= 2*R:
        return False
    # a' may move in its disk, so its smallest possible distance to a
    # circle center is max(0, |a - center| - R). Both signs must hold.
    def margin(v):
        return min(abs(a + 1j*C*v), abs(a - 1j*C*v)) - R - S*abs(v)
    if margin(b)>K*R + 1e-10:
        return True
    if margin(b)<-1e-10:
        return False
    # For any position along a ray, |a +/- icv| grows no faster
    # than C times the radius. S>C. The minimum is on the boundary.
    for n in (24,96,384,1536,6144,24576,98304):
        m = min(margin(b + rect(R, (2*j+1)*pi/n)) for j in range(n))
        if m < -1e-10:
            return False
        if m > 2*K*R*sin(pi/(2*n)) + 1e-10:
            return True
    raise ArithmeticError('The independent check could not resolve this pair')

def read(path,hashvalue):
    bits=path.read_bytes()
    assert sha256(bits).hexdigest()==hashvalue
    return json.loads(bits)

def primary(kind,sources):
    hh = kind=='HH'
    rows = [dict(correct=0, wrong=0, onTie=0, open=0) for _ in range(4)]
    tasks = {}
    total = seen = ties = 0
    for path,digest in sources:
        if '/'+kind+'/' not in path:
            continue
        raw=read(ROOT/path,digest)
        counts = tasks[path.split('/')[1]]=dict(segments=0,eligible=0,sharedCalls=0,sharedWrong=0)
        for who,side in product((1,2) if hh else (1,), (8,15) if hh else (9,10)):
            positions=[]
            for frame in raw['Person_'+str(who)][::60]:
                m,t=frame[3 if hh else 0],frame[side]
                if (m and t and any(m) and any(t) and all(map(isfinite,m+t))
                      and .06<=dist(m,t)<=1.1):
                    positions.append(complex(t[0]-m[0], t[2 if hh else 1]-m[2 if hh else 1]))
                else:
                    positions.append(None)
            for x,y in zip(positions,positions[1:]):
                counts['segments']+=1
                total+=1
                if x is None or y is None:
                    continue
                counts['eligible']+=1
                for j in range(8):
                    def project(value,mark):
                        pos = value*rect(120,j*pi/8)
                        center=complex(144+(-1)**j*pos.real,144+.8*pos.imag)
                        moved=center+rect(1.5,((5*seen+3*j+7*mark)%16)*pi/8)
                        return complex(floor(moved.real+.5),floor(moved.imag+.5))
                    a=project(x,1)-project(0,0)
                    b=project(y,3)-project(0,2)
                    u,v=sorted((abs(a),abs(b)))
                    gap=abs(x)-abs(y)
                    tie=abs(gap)<=1e-9
                    ties+=tie
                    success=not tie and (abs(a)-abs(b))*gap>0
                    for k,call in enumerate((v>u, v-u>2*R, v-R>K*(u+R), robust(a,b))):
                        row=rows[k]
                        if not call:
                            row['open']+=1
                            continue
                        row['correct' if success else 'wrong']+=1
                        row['onTie']+=tie
                        if k==3:
                            counts['sharedCalls']+=1
                            counts['sharedWrong']+=int(not success)
                seen+=1
    return total, seen, tasks, ties, dict(zip(('seen','taps','lengths','shared'),rows))

def verify(filename):
    record=json.loads(Path(filename).read_text())
    sources=[(a,c) for a,b,c in (row.split() for row in Path('research/view-inputs.txt').read_text().splitlines())]
    for name in ('HH','HR'):
        panel=record['panels'][name]
        total,seen,tasks,ties,rows=primary(name,sources)
        target=panel['summary']['fifth']
        assert (total,seen,tasks,ties)==(panel['raw'],panel['count'],panel['tasks'],target['targetTies']), (tasks,panel['tasks'])
        assert rows==target['policies'], (rows,target['policies'])
        print(name,'primary replay matches all four methods,',seen,'intervals and',rows['shared']['correct'],'correct shared-view calls.')

if __name__=='__main__':
    verify(sys.argv[1] if len(sys.argv)>1 else 'reports/views.json')
