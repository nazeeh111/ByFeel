"""Get six public numeric tables. No photographs, scripts or archives."""
from pathlib import Path
from hashlib import sha1
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor

base = 'https://raw.githubusercontent.com/simonwan1980/A-flexible-new-technique-for-camera-calibration/'
commit = 'd8faf99f024167e7e5da9151dc30d482463662f2'
root = Path('work/line/zhang')


def read(row):
    name, limit, blob = row.split()
    if not re.fullmatch(r'(Model|data[1-5])\.txt', name) or not 3000 < int(limit) < 12000:
        raise ValueError('Review file list')
    path = root/name
    if path.is_symlink():
        raise ValueError(name)
    exists = path.exists()
    data = path.read_bytes() if exists else subprocess.check_output([
        'curl','-qfsSL','--max-time','100','--proto','=https','--retry','1',
        '--max-filesize',limit,base+commit+'/Matlab/'+name],timeout=240)
    if len(data) != int(limit) or sha1(('blob '+limit+'\0').encode()+data).hexdigest() != blob:
        raise ValueError('Unexpected file contents in '+name)
    values = [float(x) for x in data.split()]
    if len(values)!=512 or not all(-1000 < v < 1000 for v in values):
        raise ValueError('Expected 256 point pairs in '+name)
    if not exists:
        with path.open('xb') as f:
            f.write(data)
    return values


def inputs():
    if root.resolve()!=root.absolute():
        raise ValueError('Use the project working directory')
    root.mkdir(exist_ok=True,parents=True)
    rows = Path('research/placement-inputs.txt').read_text().splitlines()
    assert [r.split()[0] for r in rows]==['Model.txt']+[f'data{i}.txt' for i in range(1,6)]
    with ThreadPoolExecutor(max_workers=3) as workers:
        return list(workers.map(read,rows))


if __name__=='__main__':
    print(len(inputs()),'checked tables of 256 points each')
