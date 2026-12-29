"""Fetch public raw trajectory text at a pinned revision. No pickle or personal attributes are used."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha1,sha256
from pathlib import Path
import json,subprocess

REV='477ca92bac3325eae420f54a8b3b1a2284a6484f'
folder=Path('work/gestures')
folder.mkdir(parents=True,exist_ok=True)
def fetch(url):
    return subprocess.check_output(['curl','-fsSL','--proto','=https','--max-time','45','--retry','2',url])
tree_path=Path('work/digi.json')
tree=json.loads(tree_path.read_bytes() if tree_path.exists() else fetch('https://api.github.com/repos/CognitiveModeling/DigiLeTs/git/trees/'+REV+'?recursive=1'))
assert not tree['truncated'] and tree['sha']==REV
records=[x for x in tree['tree'] if x['path'].startswith('data/raw/complete/') and x['type']=='blob' and not x['path'].endswith('_info')]
assert len(records)>60
def get(pair):
    i,item=pair
    p=folder/('%03d.txt'%i)
    data=p.read_bytes() if p.exists() else fetch('https://raw.githubusercontent.com/CognitiveModeling/DigiLeTs/'+REV+'/'+item['path'])
    assert len(data)==item['size'] and len(data.splitlines())==620
    assert sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()==item['sha']
    if not p.exists():
        with p.open('xb') as stream: stream.write(data)
    return sha256(data).hexdigest()
if __name__=='__main__':
    with ThreadPoolExecutor(4) as pool: digests=list(pool.map(get,enumerate(records)))
    print(len(digests),'tables verified',sha256(''.join(digests).encode()).hexdigest())
