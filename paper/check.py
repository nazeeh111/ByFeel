"""Read the actual print geometry and key, independently of the renderer.

Run python3 -B paper/check.py from a checkout. To verify a fresh render,
pass --working. Requires pdfplumber and pypdf. No printing or networking.
"""
from pathlib import Path
from hashlib import sha256
from fractions import Fraction as Q
import json
import re
import sys

import pdfplumber
from pypdf import PdfReader

MM=25.4/72
LIMIT=.001
root=Path('work/paper') if '--working' in sys.argv else Path('paper')


def near(actual,wanted):
    assert abs(actual-wanted)<=LIMIT,(actual,wanted)


def xywh(r):
    return [r[k]*MM for k in ('x0','top','width','height')]


def independent(maker):
    # The demonstration gives an uncertain proportion from 0.3198 to
    # 0.4851. The ruler rounds to millimeters. Work with rational endpoints.
    a,b=Q(3198,10000),Q(4851,10000)
    if maker==0:
        a,b=a*Q(149,2),b*Q(151,2)
    def limits(x,n):
        lo,hi=2*x-1,2*x+1
        if maker==0:
            return Q(lo,2),Q(hi,2)
        return Q(lo,2*n+1),Q(hi,2*n-1)
    desired=set()
    for x in range(1,130):
        lo,hi=limits(x,130)
        for y in range(1,220):
            ll,hh=limits(y,220)
            if max(a,lo,ll)<=min(b,hi,hh):
                desired.add((x,y))
    return desired


def check_table(page,left,top,index,expected):
    # Read the words from the PDF in draw order using their actual
    # positions. No lookup in the HTML source or the application's table.
    columns=[left+2+93*index,left+41+93*index]
    cells=[{},{}]
    for word in page.extract_words():
        x,y=word['x0']*MM,word['top']*MM-top
        if not 60<=y<174:
            continue
        for j,col in enumerate(columns):
            if abs(x-col)>.04:
                continue
            if not re.fullmatch(r'\d+(?:–\d+)?',word['text']):
                continue
            row=round((y-62.2)/4.75)
            assert abs(y-62.2-4.75*row)<.5
            assert row not in cells[j]
            cells[j][row]=word['text']
    a,b=cells
    assert sorted(a)==sorted(b)==list(range(len(a)))
    actual=set()
    for row in sorted(a):
        x=int(a[row])
        lo,hi=map(int,b[row].split('–'))
        assert lo<=hi
        actual.update((x,y)for y in range(lo,hi+1))
    assert actual==expected,(index,sorted(expected-actual)[:10],sorted(actual-expected)[:10])
    return len(actual)


def check(name,size,expected):
    path=root/('Paper-folds-'+name+'.pdf')
    reader=PdfReader(path,strict=True)
    assert not reader.is_encrypted and reader.metadata.author=='BY FEEL'
    assert len(reader.pages)==4
    assert not set(reader.root_object).intersection({'/OpenAction','/AA','/AcroForm','/Names'})
    for p in reader.pages:
        assert not p.get('/Annots') and not p.get('/AA') and not p.get('/Rotate')
        assert not p['/Resources'].get('/XObject')
        for font in p['/Resources']['/Font'].get_object().values():
            f=font.get_object()
            assert '/FontFile2' in f['/FontDescriptor'] and '/ToUnicode' in f
        raw=p.get_contents().get_data()
        assert all(v not in raw for v in (b'file://',b'/Users/',b'/private/',b'@',b'/JavaScript'))
    with pdfplumber.open(path) as pdf:
        for p in pdf.pages:
            near(p.width*MM,size[0])
            near(p.height*MM,size[1])
            assert p.chars and not p.images
            for c in p.chars:
                x,y,w,h=xywh(c)
                assert x>8 and y>8 and x+w<size[0]-8 and y+h<size[1]-8
        intro,blank,key,table=pdf.pages
        assert [round(x['width']*MM)for x in intro.rects]==[75,150,150,50]
        for index,dim in [(0,75),(1,150),(2,150),(3,50)]:
            near(intro.rects[index]['width']*MM,dim)
        near(intro.rects[-1]['height']*MM,50)
        assert len(blank.rects)==len(blank.lines)==4 and len(key.rects)==8
        ticks=0
        for i,(length,low,high,center) in enumerate([(130,23,37,30),(130,41,64,52),
                                                       (220,70,107,88),(220,23,37,30)]):
            frame=xywh(blank.rects[i])
            for actual,v in zip(xywh(key.rects[2*i]),frame):
                near(actual,v)
            x,y,w,h=frame
            near(w,36)
            near(h,length)
            band=xywh(key.rects[2*i+1])
            near(band[1]-y,low)
            near(band[1]+band[3]-y,high)
            marks=[l for l in key.lines if x-.01<=l['x0']*MM<x+36]
            assert len(marks)==length+5
            near(marks[0]['top']*MM,y)
            near(marks[3]['top']*MM-y,center)
            for gap,tick in enumerate(marks[4:]):
                near(tick['top']*MM-y,gap)
                near(tick['x1']*MM-x,35.4)
                ticks+=1
        assert ticks==704
        left=(size[0]-176)/2
        top=(size[1]-241)/2
        allowed=[check_table(table,left,top,i,v)for i,v in enumerate(expected)]
    return {'mm':size,'pages':4,'verifiedTicks':ticks,'rulerPairsChecked':2*129*219,
            'compatiblePerMaker':allowed,'sha256':sha256(path.read_bytes()).hexdigest()}


if __name__=='__main__':
    expected=[independent(i)for i in (0,1)]
    result={name:check(name,size,expected)for name,size in [('A4',[210,297]),('Letter',[215.9,279.4])]}
    report={'scope':'Exact ruler and paired answer tables in digital PDF files. No physical printer or participant test.',
            'files':result,'toleranceMm':LIMIT,
            'sha256':{name:sha256(Path(name).read_bytes()).hexdigest()for name in
                      ['paper/folds.mjs','paper/render.py','paper/check.py','app/fold-test.mjs']}}
    print(json.dumps(result,indent=2))
    file=Path('reports/print.json')
    if '--write' in sys.argv and '--working' not in sys.argv:
        file.write_text(json.dumps(report,indent=2)+'\n')
    elif '--working' not in sys.argv:
        assert report==json.loads(file.read_text())
