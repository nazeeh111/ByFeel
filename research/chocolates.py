"""Local replay input. Only the four texture columns and array positions reach the scorer."""
from hashlib import sha256
from pathlib import Path
import json
import lzma
import math
import subprocess
import sys

from cream import first_frame

SOURCE = 'https://raw.githubusercontent.com/cran/SensoMineR/c9a159cb445e538c953d27de54288897882b3c91/data/chocolates.rda'
DIGEST = '7a6038b239254a4d689ffb307420708c1e16dc93f81fb4b92effb3498e988e92'
CUES = ('Crunchy','Melting','Sticky','Granular')

def read():
    path=Path('work/cues/chocolates.rda')
    if path.exists():
        data=path.read_bytes()
    elif sys.argv[1:]==['--fetch']:
        data=subprocess.check_output(['curl','-qfsSL','--proto','=https','--max-time','60',SOURCE])
    else:
        raise ValueError('Run python3 -B research/chocolates.py --fetch to obtain the pinned panel file.')
    if sha256(data).hexdigest()!=DIGEST:
        raise ValueError('Unexpected panel file.')
    if not path.exists():
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('xb') as out:out.write(data)
    frame=first_frame(lzma.decompress(data),'sensochoc')
    assert len(frame)==18 and all(len(v)==348 for v in frame.values())
    index={(p,s,v):i for i,(p,s,v) in enumerate(zip(frame['Panelist'],frame['Session'],frame['Product'],strict=True))}
    assert len(index)==348
    result=[]
    for person in sorted(set(frame['Panelist'])):
        sessions=[]
        for session in ('1','2'):
            ratings={cue:[frame[cue][index[person,session,'choc'+str(j)]] for j in range(1,7)] for cue in CUES}
            assert all(all(math.isfinite(v) for v in row) for row in ratings.values())
            sessions.append(ratings)
        result.append(sessions)
    assert len(result)==29
    return result

if __name__=='__main__':
    people=read()
    print(json.dumps(people,separators=(',',':'),allow_nan=False))
