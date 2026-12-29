"""Only read two pinned public MATLAB tables. All analysis uses anonymous groups."""
from collections import Counter, defaultdict
from hashlib import sha256
from itertools import combinations
from math import exp, log, prod
from pathlib import Path
from statistics import mean, median
from urllib.request import urlopen
import json
import struct
import zlib

BASE = ('https://raw.githubusercontent.com/deborapereira/foodFlippingDataset/'
        'fcf3724b6b4a60b725df35844661fbcb59f028e4/viconDataProcessing/')
PINS = {
    'D___2_utensil_struct.mat': '56c7aa7a2215923db1e911a0f58b7c0fb9993e6f0530be64b13a069bc3777e96',
    'D___4_frames_where_to_split_vicon_data.mat': '54a3fef24a9deacde300cdbd8cee138fda62224531b8864555430df6053ab21b'
}
CHEFS = ('S1','S2','S3','S9')  # article Table 1
PEOPLE = tuple('S'+str(i) for i in range(1,10))

def parts(data, root=False):
    """Elements in little-endian MAT level 5. Only the pinned tables are supported."""
    offset = 0
    while offset < len(data):
        tag, size = struct.unpack_from('<II', data, offset)
        if tag >> 16:
            n = tag >> 16
            assert 0 < n <= 4
            yield tag & 65535, data[offset+4:offset+4+n]
            offset += 8
        else:
            assert offset+8+size <= len(data)
            yield tag, data[offset+8:offset+8+size]
            offset += 8 + (size if root else ((size+7)//8)*8)
    assert offset == len(data)

def variable(item):
    assert item[0] == 14
    elems = iter(parts(item[1]))
    flag = next(elems)[1][0]
    dims = struct.unpack('<ii', next(elems)[1])
    name = next(elems)[1].decode('ascii')
    if flag == 2:
        assert dims == (1,1)
        size = struct.unpack('<i',next(elems)[1])[0]
        names = next(elems)[1]
        fields = [names[i:i+size].rstrip(b'\0').decode('ascii') for i in range(0,len(names),size)]
        value = dict(zip(fields,(variable(v)[1] for v in elems),strict=True))
    else:
        tag, raw = next(elems)
        if flag == 4:
            assert tag in (16,17)
            value = raw.decode('utf8' if tag == 16 else 'utf-16le')
        else:
            fmt = {1:'b',2:'B',3:'h',4:'H',5:'i',6:'I',7:'f',9:'d'}[tag]
            value = struct.unpack('<'+str(prod(dims))+fmt,raw)
        assert next(elems,None) is None
    return name,value

def load():
    mat = {}
    Path('work').mkdir(exist_ok=True)
    for filename, digest in PINS.items():
        path = Path('work',filename)
        data = path.read_bytes() if path.exists() else urlopen(BASE+filename, timeout=45).read()
        if sha256(data).hexdigest()!=digest:
            raise ValueError('Unexpected source bytes')
        if not path.exists():
            path.write_bytes(data)
        for tag, packed in parts(data[128:],root=True):
            assert tag == 15
            raw = zlib.decompress(packed)
            if b'buttonVicon_corrected' in raw[:90]:  # long binary trace, not the segment limits
                continue
            item, = parts(raw)
            name,val = variable(item)
            mat[name] = val
    return mat

def observations(d):
    ts = defaultdict(list)
    counts = Counter()
    assert tuple(d['init_frame_vicon']) == PEOPLE
    for person in PEOPLE:
        starts = d['init_frame_vicon'][person]
        ends = d['fin_frame_vicon'][person]
        assert starts.keys()==ends.keys()
        for trial in sorted(starts,key=lambda t:(t[:4],int(t[4:]))):
            tool = d['utensil'][trial]
            for i, (a,b) in enumerate(zip(starts[trial],ends[trial],strict=True)):
                counts['boundaries']+=1
                if not (0<a<b and int(a)==a and int(b)==b):
                    counts['invalid']+=1
                    continue
                ts[person,trial[:4],tool].append((b-a)/100)
                counts['valid']+=1
    return ts,dict(counts)

def summary(errors):
    logerr = mean(abs(log(pred/actual)) for pred,actual in errors)
    return dict(n=len(errors),absolute_log=logerr,factor=exp(logerr),
                absolute_seconds=mean(abs(pred-actual) for pred,actual in errors))

def assess(d):
    ts,counts = observations(d)
    all_tasks = sorted({(food,tool) for s,food,tool in ts})
    included = [(f,u) for f,u in all_tasks if min(len(ts[p,f,u]) for p in PEOPLE)>=10]
    coverage = {f+' '+u:{'total':sum(len(ts[p,f,u]) for p in PEOPLE),
                         'eligible':sum(len(ts[p,f,u])>=10 for p in PEOPLE)} for f,u in all_tasks}
    within = []
    for f,u in included:
        for a,b in combinations(CHEFS,2):
            x,y = ts[a,f,u],ts[b,f,u]
            order = (median(x[:5])-median(y[:5]))*(median(x[5:])-median(y[5:]))
            within.append(.5 if order==0 else int(order>0))
    levels = {(p,f,u):median(ts[p,f,u]) for f,u in included for p in PEOPLE}
    def panel(p,f,u):
        return median(levels[q,f,u] for q in PEOPLE if q!=p)
    def estimate(p,f,u,switch):
        present = [(g,v) for g,v in included if f!=g and (u!=v)==switch]
        if not present:
            return None
        base = panel(p,f,u)
        raw = median(levels[p,g,v] for g,v in present)
        adjustment = median(levels[p,g,v]/panel(p,g,v) for g,v in present)
        return {'copy':raw,'others':base,'relative':base*adjustment}
    result = {}
    for switch in (False,True):
        rows=[]
        for p in PEOPLE:
            for f,u in included:
                pred = estimate(p,f,u,switch)
                if pred:
                    rows.append((p,pred,levels[p,f,u]))
        def group(people):
            return {key:summary([(e[key],a) for p,e,a in rows if p in people])
                    for key in ('copy','others','relative')} if rows else {}
        result['new_food_and_tool' if switch else 'new_food'] = {
            'everyone':group(PEOPLE),'chefs':group(CHEFS)}
    return {'inputs':PINS,'counts':counts,'coverage':coverage,'included':included,
            'chef_pairs':{'comparisons':len(within),'same_order':within.count(1),
                          'opposite':within.count(0),'tied':within.count(.5),
                          'mean_credit':mean(within) if within else None},
            **result}

if __name__=='__main__':
    data=load()
    result=assess(data)
    Path('reports').mkdir(exist_ok=True)
    Path('reports/flip.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result['counts'],result['coverage'],result['chef_pairs'])
    for k in ('new_food','new_food_and_tool'):
        print(k,result[k]['everyone'])
