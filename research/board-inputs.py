"""Fetch just the public checkerboard photographs identified by Git blob ID."""
from pathlib import Path
from hashlib import sha1
from concurrent.futures import ThreadPoolExecutor
import re,subprocess

revision='53d52fcf5008fbf4a577beec21bc67b8e025111a'
source='https://raw.githubusercontent.com/opencv/opencv/'+revision+'/samples/data/'
folder=Path('work/boards')
index=Path('research/boards.txt')
def fetch(line):
    name,size,blob=line.split()
    assert re.fullmatch('(left|right)[01][0-9][.]jpg',name)
    assert 6000<int(size)<120000
    target=folder/name
    exists=target.exists()
    data=target.read_bytes() if exists else subprocess.check_output(
        ['curl','-qfsSL','--proto','=https','--proto-redir','=https',
         '--max-time','180','--retry','1','--max-filesize',size,source+name])
    assert len(data)==int(size) and sha1(('blob '+size+'\0').encode()+data).hexdigest()==blob
    if not exists:
        folder.mkdir(parents=True,exist_ok=True)
        with target.open('xb')as f:
            f.write(data)
    return target

def images():
    lines=index.read_text().splitlines()
    assert len(lines)==26 and len({r.split()[0] for r in lines})==26
    with ThreadPoolExecutor(max_workers=2)as pool:
        yield from pool.map(fetch,lines)

if __name__=='__main__':
    for p in images():print('Verified',p.name,flush=True)
