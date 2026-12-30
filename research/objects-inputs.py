"""Local-only kitchen views for the manually marked object check."""
from pathlib import Path
from runpy import run_path
from hashlib import sha256
from os import environ
import subprocess,sys

source=run_path('research/view-inputs.py')
# One fixed view per task. Selected from sparse previews, without trackers.
corners={'cabinet':(1840,660),'cart':(1344,864),'handover':(1040,820),'tabletop':(1120,1080)}
def extract(names,preview):
    ff=environ.get('FFMPEG','ffmpeg')
    for movie in source['inputs'](Path('research/objects-inputs.txt'),'/HH/video.MP4'):
        task=movie.parents[1].name
        if names and task not in names:continue
        x,y=corners[task]
        dest=source['out']/(task+'-object.rgb')
        if not dest.exists():
            args=['-nostdin','-v','error','-threads','2','-i',str(movie),'-an',
                  '-vf',f'fps=6,crop=1440:1080:{x}:{y},scale=288:216:flags=area',
                  '-pix_fmt','rgb24','-f','rawvideo','-']
            data=subprocess.check_output([ff,*args],timeout=3600)
            assert 12*288*216*3<=len(data)<=500*288*216*3 and len(data)%(288*216*3)==0
            with dest.open('xb') as f:
                f.write(data)
        data=dest.read_bytes()
        print(task,len(data)//(288*216*3),sha256(data).hexdigest(),flush=True)
        if preview:
            picture=dest.with_suffix('.jpg')
            if not picture.exists():
                subprocess.run([ff,'-nostdin','-v','error','-f','rawvideo','-video_size','288x216',
                    '-framerate','6','-pixel_format','rgb24','-i',str(dest),'-vf',
                    r'select=not(mod(n\,6)),scale=164:123,tile=6x7:padding=2','-q:v','3','-frames:v','1',
                    '-n',str(picture)],check=True)
if __name__=='__main__':
    extract([arg for arg in sys.argv[1:] if arg!='--preview'],'--preview' in sys.argv)
