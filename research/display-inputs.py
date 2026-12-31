"""Preserve the other thirteen characteristics until --remaining is requested."""
import importlib.util
import json
import sys
import math
from pathlib import Path
from itertools import product

spec=importlib.util.spec_from_file_location('repeat',Path(__file__).with_name('repeat-inputs.py'))
repeat=importlib.util.module_from_spec(spec)
spec.loader.exec_module(repeat)

if __name__=='__main__':
    f=repeat.frame('TVbo')
    counts=list(zip(f['Assessor'],f['Repeat'],f['TVset'],f['Picture'],strict=True))
    pos={v:i for i,v in enumerate(counts)}
    assert len(pos)==len(counts)==192
    initial=['Sharpness','Contrast']
    rest=[k for k in f if k not in initial+['Assessor','Repeat','TVset','Picture']]
    assert len(rest)==13
    labels=rest if sys.argv[1:]==['--remaining'] else initial
    keys=list(product(('TV1','TV2','TV3'),('0','1')))
    out={k:[[[f[k][pos[who,r,t,p]] for p in ('1','2','3','4')] for t,r in keys]
            for who in sorted(set(f['Assessor']))] for k in labels}
    if not all(math.isfinite(value) for people in out.values() for person in people for row in person for value in row):
        raise ValueError('This replay requires complete assessments.')
    print(json.dumps(out,separators=(',',':'),allow_nan=False))
