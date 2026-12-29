"""Retrieve public inputs only. Existing mismatches are never replaced."""
from pathlib import Path
from hashlib import sha256
import subprocess

ANNOTATIONS='https://raw.githubusercontent.com/CaptainCook4D/annotations/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/'
SITE='https://raw.githubusercontent.com/CaptainCook4D/captain-cook/af85cbb02fbf7e589406936d16e421b0412e2cd6/static/videos/error_categories/'
WATER='https://raw.githubusercontent.com/bpiyush/SoundOfWater/9253107392c8168396f8e7cf405a88dd9b6b6d82/media_assets/'
INPUTS = {
    'pour.mp4':(WATER+'example_video.mp4','d8fc8ac1a2361848735c08f374ca7eca55ae8c50cf8e62986db3bb6e6fa55b71'),
    'pour.json':(WATER+'example_metadata.json','0fd1ed6a9a536c1e511106296064c098f03704d55b4027e07d226cf2eb54894a'),
    'glass.wav':(WATER+'pouring_water_in_a_glass.wav','f6ecff736b758ee9247e31e191890dc2d41ea6f7217517b82f5580bc0e0bdc71'),
    'linkedom.mjs':('https://raw.githubusercontent.com/WebReflection/linkedom/6e2ae0ca56adc00f9e6e7d35971f22d676a454ff/worker.js','0f4d0c736eac11c98c1d7b7a041a0c36c8d5aa706dfeae64d84747d8b333f3d3'),
    'cream_id.rda':('https://raw.githubusercontent.com/cran/SensoMineR/c9a159cb445e538c953d27de54288897882b3c91/data/cream_id.rda', 'f5f7e7c18ac44eae786e1882b69804e5973881d2c367069fc4e6e96c57978eb7'),
    'metadata.csv':(ANNOTATIONS+'metadata/video_information.csv','51febe466df9d336eaca8c5a467475bc3909b9d597208861316be78f4dd50138'),
    'steps.csv':(ANNOTATIONS+'annotation_csv/step_annotations.csv','cd64296545c2e14adf27a487da0b43c7cb40bf5a6d720a7e6ecea567f67d1784'),
}
for name,digest in zip(['measurement_error','order_error','preparation_error','technique_error_1','technique_error_2'],[
 'd3c26259d1daca1e43d4e98503aa28b3409604579d7876db9b0d7b50e23498da',
 'c9202d6d6d1c096dbf12061b9b903925cd3e13f0bb245b683ed9547c1a5b5ebf',
 'e1e9071e9f4157476f18a1cae00b34c71ec0dea9d1f7f172e60f9618ee541893',
 '01dbcc0c543e5ab23a30fa4a70d1586233a72ab59cd72309846d32104c1665e4',
 'a6da7d2c5b014d45e2f37f11b79e60751ce000d5cabc77f9f0f1cf357433950a'
],strict=True):
    INPUTS['media/'+name+'.mp4']=(SITE+name+'.mp4',digest)

def get(name):
    url,digest=INPUTS[name]
    path=Path('work',name)
    exists=path.exists()
    data=path.read_bytes() if exists else subprocess.check_output(
        ['curl','-fsSL','--proto','=https','--max-time','90',url])
    if sha256(data).hexdigest()!=digest:
        raise ValueError(f'Input does not match reference: {name}')
    if not exists:
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('xb') as f: f.write(data)
    return path

if __name__=='__main__':
    for name in INPUTS:
        print('Verified',get(name))
