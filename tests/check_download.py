"""Compare a portable BY FEEL ZIP, notebook or print file against a trusted checkout.

No extraction, installation or network access. This checks contents, not
the publisher's identity. Get the reference list from a trusted source.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import stat
from zipfile import BadZipFile, ZipFile

MANIFEST = Path(__file__).resolve().parents[1] / 'reports/release.json'
ROOTS = ('BY FEEL', 'ByFeel-portable-v0.5.0')


def check(path):
    wanted = json.loads(MANIFEST.read_text(encoding='utf-8'))['sha256']
    if path.stat().st_size > 32_000_000:
        raise ValueError('Unexpected file size.')
    if path.suffix.lower() == '.html':
        if sha256(path.read_bytes()).hexdigest() != wanted['BY FEEL.html']:
            raise ValueError('Unexpected notebook content.')
        return 1
    if path.suffix.lower() == '.pdf':
        if path.name not in ('Paper-folds-A4.pdf', 'Paper-folds-Letter.pdf'):
            raise ValueError('Use the original paper exercise filename.')
        if sha256(path.read_bytes()).hexdigest() != wanted[path.name]:
            raise ValueError('Unexpected paper exercise.')
        return 1
    with ZipFile(path) as archive:
        entries = archive.infolist()
        if not len(wanted) <= len(entries) <= len(wanted) + 2:
            raise ValueError('Unexpected number of ZIP entries.')
        names = {m.filename for m in entries}
        root = entries[0].filename.partition('/')[0]
        if len(names) != len(entries) or root not in ROOTS:
            raise ValueError('Unexpected folder or duplicate entry.')
        seen = set()
        for member in entries:
            prefix, _, name = member.filename.partition('/')
            mode = stat.S_IFMT(member.external_attr >> 16)
            if prefix != root or member.filename != member.orig_filename:
                raise ValueError('Unexpected location in ZIP.')
            if member.is_dir() and name in ('', 'Notices/') and not member.file_size:
                if mode in (0, stat.S_IFDIR):
                    continue
            if mode not in (0, stat.S_IFREG) or name not in wanted or member.file_size > 4_500_000:
                raise ValueError('Unexpected file in ZIP.')
            if sha256(archive.read(member)).hexdigest() != wanted[name]:
                raise ValueError('Content mismatch for ' + name)
            seen.add(name)
        if seen != set(wanted):
            raise ValueError('Missing files.')
        return len(seen)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('download', type=Path)
    try:
        n = check(parser.parse_args().download)
    except (ValueError, BadZipFile, OSError, RuntimeError) as error:
        parser.exit(1, f'Not verified. {error}\n')
    print(f'Verified {n} file' + ('s' if n > 1 else '') + ' against reports/release.json.')
