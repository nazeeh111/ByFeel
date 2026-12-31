"""Two public repeat panels, presented to the evaluator as arrays without judge IDs."""
from hashlib import sha256
from itertools import product
from pathlib import Path
import gzip
import json
import math
import subprocess
import sys

import chocolates
from cream import first_frame

SOURCES={
    'wine':('ordinal/1a2775c6622ce0fa3ef695cffbb6776d6f7a6501',
            'ff9ce2c15efebd289aa4e3ff1baf0a881bc80e796b96cd6752920fce4bc40a98'),
    'TVbo':('lmerTest/a90e9399c9c7569bd6fdf9e24a48f308ac782f0c',
            '4180cff44258d9efcf01aa2b8d16594e399760242abe1d0ad1ddfa1dff7478f9')
}

def frame(name):
    repo,pin=SOURCES[name]
    path=Path('work/cues',name+'.rda')
    if path.exists():
        raw=path.read_bytes()
    elif sys.argv[1:]==['--fetch']:
        url='https://raw.githubusercontent.com/cran/'+repo+'/data/'+path.name
        raw=subprocess.check_output(['curl','-qfsSL','--proto','=https','--max-time','60',url])
    else:
        raise ValueError('Run python3 -B research/repeat-inputs.py --fetch for the two additional panels.')
    if sha256(raw).hexdigest()!=pin:raise ValueError('Unexpected input '+name)
    if not path.exists():
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('xb') as f:f.write(raw)
    return first_frame(gzip.decompress(raw),name,sole=True)

def wine():
    f=frame('wine')
    assert len(f['response'])==72
    rows={}
    for i,(who,b) in enumerate(zip(f['judge'],f['bottle'],strict=True)):
        # Sorted bottle numbers occur in pairs for each treatment.
        t=list(product(('cold','warm'),('no','yes')))[(int(b)-1)//2]
        assert (f['temp'][i],f['contact'][i])==t
        rows[who,int(b)]=f['response'][i]
    assert len(rows)==72 and all(map(math.isfinite,rows.values()))
    return [[{'Bitterness':[rows[who,j] for j in range(first,9,2)]} for first in (1,2)]
            for who in sorted(set(f['judge']))]

def screens():
    f=frame('TVbo')
    assert len(f['Assessor'])==192
    pos={(a,r,t,p):i for i,(a,r,t,p) in enumerate(zip(f['Assessor'],f['Repeat'],f['TVset'],f['Picture'],strict=True))}
    assert len(pos)==192
    keys=list(product(('TV1','TV2','TV3'),('1','2','3','4')))
    return [[{k:[f[k][pos[a,r,t,p]] for t,p in keys] for k in ('Sharpness','Contrast')} for r in ('0','1')]
            for a in sorted(set(f['Assessor']))]

if __name__=='__main__':
    d=dict(chocolate=chocolates.read(),bottles=wine(),pictures=screens())
    assert [len(v) for v in d.values()]==[29,9,8]
    if sys.argv[1:]==['--fetch']:
        print('Three pinned tables verified. No scoring yet.')
    else:
        print(json.dumps(d,separators=(',',':'),allow_nan=False))
