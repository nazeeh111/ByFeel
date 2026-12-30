"""Check proposed exercises independently, including every allowed mark.

No UI logic or JavaScript imports. Intersect intervals for the latent
quantity directly in doubled units. --audit consumes the rows generated
by fold-replay.mjs and placement-score.mjs.
"""
from hashlib import sha256
from pathlib import Path
from collections import Counter
import json,sys

local=Path('work/line')
report=Path('reports/fold-replay.json')
receipt=Path('reports/fold-audit.json')


def digest(p):
    return sha256(Path(p).read_bytes()).hexdigest()


def expected(key, low, high, n):
    # In the replay the original sheet reads 20.0 cm. Doubled tenths
    # therefore run from 399 to 401, inclusive. Ticks are 1 mm.
    if key==0:  # fraction
        a,b=(2*n-1)*low,(2*n+1)*high
    elif key==1:  # starting edge
        a,b=399*low,401*high
    else:  # distance to the opposite edge
        a,b=(2*n-1)*10000-401*(10000-low),(2*n+1)*10000-399*(10000-high)
    assert 0<a<=b<(2*n-1)*10000
    assert b-a<=1800*(2*n-1)
    return a//20000,-(-b//20000)


def check_other_rules(rule,n,m,a,b,c,d):
    tests=0
    for x in range(a,b+1):
        for y in range(c,d+1):
            # The two hidden quantities would need overlapping intervals.
            # Test equality too. Either way of rounding a tie is allowed.
            if rule!=0:
                assert (2*x+1)*(2*m+1)<(2*y-1)*(2*n-1) or (2*y+1)*(2*n+1)<(2*x-1)*(2*m-1)
            if rule!=1:
                assert abs(x-y)>1
            if rule!=2:
                assert abs((n-x)-(m-y))>2
            tests+=2
    return tests


def replay(data):
    path=local/'folds.txt'
    assert digest(path)==data['rowsDigest']
    source=local/'full.txt'
    assert digest(source)==json.loads(Path('reports/placement-audit.json').read_text())['rowDigest']
    evidence=source.read_text().splitlines()
    seen=set()
    first,second=Counter(),Counter()
    tests=0
    for row in path.read_text().splitlines():
        index,lo,at,hi,j,k,n,m,a,b,c,d,e,f,g,h=map(int,row.split())
        assert [lo,at,hi]==list(map(int,evidence[index-1].split()[-3:]))
        assert 1<=index<=3416 and 0<=j<k<=2 and (index,j,k) not in seen
        seen.add((index,j,k))
        assert 50<=n<m<=800 and n%10==m%10==0
        first[n//10]+=1
        second[m//10]+=1
        for depth,low1,high1,low2,high2 in [(n,a,b,c,d),(m,e,f,g,h)]:
            assert (low1,high1)==expected(j,lo,hi,depth)
            assert (low2,high2)==expected(k,lo,hi,depth)
            assert 0<min(low1,low2)<=max(high1,high2)<depth
            assert low2-high1>=2 or low1-high2>=2
        tests+=check_other_rules(j,n,m,a,b,e,f)
        tests+=check_other_rules(k,n,m,c,d,g,h)
    assert data['first']=={str(s):n for s,n in first.items()}
    assert data['second']=={str(s):n for s,n in second.items()}
    return {'plans':len(seen),'integerComparisons':tests}


def main():
    data=json.loads(report.read_text())
    files=[report,'reports/placement-audit.json','research/check-folds.py']
    pins={str(k):digest(k) for k in files}
    if '--audit' in sys.argv:
        audit={'scope':'Conditional arithmetic check. Every integer pair in both answer bands against both alternative quantities for the proposed sizes.',
               'sha256':pins,**replay(data)}
    else:
        audit=json.loads(receipt.read_text())
    assert audit['sha256']==pins and audit['plans']==data['all']['offered']>0
    assert audit['integerComparisons']>=4*audit['plans']
    if '--write' in sys.argv and '--audit' in sys.argv:
        receipt.write_text(json.dumps(audit,indent=2)+'\n')
    else:
        assert audit==json.loads(receipt.read_text())
    print(audit['plans'],'constructed tests and',audit['integerComparisons'],'ruler continuation checks')


if __name__=='__main__':
    main()
