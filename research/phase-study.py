"""Compare noisy interval estimates on the development set only."""
import json, statistics
from pathlib import Path
data=json.loads(Path('reports/water-train.json').read_text())['results']
values=[v for v in data if 'checks' in v]
def evaluate(method):
    errs=[]
    for v in values:
        errors=[]
        for r in v['checks']:
            if r['estimate'] is None:continue
            p,t=r['pitch']/100,r['clock']/100
            errors.append(abs(100*method(p,t,v)-r['truth']))
        errs.append(statistics.mean(errors))
    return round(statistics.mean(errs),3)
for alpha in [0,.25,.5,.75,1]:
    print('pitch weight',alpha,'error',evaluate(lambda p,t,v:alpha*p+(1-alpha)*t))
