"""Fetch just the pinned annotation files and prepare small, local RGBA inputs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from hashlib import sha1,sha256
from base64 import b64decode
import os,json,subprocess,argparse,math

REV='6839cbcdb2727f9d05311d1f94b7ce3678cca052'
REPO='yanntrividic/glass-computer-vision'
root=Path('work/levels')
def load(url):
    return subprocess.check_output(['curl','--proto','=https','--fail','--silent','--show-error','--max-time','80','--retry','2',url])
def fetch(item):
    dest=root/Path(item['path']).name
    data=dest.read_bytes() if dest.exists() else load('https://raw.githubusercontent.com/'+REPO+'/'+REV+'/'+item['path'])
    if sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()!=item['sha']:
        raise ValueError('Unexpected upstream file '+item['path'])
    if not dest.exists():
        with dest.open('xb') as f:f.write(data)
    d=json.loads(data)
    r={'id':int(dest.stem),'source':item['path'],'sha':sha256(data).hexdigest()}
    if not d.get('imageData'):return {**r,'skipped':'no embedded picture'}
    pixels=b64decode(d['imageData'])
    r['image']=sha256(pixels).hexdigest()
    g=[s['points'] for s in d['shapes'] if s['label']=='glass']
    ell=[s['points'] for s in d['shapes'] if s['label']=='ellipse']
    if len(g)!=1 or len(ell)!=1:
        return {**r,'skipped':'annotation count '+str((len(g),len(ell)))}
    x,y=zip(*g[0],strict=True)
    _,line=zip(*ell[0],strict=True)
    # Geometry of the glass only, like the two taps. The level is an evaluation label.
    W,H=d['imageWidth'],d['imageHeight']
    scale=min(1,900/max(W,H))
    w,h=math.floor(W*scale+.5),math.floor(H*scale+.5)
    center=(min(x)+max(x))*.5*w/W
    top,bottom=min(y)*h/H,max(y)*h/H
    truth=((max(line)+min(line))/2-min(y))/(max(y)-min(y))
    if bottom-top<40 or max(W,H)>10000 or h*w>810000:return {**r,'skipped':'unusable dimensions'}
    decoded=subprocess.check_output([os.environ.get('FFMPEG','ffmpeg'),'-v','error','-nostdin',
        '-protocol_whitelist','pipe','-f','image2pipe','-i','pipe:0','-vf',f'scale={w}:{h}:flags=bilinear',
        '-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'],input=pixels,timeout=30)
    assert len(decoded)==4*w*h
    dest.with_suffix('.rgba').write_bytes(decoded)
    return {**r,'w':w,'h':h,'center':center,'top':top,'bottom':bottom,'truth':truth}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('split',choices=['train','validation','test'])
    args=parser.parse_args()
    root.mkdir(parents=True,exist_ok=True)
    treepath=Path('work/glass-computer-vision-tree.json')
    if not treepath.exists():
        treepath.write_bytes(load('https://api.github.com/repos/'+REPO+'/git/trees/'+REV+'?recursive=1'))
    tree=json.loads(treepath.read_bytes())
    if tree['sha']!=REV or tree['truncated']:raise ValueError('Use the pinned file list')
    items=[r for r in tree['tree'] if r['path'].startswith('img/'+args.split+'/') and r['path'].endswith('.json')]
    with ThreadPoolExecutor(max_workers=3) as pool:
        rows=list(pool.map(fetch,items))
    rows.sort(key=lambda r:r['id'])
    (root/(args.split+'.json')).write_text(json.dumps(rows,indent=2)+'\n')
    print(args.split,len(rows),'available, skipped',[(r['id'],r['skipped']) for r in rows if 'skipped' in r])
if __name__=='__main__':main()
