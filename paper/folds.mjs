// Four script-free pages. The artwork uses ten units per millimeter.
// Derive the printed key from the same test that runs in the notebook.
import {foldPlan,readFolds} from '../app/fold-test.mjs'
import {pastryOrigin} from '../app/fold-drill.mjs'
import {sheetCheck} from '../app/sheet.mjs'
import {rulerGuide} from '../app/place-ruler.mjs'
import {sheetQuestion,sheetRules} from '../app/placement.mjs'

export function paperModel(){
  const point=sheetCheck(pastryOrigin.corners,pastryOrigin.dot)
  const {scale}=sheetQuestion(point)
  const rule=answer=>sheetRules(point,scale,answer)
  if(scale!==200||String(rule(20))!=='start'||String(rule(40))!=='share')throw Error('Check the paper example.')
  const lessons=[{...point,rule:'start',unit:'cm',tenths:75},{...point,rule:'share'}]
  const plan=foldPlan(lessons,'cm',22)
  if(!plan||plan[0].n!==130||plan[1].n!==220)throw Error('Check the physical strips.')
  const choices=[[30,52],[30,88]]
  if(!readFolds(lessons,plan,choices).both)throw Error('Check the nominal marks.')
  // Fix the other maker's pair at a known match. Sweep both readings
  // for this maker. A single row cannot represent a range with holes.
  const tables=lessons.map((_,i)=>{
    const rows=[]
    const [a,b]=plan.map(s=>s.ranges[i])
    for(let x=a.low;x<=a.high;x++){
      const allowed=[]
      for(let y=b.low;y<=b.high;y++){
        const v=choices.map(r=>[...r])
        v[0][i]=x;v[1][i]=y
        if(readFolds(lessons,plan,v).both)allowed.push(y)
      }
      if(!allowed.length)continue
      const lo=allowed[0],hi=allowed.at(-1)
      if(hi-lo+1!==allowed.length)throw Error('This key would include a rejected mark.')
      rows.push([x,lo,hi])
    }
    return rows
  })
  return {lessons,plan,choices,tables}
}
const ink='#1b312b',teal='#075a4f',umber='#7c4521'
const label=(x,y,t,size=34,align='start',weight=500,fill=ink)=>
  `<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" font-weight="${weight}" fill="${fill}">${t}</text>`
const segment=(x,y,u,v,color=ink,width=3,dash='')=>
  `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}"${dash?' stroke-dasharray="'+dash+'"':''}/>`
