"""Retrieve only the official labeled water pours. No repository code is run."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha1, sha256
from pathlib import Path
from argparse import ArgumentParser
import json,subprocess
REV='659739dce72d5ce57fb2acc7591e0838a247d18a'
root=Path('work/level')
def load(url):
    return subprocess.check_output(['curl','-sSfL','--proto','=https','--max-time','50','--retry','2',url])
def get(record):
    name=record['path']
    path=root/name
    data=path.read_bytes() if path.exists() else load('https://raw.githubusercontent.com/GLDKWY/Water-Filling-Level/'+REV+'/'+name)
    if len(data)!=record['size'] or sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()!=record['sha']:
        raise ValueError('Unexpected file '+name)
    if not path.exists():
        with path.open('xb') as out: out.write(data)
    return sha256(data).hexdigest()
if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('split',choices=['train','test'])
    parser.add_argument('--limit',type=int)
    opts=parser.parse_args()
    tree=Path('work/Water-Filling-Level.json')
    if not tree.exists():tree.write_bytes(load('https://api.github.com/repos/GLDKWY/Water-Filling-Level/git/trees/'+REV+'?recursive=1'))
    items=json.loads(tree.read_text())
    assert not items['truncated'] and items['sha']==REV
    lookup={x['path']:x for x in items['tree']}
    tasks=[]
    for group,ext in [(opts.split+'_audio','wav'),(opts.split.title()+'_Annotations','csv')]:
        (root/group).mkdir(parents=True,exist_ok=True)
        n=opts.limit or (30 if opts.split=='test' else 120)
        tasks.extend([lookup[f'{group}/{i:03d}.{ext}'] for i in range(1,n+1)])
    with ThreadPoolExecutor(max_workers=4) as workers: digs=list(workers.map(get,tasks))
    print(opts.split,len(digs),'files verified',sha256(''.join(digs).encode()).hexdigest())
