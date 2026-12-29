"""Read only the fixed gesture logs. The project archive intentionally excludes the trial files."""
from hashlib import sha256
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile
import io, json, re, subprocess

URL = 'https://codeload.github.com/Namita-Namita/HCIRA_Project1_Part3/zip/61b772613b439b7001588a39f919bcba83da4d95'
DIGEST = '4997b299b9bc096c3bf5dec81fd90a6f7a4ede3db0e76ac89dd60112a5f51645'
def source():
    root=Path('work')
    root.mkdir(exist_ok=True)
    p=root/'alternate-speeds.zip'
    data=p.read_bytes() if p.exists() else subprocess.check_output(
        ['curl','-qfsSL','--proto','=https','--max-filesize','33000000','--max-time','90',URL])
    with ZipFile(io.BytesIO(data)) as z:
        files=sorted(i for i in z.namelist() if '/xml_logs/' in i and i.endswith('.xml'))
        assert len(files)==len(set(files))==5280 and sum(z.getinfo(i).file_size for i in files)==16534593
        assert sha256(b''.join(sha256(z.read(p)).digest() for p in files)).hexdigest()==DIGEST
        if not p.exists():
            with p.open('xb')as f:f.write(data)
        for path in files:
            _,folder,who,speed,key=path.split('/')
            if who=='s01 (pilot)': continue
            assert folder=='xml_logs' and speed in ('medium','slow','fast')
            who=int(who[1:])
            assert 2<=who<=11
            shape,trial=re.fullmatch(r'([a-z_]+)(\d\d)\.xml',key).groups()
            g=ET.fromstring(z.read(path))
            assert g.tag=='Gesture' and int(g.attrib['Subject'])==who
            assert g.attrib['Speed']==speed and g.attrib['Name']==key[:-4] and int(g.attrib['Number'])==int(trial)
            points=[[int(pt.attrib[k]) for k in ('X','Y','T')] for pt in g.findall('Point')]
            assert int(g.attrib['NumPts'])==len(points)
            # Relative coordinates and time only. No wall time, date or app fields.
            yield [shape,who-2,speed,int(trial)-1,[[x-points[0][0],y-points[0][1],t-points[0][2]] for x,y,t in points]]

if __name__=='__main__':
    rows=list(source())
    assert len(rows)==len({tuple(e[:4]) for e in rows})==4800
    assert len({e[0] for e in rows})==16
    path=Path('work/speeds.json')
    data=json.dumps(rows,separators=(',',':')).encode()
    if path.exists():
        assert path.read_bytes()==data
    else:
        with path.open('xb') as f:f.write(data)
    print(len(rows),'validated inputs',sha256(data).hexdigest())