function diagram(id,title,desc,height,body){
  return `<svg role="img" aria-labelledby="${id}-title ${id}-desc" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1760 ${height}">
    <title id="${id}-title">${title}</title>
    <desc id="${id}-desc">${desc}</desc>
    ${body}
  </svg>`
}
function startFigure(){
  const row=(y,n,mark,text)=>`${label(100,y-35,text,40,'start',600)}
    <rect x="100" y="${y}" width="${n}" height="92" fill="#f9e3ba" stroke="${umber}" stroke-width="2"/>
    ${segment(100,y,100,y+92,teal,12)}
    ${segment(100+mark,y-8,100+mark,y+100,ink,6,'14 10')}
    <circle cx="${100+mark}" cy="${y+46}" r="13" fill="#ffffff" stroke="${ink}" stroke-width="5"/>`
  return diagram('fold-example','Two ways to repeat the first crease',
    'Both start at 3 cm on a 7.5 cm strip, then Mira marks 3 cm and Sam marks 6 cm on a 15 cm strip.',650,
    row(83,750,300,'Both  ·  3 cm on a 7.5 cm strip')+
    row(300,1500,300,'Mira keeps 3 cm from the starting edge')+
    row(517,1500,600,'Sam keeps 40% of the strip'))
}
function calibration(){
  return diagram('print-check','Check the scale before you begin',
    'Both sides of the square should each measure five centimeters.',540,`
    <rect x="21" y="20" width="500" height="500" fill="none" stroke="${ink}" stroke-width="3"/>
    ${label(271,262,'5 cm',52,'middle',700)}${label(271,318,'each way',35,'middle')}
    ${label(604,96,'Check before you start',46,'start',700,teal)}
    ${label(604,178,'Print all four pages one-sided, portrait,',40)}
    ${label(604,238,'on A4 or US Letter. Choose actual size',40)}
    ${label(604,298,'or 100%. Turn off headers and footers.',40)}
    ${label(604,398,'Measure the square in both directions.',40)}
    ${label(604,458,'If it is off, adjust the scale and reprint.',40)}`)
}
function ruler(x,n){
  return Array.from({length:n+1},(_,i)=>{
    const y=168+i*10,width=i%10===0?53:i%5===0?37:20
    return segment(x+354-width,y,x+354,y,ink,i%5?1.7:3)+
      (i&&i<n&&i%10===0?label(x+289,y+10,i,30,'end',600):'')
  }).join('')
}
function strips({plan,choices},key){
  const bars=[[0,0,'A','Mira'],[0,1,'B','Sam'],[1,1,'C','Sam'],[1,0,'D','Mira']]
  const shapes=bars.map(([j,i,letter,name],k)=>{
    const x=34+k*443
    const {low,high}=plan[j].ranges[i],n=plan[j].n
    const top=168+10*low,bottom=168+10*high,at=168+10*choices[j][i]
    return `<g data-strip="${letter}">
      ${label(x+180,63,letter+' · '+name,51,'middle',700)}
      ${label(x+180,122,n/10+' cm',35,'middle',600,teal)}
      <rect x="${x}" y="168" width="360" height="${n*10}" stroke="${ink}" stroke-width="2.6" fill="none"/>
      ${segment(x,168,x+360,168,teal,8)}
      ${key?`<rect x="${x+3}" y="${top}" width="183" height="${bottom-top}" fill="#cce4d8"/>
        ${segment(x,top,x+200,top,teal,3)}${segment(x,bottom,x+200,bottom,teal,3)}
        ${segment(x,at,x+200,at,umber,6,'12 8')}
        ${label(x+90,top-18,low+'–'+high,35,'middle',700,teal)}
        ${ruler(x,n)}`:''}</g>`
  }).join('')
  const parts=key?[
    '3 / CHECK','Read from the top','Put this sheet behind your marks. Match',
    'the outlines. Read from zero to the nearest',
    'millimeter, or use a separate ruler.',
    'The dashed lines show the examples.',
    'The bands give a first check. Use page',
    'four to compare both readings together.'
  ]:[
    '2 / TRY','Where would they fold?','Set the other pages aside. Starting at',
    'the thick top edge, mark each strip where',
    'that person would fold. Go from A to D.',
    'Use a short horizontal pencil line. Keep',
    'the marks in place. No cutting needed.',
    'Finish all four before you look back.'
  ]
  return diagram(key?'fold-rulers':'fold-strips',key?'Check the four marks against millimeter scales':'Mark the four strips from memory',
    key?'Read each mark in millimeters and use the paired test on the next page.':
      'Mark Mira then Sam on the 13 cm strips, followed by Sam then Mira on the 22 cm strips.',2410,
    shapes+label(36,1602,parts[0],34,'start',700,teal)+label(36,1702,parts[1],57,'start',650)+
    parts.slice(2).map((s,i)=>label(36,1802+64*i+(i>=3?48:0),s,38)).join('')+
    label(36,2355,'BY FEEL     /     Paper practice',33,'start',600,teal))
}
function intervalFigure({lessons}){
  const x=i=>275+12.5*i
  const rows=[10,13,22].map((depth,i)=>{
    const y=93+122*i
    const [a,b]=lessons.map(p=>rulerGuide(p,{tenths:depth*10,unit:'cm'}))
    return label(34,y+31,depth+' cm',39,'start',700)+
      segment(x(a.low),y,x(a.high),y,teal,21)+
      segment(x(b.low),y+39,x(b.high),y+39,umber,19,'10 5')+
      (a.high>=b.low?`<rect x="${x(b.low)-3}" y="${y-21}" width="${x(a.high)-x(b.low)+6}" height="82" fill="none" stroke="#a12d23" stroke-width="5"/>`:'')
  }).join('')
  return diagram('fold-ranges','Why try 13 and 22 centimeters?',
    'At a depth of ten centimeters the bands overlap, while each practice size separates them.',495,
    [0,20,40,60,80,100].map(t=>segment(x(t),44,x(t),412,'#cad1cc',2)+label(x(t),460,t,36,'middle')).join('')+rows+
    label(1700,460,'mm',35,'end'))
}
function comparisonTable(rows,name,head){
  return `<table><caption>${name}</caption><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([x,a,b])=>`<tr><th scope="row">${x}</th><td>${a}–${b}</td></tr>`).join('')}</tbody></table>`
}
export function paperFolds(){
  const data=paperModel()
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; connect-src 'none'">
<title>Paper folds · BY FEEL</title><style>
*{box-sizing:border-box}
body{color:#1b312b;background:#eceee7;margin:0;font:16px/1.42 system-ui,sans-serif}
.page{background:#fff;max-width:800px;padding:clamp(16px,4vw,52px);margin:1.25rem auto;break-inside:avoid}
h1,h2{font:normal clamp(32px,5vw,50px)/1.07 Georgia,serif;margin:0 0 .35em;letter-spacing:-.025em}
p{margin:0 0 .8em}b,.caption{color:#075a4f}
.caption{font:700 .86em/1.3 system-ui;letter-spacing:.08em;text-transform:uppercase}
svg{display:block;width:100%;height:auto;font-family:Arial,Helvetica,sans-serif}
.intro svg{margin:1em auto}
.sheet{padding:0}
.key{display:grid;grid-template-columns:1fr 1fr;gap:6%;align-items:start}
.key p{margin-top:1em;font-size:.96em}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
caption{text-align:left;font-weight:700;font-size:1.13em;margin-bottom:.25em}
th,td{text-align:left;padding:3px 6px;border-bottom:1px solid #ccd6ce}
th{font-weight:600}thead th{color:#075a4f;border-bottom:2px solid #075a4f}
tbody tr:nth-child(2n){background:#f4f4ee}
.key svg{margin-top:14px}
@media screen and (max-width:570px){.key{display:block}.key>table{margin-top:22px}.page{break-inside:auto}.sheet{overflow-x:auto}.sheet svg{min-width:580px}}
@page{size:portrait;margin:12mm}
@media print{
  html,body{width:auto;margin:0;background:#fff;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  body{font-size:11.5pt;line-height:1.35}
  .page{width:176mm;max-width:none;height:241mm;padding:0;margin:0 auto;break-after:page;page-break-after:always;break-inside:avoid}
  .page:last-child{break-after:auto;page-break-after:auto}
  .intro svg{margin:3mm auto}
  .sheet{overflow:visible}.sheet svg{min-width:0;width:176mm;height:241mm}
  h1,h2{font-size:27pt}
  .key{display:grid;gap:5%;font-size:10.2pt}
  .key>table{margin:0}th,td{padding:.55mm 1.3mm}
}
</style></head>
<body>
<section class="page intro">
  <p class="caption">By Feel  ·  1 / Learn</p>
  <h1>Same crease. Different decisions.</h1>
  <p>Mira and Sam are folding pastry. Both start 3 cm from the edge of a 7.5 cm sheet. What changes when the sheet doubles in size?</p>
  ${startFigure()}
  <p><b>Now try it from memory.</b> Set aside this page and the two answer pages. For each strip on page two, mark where that person would press the crease. Use pencil on paper. Save the next try for another day.</p>
  ${calibration()}
  <p>This small example uses fictional choices and the geometry of a measured grid. A match on paper cannot show how a real batch will turn out.</p>
</section>
<section class="page sheet">${strips(data,false)}</section>
<section class="page sheet">${strips(data,true)}</section>
<section class="page">
  <p class="caption">By Feel  ·  4 / Compare</p>
  <h2>Did the same decision carry over?</h2>
  <p>Read in millimeters. Find your short strip’s number in the left column. Check the long one against the range beside it, including both ends. If the row is missing, the pair falls outside the guide.</p>
  <div class="key">
    <div>${comparisonTable(data.tables[0],'Mira · fixed gap',['A · short','D · long'])}
      <p><b>One check for each maker.</b> Mira’s 30 and 30 fit. Sam’s 52 and 88 fit. Two marks can fall inside the bands and still disagree. The tables check if both could come from one rule, allowing half a millimeter for rounding.</p>
      ${intervalFigure(data)}
      <p>Mira’s solid range and Sam’s dashed range overlap on a 10 cm sheet. With 13 cm and 22 cm, one mark cannot fit both. The horizontal scale shows millimeters.</p>
    </div>
    ${comparisonTable(data.tables[1],'Sam · fixed proportion',['B · short','C · long'])}
  </div>
</section>
</body></html>`
}
