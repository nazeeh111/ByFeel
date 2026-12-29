"""Prepare an optional local-only software decoder from the official release.
Run with python3 -B tools-video.py. No package installer or build hooks.
"""
from hashlib import sha256
from pathlib import Path
import subprocess, gzip, tarfile

ROOT=Path(__file__).resolve().parent
DIR=ROOT/'work'
DIR.mkdir(exist_ok=True)
ARCHIVE='ffmpeg-core-0.13.0.tgz'
DIGEST='bd323200d47bfee231ccee538481890088c5b45a1826103069133cc3be4ae0d7'
URL='https://github.com/ffmpegwasm/ffmpeg.wasm/releases/download/v0.13.0/'+ARCHIVE
src=DIR/ARCHIVE
if not src.exists():
    data=subprocess.check_output(['curl','--proto','=https','-fsSL','--max-time','180','--max-filesize','46000000',URL])
    if sha256(data).hexdigest()!=DIGEST:raise ValueError('Decoder archive did not match the pinned release')
    with src.open('xb') as dst:dst.write(data)
if sha256(src.read_bytes()).hexdigest()!=DIGEST:raise ValueError('Existing decoder archive changed')
pins={
    'package/LICENSE':('ff-notice.txt','3e123e29517d76504ffce77b3f8e2ccffd4712493f27694b0aba3e376676459f'),
    'package/dist/umd/ffmpeg-core.js':('ff-core.js','620c14438d1c05ca7dab489417b64fb272218b985921e5ab8b0a725d94117505'),
    'package/dist/umd/ffmpeg-core.wasm':('ff-core.wasm.gz','835a6df221f059011db44c2d3a77bdfc3028518e505e9deb05c380ccc6fd5996')
}
with tarfile.open(src,'r:gz') as archive:
    for entry in archive:
        if entry.name not in pins:continue
        target,checksum=pins[entry.name]
        data=archive.extractfile(entry).read()
        if sha256(data).hexdigest()!=checksum:raise ValueError(entry.name)
        out=DIR/target
        if out.exists():
            prior=out.read_bytes()
            if (gzip.decompress(prior) if target.endswith('gz') else prior)!=data:raise ValueError('Existing decoder changed')
        else:
            with out.open('xb') as dst:dst.write(gzip.compress(data,compresslevel=4,mtime=0) if target.endswith('gz') else data)
        print('Verified',target)
if (ROOT/'local-video.mjs').exists():
    subprocess.run(['node','local-video.mjs'],check=True,cwd=ROOT)
