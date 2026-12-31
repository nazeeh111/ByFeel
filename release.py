"""Make the portable application and the example collection in work/release-v0.5.0.

Run node build.mjs first. Only named, checked, reproducible outputs are eligible.
An existing release with different bytes is left intact.
"""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import subprocess

PAGES = (
    'BY FEEL', 'Your moment', 'One pour', 'One fold', 'Four moments', 'Two kitchens', 'Folding the corn',
    'Just right', 'One spoon', 'Two passes', 'Two rhythms', 'Mira’s dip', 'Toast', 'Corn kitchen card'
)
HANDOUTS = ('Paper-folds-A4.pdf', 'Paper-folds-Letter.pdf')
NOTICES = (
    'app/assets/CaptainCook4D-LICENSE.txt', 'app/assets/glass-photo-LICENSE.txt',
    'app/assets/instrumentsans-OFL.txt', 'app/assets/instrumentserif-OFL.txt',
    'app/vendor/jpeg-js-LICENSE.txt',
)
OUT = Path('work/release-v0.5.0')


def digest(data):
    return sha256(data).hexdigest()


def read(path):
    p = Path(path)
    if p.is_symlink() or not p.is_file() or p.resolve().parent != p.absolute().parent:
        raise ValueError('Use an ordinary project file at ' + path)
    return p.read_bytes()


def keep(path, data):
    if path.is_symlink():
        raise ValueError('Destination is a symbolic link')
    if path.exists():
        if path.read_bytes() != data:
            raise ValueError(f'Existing {path} differs. Keep it and use a clean checkout.')
        return
    with path.open('xb') as f:
        f.write(data)


def inventory():
    content = {'Start here.txt': read('docs/START.txt')}
    for title in PAGES:
        name = title + '.html'
        data = read('dist/' + name)
        if len(data) > 4_500_000 or any(x in data for x in (b'id="localDecoder"', b'data:video/', b'file:///Users/')):
            raise ValueError('Unexpected content in ' + name)
        content[name] = data
    for name in HANDOUTS:
        content[name] = read('paper/' + name)
    for path in NOTICES:
        content['Notices/' + Path(path).name] = read(path)
    return content


def pack(content):
    output = BytesIO()
    with ZipFile(output, 'w') as archive:
        for name, data in content.items():
            info = ZipInfo('BY FEEL/' + name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    payload = output.getvalue()
    with ZipFile(BytesIO(payload)) as archive:
        if archive.namelist() != ['BY FEEL/' + name for name in content]:
            raise ValueError('Unexpected package inventory')
        for name, data in content.items():
            if archive.read('BY FEEL/' + name) != data:
                raise ValueError('Unexpected bytes in ' + name)
    return payload


def main():
    if json.loads(read('package.json'))['version'] != '0.5.0':
        raise ValueError('Review release version first')
    subprocess.run(['node', 'tests/verify-release.mjs'], check=True)
    content = inventory()
    checks = json.loads(read('reports/release.json'))['sha256']
    actual = {name: digest(data) for name, data in content.items()}
    if checks != actual:
        raise ValueError('Release differs from the reviewed files')
    if OUT.is_symlink() or OUT.parent.is_symlink():
        raise ValueError('Use project-local output folders')
    OUT.mkdir(parents=True, exist_ok=True)
    assets = {'BY-FEEL.html': content['BY FEEL.html'], 'BY-FEEL.zip': pack(content)}
    listing = ''.join(f'{digest(data)}  {name}\n' for name, data in assets.items())
    assets['SHA256SUMS.txt'] = listing.encode()
    for name, data in assets.items():
        keep(OUT / name, data)
        print(digest(data), len(data), name)


if __name__ == '__main__':
    main()
