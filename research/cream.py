"""A narrow reader for pinned SensoMineR data frames, no R runtime or pickle."""
from hashlib import sha256
from pathlib import Path
import gzip, json, math, struct

DIGEST = 'f5f7e7c18ac44eae786e1882b69804e5973881d2c367069fc4e6e96c57978eb7'
def load(path):
    packed = Path(path).read_bytes()
    if sha256(packed).hexdigest() != DIGEST:
        raise ValueError('Use the pinned cream_id.rda')
    df = first_frame(gzip.decompress(packed),'cream_id',sole=True)
    assert len(df)==29 and all(len(v)==774 for v in df.values())
    rows = [dict(zip(df, row)) for row in zip(*df.values())]
    assert len({(r['juge'],r['produit']) for r in rows})==774
    return rows

def first_frame(data,name,sole=False):
    # RDX2 named pairlist. Stop before any later objects, including the
    # separate liking study in the chocolate archive.
    assert data[:7] == b'RDX2\nX\n'
    at, refs = 19, []
    def read(n):
        nonlocal at
        if not 0 <= n <= len(data)-at:
            raise ValueError((at,n))
        at += n
        return data[at-n:at]
    def integer():
        return struct.unpack('>i',read(4))[0]
    def item():
        flags = integer()
        t = flags & 255
        if t == 254: return None
        if t == 255: return refs[(flags >> 8)-1]
        if t == 1:
            name = item()
            refs.append(name)
            return name
        if t == 2:
            assert flags & 1024
            tag, value, tail = item(),item(),item()
            return {tag:value, **(tail or {})}
        if t == 9:
            size = integer()
            return None if size == -1 else read(size).decode('latin-1')
        if t in (13,14):
            n = integer()
            typ = 'i' if t == 13 else 'd'
            value = list(struct.unpack('>'+str(n)+typ,read(n*(4 if t == 13 else 8))))
        elif t in (16,19):
            value = [item() for _ in range(integer())]
        else: raise ValueError((t,at))
        if flags & 512:
            attrs = item()
            if 'levels' in attrs:
                value = [attrs['levels'][i-1] for i in value]
            elif 'names' in attrs:
                value = dict(zip(attrs['names'],value,strict=True))
        return value
    header = integer()
    if header & 255 != 2 or not header & 1024 or item()!=name:
        raise ValueError('Unexpected data frame')
    df = item()
    if sole:assert item() is None and at==len(data)
    return df

if __name__=='__main__':
    rows = load('work/cream_id.rda')
    print(rows[0])
    print({key:(min(r[key] for r in rows),max(r[key] for r in rows)) for key in rows[0]})
    Path('work/cream.json').write_text(json.dumps(rows,allow_nan=False))
