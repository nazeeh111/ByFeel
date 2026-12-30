// Execute the locked cross-view plan. All examples within a board are
// correlated. Hold out image measurements, never claim a person learned.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {placementData} from './placement-data.mjs'
import {sheetFraction,sheetLine,sheetCheck,sheetRetap,sheetSide} from '../app/sheet.mjs'
import {sheetRules,sheetQuestion} from '../app/placement.mjs'

const development=process.argv.includes('--development')
const round=x=>Math.round(x*1e9)/1e9
const distance=(a,b,p)=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/
  Math.hypot(a[0]-b[0],a[1]-b[1])
const avg=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
// Solve all eight parameters of an ordinary projective transform from
// image coordinates to the unit square. Separate from the product.
function solve(corners,p){
  const rows=[]
  for(const [i,[x,y]] of corners.entries()){
    const u=[0,1,1,0][i],v=[0,0,1,1][i]
    rows.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])
  }
  for(let i=0;i<8;i++){
    let best=i
    for(let j=i+1;j<8;j++)if(Math.abs(rows[j][i])>Math.abs(rows[best][i]))best=j
    const pivot=rows[best][i]
    assert.ok(Math.abs(pivot)>1e-9)
    ;[rows[best],rows[i]]=[rows[i],rows[best].map(x=>x/pivot)]
    for(let j=0;j<8;j++)if(i!==j){
      const k=rows[j][i]
      rows[j]=rows[j].map((x,n)=>x-k*rows[i][n])
    }
  }
  const [,,,a,b,c,d,e]=rows.map(r=>r[8])
  return (a*p[0]+b*p[1]+c)/(d*p[0]+e*p[1]+1)
}
function measure({corners,point},follow){
  const [a,b,d,c]=corners
  const [x,y]=avg(a,b),[u,v]=avg(c,d)
  const midpoint=((point[0]-x)*(u-x)+(point[1]-y)*(v-y))/((u-x)**2+(v-y)**2)
  const gap=distance(a,b,point),ratio=gap/(gap+distance(c,d,point))
  const center=sheetFraction(corners,point)
  assert.ok(Math.abs(center-solve(corners,point))<1e-9)
  const box=sheetCheck(corners,point)
  const result={midpoint,ratio,center,box}
  if(follow){
    const next=sheetRetap(corners,point,Array(5).fill(288),box)
    const fixed=j=>sheetCheck(corners,point,Array.from({length:5},(_,i)=>i===j?150:288))
    Object.assign(result,{corner:fixed(0),pointAgain:fixed(4),chosen:next?.range||box,review:next?.i??-1})
  }
  return result
}
const usable=r=>!!sheetQuestion(r)
function summarize(items,follow){
  const summary={n:items.length}
  for(const k of ['midpoint','ratio','center']){
    const e=items.map(t=>Math.abs(t.est[k]-t.truth))
    summary[k]={mean:round(e.reduce((x,y)=>x+y)/items.length),max:round(Math.max(...e))}
  }
  for(const k of follow?['box','corner','pointAgain','chosen']:['box']){
    const ready=items.filter(t=>t.est[k]),keep=ready.filter(t=>usable(t.est[k]))
    const missed=t=>t.truth*10000<t.est[k].low||t.truth*10000>t.est[k].high
    const meanWidth=rows=>rows.length?round(rows.reduce((x,t)=>x+t.est[k].high-t.est[k].low,0)/rows.length/10000):null
    summary[k]={computed:ready.length,missed:ready.filter(missed).length,width:meanWidth(ready),
      usable:keep.length,outside:keep.filter(missed).length,usedWidth:meanWidth(keep)}
  }
  if(follow)summary.recheck=[-1,0,1,2,3,4].map(i=>items.filter(t=>t.est.review===i).length)
  return summary
}
const methodNames=['midpoint','ratio','center','fivePoints','guard']
const counts=()=>Object.fromEntries(methodNames.map(k=>[k,{right:0,wrong:0,open:0}]))
const compare=(s,t)=>{
  const delta=k=>t.est[k]-s.est[k]
  const side=sheetSide(s.est.box,t.est.box)
  return [Math.sign(delta('midpoint')),Math.sign(delta('ratio')),Math.sign(delta('center')),
    Math.abs(delta('center'))>.05?Math.sign(delta('center')):0,side==='nearer'?-1:side==='farther'?1:0]
}
function add(scores,truth,results){
  for(let i=0;i<methodNames.length;i++)scores[methodNames[i]][!results[i]?'open':results[i]===truth?'right':'wrong']++
}
function cross(source,target){
  const all=counts(),apart=counts(),near=counts()
  for(const s of source)for(const t of target)if(s.axis===t.axis){
    const diff=t.truth-s.truth,results=compare(s,t),truth=Math.sign(diff)
    add(all,truth,results)
    if(Math.abs(diff)>=.2-1e-12)add(apart,truth,results)
    if(Math.abs(diff)<=.02+1e-12)add(near,truth,results)
  }
  return {all,apart,near}
}
function same(photos){
  const scores=counts()
  const draw={offered:0,open:0,withinThree:0}
  let sum=0,worst=0
  for(const a of photos)for(const b of photos)if(a!==b){
    for(const [i,s] of a.items.entries()){
      const t=b.items[i]
      assert.ok(s.id===t.id&&s.axis===t.axis&&s.truth===t.truth)
      add(scores,0,compare(s,t))
      if(!sheetSide(s.est.box,t.est.box)){draw.open++;continue}
      const d=distance(...sheetLine(t.corners,s.est.box.mark),t.point)
      draw.offered++;sum+=d;worst=Math.max(worst,d)
      if(d<=3)draw.withinThree++
    }
  }
  return {scores,draw:{...draw,meanPx:round(sum/draw.offered),meanFraction:round(sum/draw.offered/288),worstPx:round(worst)}}
}
function questions(rows,adaptive){
  const results={used:0,separated:0,scales:{},answers:0,covered:0,ambiguous:0,uncovered:0,wrong:0}
  for(const {est:{box}} of rows)if(usable(box)){
    const scale=adaptive?sheetQuestion(box).scale:200
    results.used++
    results.scales[scale]=(results.scales[scale]||0)+1
    let separated=true
    for(let ans=1;ans<100;ans++){
      // Independent inverse at every permitted slider value. Model
      // intervals are continuous, even between stored integer endpoints.
      const options=sheetRules(box,scale,ans)
      const compatible=[]
      for(const [rule,d,k] of [['share',100,0],['start',scale,0],['end',scale,(scale-100)*100]]){
        if((ans+3)*d-k>=box.low&&(ans-3)*d-k<=box.high)compatible.push(rule)
      }
      if(String(compatible)!==String(options))results.wrong++
      results.answers++
      if(!options.length)results.uncovered++
      else if(options.length===1)results.covered++
      else {results.ambiguous++;separated=false}
    }
    if(separated)results.separated++
  }
  assert.equal(results.wrong,0)
  return results
}
const src=['app/sheet.mjs','app/placement.mjs','reports/board-points.json','research/PLACE-PLAN.md',
  'research/PLACE-BOUNDS.md','research/placement-inputs.txt','research/placement-inputs.py',
  'research/placement-data.mjs','research/placement-score.mjs']
