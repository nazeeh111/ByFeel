"""Pin the nine test snapshots from CoMaD. Do not load or publish movies."""
from hashlib import sha256
from pathlib import Path
import subprocess

revision = 'f6dd03d060b96141cb91cfdfca31b691e1f6b597'
url = 'https://raw.githubusercontent.com/portal-cornell/comad/' + revision + '/'
out = Path('work/twins')
manifest = Path('research/view-inputs.txt')

def inputs(manifest=manifest,extension='.json'):
    for line in manifest.read_text().splitlines():
        name, size, digest = line.split()
        if '..' in name or name.startswith('/') or not name.endswith(extension):
            raise ValueError(name)
        dest = out / name
        exists = dest.exists()
        data = dest.read_bytes() if exists else subprocess.check_output([
            'curl', '-qfsSL', '--proto', '=https', '--proto-redir', '=https',
            '--max-time', '160', '--max-filesize', size, url + name])
        if sha256(data).hexdigest() != digest or len(data) != int(size):
            raise ValueError('Unexpected file for ' + name)
        if not exists:
            dest.parent.mkdir(parents=True, exist_ok=True)
            with dest.open('xb') as f:
                f.write(data)
        yield dest

if __name__ == '__main__':
    for item in inputs():
        print('Verified',item,flush=True)
