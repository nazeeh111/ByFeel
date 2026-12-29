"""Prepare local decoded research photographs, keeping them out of the app."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256,sha1
from pathlib import Path
import json,subprocess,os

version='cd6a390d4be8da67d7a0d3669ecfd304695db6a0'
root=Path('work/toast')
root.mkdir(parents=True,exist_ok=True)
def load(url):return subprocess.check_output(['curl','--proto','=https','-fsSL','--max-time','40',url])
treepath=Path('work/toast.json')
tree=json.loads(treepath.read_bytes() if treepath.exists() else load('https://api.github.com/repos/maianumerosky/computer_vision_toast/git/trees/'+version+'?recursive=1'))
assert tree['sha']==version and not tree['truncated']
def get(r):
    p=root/Path(r['path']).name
    data=p.read_bytes() if p.exists() else load('https://raw.githubusercontent.com/maianumerosky/computer_vision_toast/'+version+'/'+r['path'])
    assert sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()==r['sha']
    if not p.exists():
        with p.open('xb') as f:f.write(data)
    decoded=subprocess.check_output([os.environ.get('FFMPEG','ffmpeg'),'-nostdin','-v','error','-i',str(p),'-vf','scale=320:320:force_original_aspect_ratio=decrease,pad=320:320:(ow-iw)/2:(oh-ih)/2','-pix_fmt','rgba','-f','rawvideo','pipe:1'])
    assert len(decoded)==4*320**2
    p.with_suffix('.rgba').write_bytes(decoded)
    print(p.stem,sha256(data).hexdigest())
with ThreadPoolExecutor(3) as pool:list(pool.map(get,[r for r in tree['tree'] if r['path'].endswith('.jpg')]))