const report={
  scope:'Pre-existing calibration measurements. Many comparisons reuse the same marks. Constructed transfers and size questions. No human responses or learning outcomes.',
  sha256:Object.fromEntries(src.map(k=>[k,createHash('sha256').update(readFileSync(k)).digest('hex')])),
  photos:{}
}
const boards=placementData(development)
const proof=[]
for(const {group,name,items} of boards){
  for(const t of items){
    t.est=measure(t,group==='newViews')
    const r=t.est.box
    proof.push([name,...t.corners.flat(),...t.point,...(r?[r.low,r.mark,r.high]:[-1,-1,-1])].join(' '))
  }
  report.photos[name]=summarize(items,group==='newViews')
  console.log(name,items.length,report.photos[name].box.usable)
}
const dev=boards.filter(b=>b.group==='development'),newViews=boards.filter(b=>b.group==='newViews')
const source=dev.flatMap(b=>b.items),target=newViews.flatMap(b=>b.items)
assert.equal(source.length,1456)
report.development=summarize(source,false)
report.sameDevelopment=same(dev)
if(!development){
  assert.equal(target.length,1960)
  report.newViews=summarize(target,true)
  report.sameNew=same(newViews)
  report.between=cross(source,target)
  report.questions={planned:questions([...source,...target],true),double:questions([...source,...target],false)}
}
mkdirSync('work/line',{recursive:true})
const name='reports/placement.json'
const text=JSON.stringify(report,null,2)+'\n'
if(!development&&process.argv.includes('--check'))assert.equal(readFileSync(name,'utf8'),text)
else if(!development&&process.argv.includes('--write'))writeFileSync(name,text)
else writeFileSync('work/line/'+(development?'dev':'first')+'.json',text)
writeFileSync('work/line/'+(development?'dev':'full')+'.txt',proof.join('\n')+'\n')
console.log('Positions',proof.length)
