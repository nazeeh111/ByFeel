"""Render the optional fixed-size handouts from the same SVGs as the screen preview.

Run from the repository root with Node and reportlab==4.4.10. This only
writes working copies. The reviewed forms in paper/ are never overwritten.
"""
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.units import mm
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth, registerFont
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


def artwork():
    page = subprocess.check_output(['node','--input-type=module','-e',
        "import {paperFolds} from './paper/folds.mjs'; process.stdout.write(paperFolds())"]).decode()
    # Only the project-generated body. No user markup and no network access.
    body = ET.fromstring(page[page.index('<body>'):page.index('</html>')].strip()
                         .replace(' xmlns="http://www.w3.org/2000/svg"',''))
    if len(body)!=4 or len(list(body.iter('svg')))!=5:
        raise ValueError('Expected four pages and five figures')
    return page, body


def draw(path, size, body):
    registerFont(TTFont('Sans','app/assets/Sans.ttf'))
    registerFont(TTFont('Serif','app/assets/Serif.ttf'))
    c = Canvas(str(path), pagesize=size, invariant=True, pageCompression=1,
               lang='en',initialFontName='Sans')
    c.setTitle('Paper folds | BY FEEL')
    c.setSubject('Two folding decisions, four marks and a paired ruler check')
    c.setAuthor('BY FEEL')
    c.setCreator('BY FEEL')
    ink,teal = '#1b312b','#075a4f'
    left=(size[0]-176*mm)/2
    top=(size[1]+241*mm)/2
    def X(x): return left+x*mm
    def Y(y): return top-y*mm
    def text(x,y,s,pt=11,face='Sans',align='start',color=ink):
        emphasis=face=='Sans-Bold'
        if emphasis:
            face='Sans'
        c.setFont(face,pt)
        c.setFillColor(HexColor(color))
        pos=X(x)-{'start':0,'middle':.5,'end':1}[align]*stringWidth(s,face,pt)
        if pos<left-1 or pos+stringWidth(s,face,pt)>X(176)+1:
            raise ValueError('Line outside the page '+s)
        if emphasis:
            c.saveState()
            c.setStrokeColor(HexColor(color))
            c.setLineWidth(.023*pt)
            run=c.beginText(pos,Y(y))
            run.setTextRenderMode(2)
            run.textOut(s)
            c.drawText(run)
            c.restoreState()
        else:
            c.drawString(pos,Y(y),s)
    def para(x,y,el,width=176,pt=11.5,leading=5.4):
        words=' '.join(''.join(el.itertext()).split())
        for line in simpleSplit(words,'Sans',pt,width*mm):
            text(x,y,line,pt)
            y+=leading
        return y
    def figure(el,offset):
        if el.tag!='svg' or not el.get('viewBox').startswith('0 0 1760 '):
            raise ValueError('Unexpected drawing')
        for obj in el.iter():
            if obj.tag in ('svg','g','title','desc'):
                continue
            def v(name): return float(obj.attrib[name])/10
            if obj.tag=='text':
                face='Sans-Bold' if int(obj.get('font-weight'))>=600 else 'Sans'
                text(v('x'),offset+v('y'),obj.text,v('font-size')*mm,face,obj.get('text-anchor'),obj.get('fill'))
                continue
            fill,stroke=obj.get('fill','none'),obj.get('stroke','none')
            if fill!='none':
                c.setFillColor(HexColor(fill))
            if stroke!='none':
                c.setStrokeColor(HexColor(stroke))
                c.setLineWidth(v('stroke-width')*mm)
            c.setDash([float(s)*mm/10 for s in obj.get('stroke-dasharray','').split()])
            paint={'fill':int(fill!='none'),'stroke':int(stroke!='none')}
            if obj.tag=='rect':
                c.rect(X(v('x')),Y(offset+v('y')+v('height')),v('width')*mm,v('height')*mm,**paint)
            elif obj.tag=='line':
                c.line(X(v('x1')),Y(offset+v('y1')),X(v('x2')),Y(offset+v('y2')))
            elif obj.tag=='circle':
                c.circle(X(v('cx')),Y(offset+v('cy')),v('r')*mm,**paint)
            else:
                raise ValueError('Unknown shape '+obj.tag)
        c.setDash()
    def title(el):
        text(0,6,el[0].text.upper(),10,'Sans-Bold','start',teal)
        text(0,20,el[1].text,26,'Serif')
        assert para(0,30,el[2])<48

    intro,blank,key,results=body
    title(intro)
    figure(intro[3],49)
    assert para(0,125,intro[4])<=148
    figure(intro[5],155)
    assert para(0,224,intro[6],pt=10.5,leading=5)<=241
    c.showPage()
    for page in [blank,key]:
        figure(page[0],0)
        c.showPage()
    title(results)
    def table(el,x):
        text(x,52,el[0].text,12,'Sans-Bold')
        for j,h in enumerate(el[1][0]):
            text(x+2+39*j,59,h.text,10,'Sans-Bold','start',teal)
        y=65
        for i,row in enumerate(el[2]):
            if not i%2:
                c.setFillColor(HexColor('#f2f3ec'))
                c.rect(X(x),Y(y+1.2),83*mm,4.75*mm,stroke=0,fill=1)
            text(x+2,y,row[0].text,10.5,'Sans-Bold')
            text(x+41,y,row[1].text,10.5)
            y+=4.75
        return y
    block=results[3]
    end=table(block[0][0],0)
    assert table(block[1],93)<=176
    assert para(0,end+3,block[0][1],width=83,pt=10.2,leading=4.6)<177
    figure(block[0][2],176)
    assert para(0,232,block[0][3],pt=10,leading=4.4)<=241
    c.showPage()
    c.save()


def main():
    folder=Path('work/paper')
    if folder.resolve()!=folder.absolute():
        raise ValueError('Use a project-local working directory')
    folder.mkdir(exist_ok=True,parents=True)
    page,body=artwork()
    preview=folder/'preview.html'
    if preview.is_symlink():
        raise ValueError('Check the output directory')
    preview.write_text(page,encoding='utf-8')
    for variant,size in [('A4',A4),('Letter',letter)]:
        name='Paper-folds-'+variant+'.pdf'
        out=folder/name
        if out.is_symlink():
            raise ValueError(name)
        draw(out,size,body)
        kept=Path('paper')/name
        if kept.exists() and kept.read_bytes()!=out.read_bytes():
            raise ValueError('Different from reviewed file '+name)
        print(name,out.stat().st_size)


if __name__=='__main__':
    main()
