"""Download just the labeled records used for the gap test, from a fixed revision."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import json, runpy
src=runpy.run_path(str(Path(__file__).with_name('water-inputs.py')))
tree=Path('work/Water-Filling-Level.json')
if not tree.exists():
    tree.parent.mkdir(parents=True,exist_ok=True)
    tree.write_bytes(src['load']('https://api.github.com/repos/GLDKWY/Water-Filling-Level/git/trees/'+src['REV']+'?recursive=1'))
items=json.loads(tree.read_text())
assert not items['truncated'] and items['sha']==src['REV']
lookup={x['path']:x for x in items['tree']}
tasks=[]
for split,begin,end in [('Test',1,30),('Train',1,24),('Train',25,120)]:
    group=split+'_Annotations'
    (src['root']/group).mkdir(parents=True,exist_ok=True)
    tasks.extend(lookup[f'{group}/{i:03d}.csv'] for i in range(begin,end+1))
with ThreadPoolExecutor(max_workers=4) as workers:
    digests=list(workers.map(src['get'],tasks))
print(len(digests),'annotation files checked',sha256(''.join(digests).encode()).hexdigest())
