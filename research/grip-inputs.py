"""Make small local visual test crops. Source movies never enter a release."""
from pathlib import Path
from hashlib import sha256
from runpy import run_path
from os import environ
import sys,subprocess

repo=run_path('research/view-inputs.py')
folder=repo['out']
crops={
    'react':'960:720:1000:550',
    'cabinet':'1536:1152:1450:700',
    'cart':'1536:1152:960:630',
    'handover':'1536:1152:950:600',
    'tabletop':'1536:1152:960:870'
}

def prepare(names):
    for movie in repo['inputs'](Path('research/grip-inputs.txt'),'/HR/video.MP4'):
        task=movie.parents[1].name
        dest=folder/(task+'-288.rgb')
        if names and task not in names:
            continue
        if not dest.exists():
            filters='fps=12,crop='+crops[task]+',scale=288:216:flags=area'
            data=subprocess.check_output([environ.get('FFMPEG','ffmpeg'),'-nostdin','-v','error',
                '-threads','3','-i',str(movie),'-an','-vf',filters,'-pix_fmt','rgb24',
                '-f','rawvideo','-'],timeout=1800)
            assert 24*288*216*3 <= len(data) <= 300*288*216*3 and len(data)%(288*216*3)==0
            with dest.open('xb') as f:
                f.write(data)
        size=dest.stat().st_size
        assert size%(288*216*3)==0
        print(dest,size,sha256(dest.read_bytes()).hexdigest(),flush=True)

if __name__=='__main__':
    prepare(sys.argv[1:])
