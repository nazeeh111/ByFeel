"""Verify the recorded counts starting only with the detected intersections.

With --audit, compile the independent integer enumeration into an ignored
working folder. For a separate photo replay, run board-corners.py first
and pass --images. No external program is run on a normal summary check.
"""
from pathlib import Path
import os, json, hashlib, subprocess, sys

def read(path):
    return json.loads(Path(path).read_text())

def verify(audit=False,images=False):
    score=read('reports/boards.json')
    positions=read('reports/board-points.json')
    assert list(score['photos'])==list(positions) and len(positions)==26
    if images:
        generated=read('work/boards/grids.json')
        for name,item in generated.items():
            assert item['n']==54 and item['points']==positions[name],name
        assert list(generated)==list(positions)
    assert all(len(set(map(tuple,p)))==54 for p in positions.values())
    raw=''.join(name+' '+' '.join(str(k)for pt in pts for k in pt)+'\n' for name,pts in positions.items())
    label='reports/board-audit.json'
    def digest(file):return hashlib.sha256(Path(file).read_bytes()).hexdigest()
    files=['research/check-boards.py','research/board-audit.cpp','reports/board-points.json','reports/boards.json']
    if audit:
        folder=Path('work/boards')
        folder.mkdir(parents=True,exist_ok=True)
        program=folder/'audit'
        subprocess.run([os.environ.get('CXX','c++'),'-O3','-std=c++17','-Wall','-Wextra','-Werror',
                        'research/board-audit.cpp','-o',str(program)],check=True,timeout=600)
        result=subprocess.run([str(program)],input=raw,capture_output=True,text=True,timeout=1800,check=True)
        rows={x.split()[0]:list(map(int,x.split()[1:]))for x in result.stdout.splitlines()}
        proof={'method':'Independent signed integer enumeration with corner perturbations of up to 2.88 pixels per axis.',
               'sha256':{p:digest(p)for p in files},'rows':rows}
    else:
        proof=read(label)
        assert proof['sha256']=={p:digest(p)for p in files}
        rows=proof['rows']
    assert list(rows)==list(positions)
    for name,(right,wrong,abstain,false,level) in rows.items():
        a=score['photos'][name]
        assert a['between']['parallel']==dict(right=right,wrong=wrong,open=abstain),name
        assert a['same']['parallel']==dict(right=0,wrong=false,open=level-false),name
        assert right+wrong+abstain==2484 and level==498
    total=list(map(sum,zip(*rows.values())))
    print('26 grids, toward / wrong / open / sideways calls / sideways comparisons',total)
    if audit:
        if '--write' in sys.argv:Path(label).write_text(json.dumps(proof,indent=2)+'\n')
        else:assert read(label)==proof
if __name__=='__main__':
    verify('--audit' in sys.argv,'--images' in sys.argv)
