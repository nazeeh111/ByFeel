// The physical ordering is read only from integer grid indices. The
// product sees two projected positions and the actual marked reference.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {passDirection,tapRadius} from '../app/approach.mjs'
import {viewCheck} from '../app/view-angle.mjs'
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const data=JSON.parse(readFileSync('work/boards/grids.json','utf8'))
const w=288,h=216,e=tapRadius(w,h)
const methods=['point','plain','wide','edge','ratio','parallel']
const absCross=(p,s,t)=>Math.abs((p[0]-s[0])*(t[1]-s[1])-(p[1]-s[1])*(t[0]-s[0]))
const metric=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const quantize=p=>p.map(Math.round)
const inputs=['research/board-corners.py','research/board-inputs.py','research/boards.txt','research/board-score.mjs',
  'research/BOARD-PLAN.md','research/TWO-EDGES-PLAN.md','app/approach.mjs','app/straight-edge.mjs','app/parallel.mjs','app/view-angle.mjs']
const report={scope:'Static board intersections in 26 photographs and four calculated camera controls. No motion judgments, tracking or learner data.',
  sha256:Object.fromEntries(inputs.map(p=>[p,hash(p)])),settings:{w,h,e},photos:{},totals:{},controls:{}}
function add(summary,group,estimates,equal){
  const g=summary[group]??={n:0}
  g.n++
  for(const [key,call] of Object.entries(estimates)){
    const entry=g[key]??={right:0,wrong:0,open:0}
    if(call===0)entry.open++
    else if(call===1&&!equal)entry.right++
    else entry.wrong++
  }
}
function score(points,totals){
  const summary={}
  assert.equal(new Set(points.map(String)).size,54)
  assert.ok(points.every(([x,y])=>x>=0&&x<w&&y>=0&&y<h))
  const at=(x,y)=>points[y*9+x]
  for(const reverse of [false,true])for(const swap of [false,true]){
    const depth=swap?8:5,span=swap?5:8
    const grid=(x,y)=>{
      const d=reverse?depth-y:y
      return swap?at(d,x):at(x,d)
    }
    const base=grid(0,0),end=grid(span,0),far=[grid(0,depth),grid(span,depth)]
    const loc=[]
    for(let y=1;y<=depth;y++)for(let x=0;x<=span;x++)loc.push({x,y,tip:grid(x,y)})
    function calls(p,q,full){
      const attempt={before:{tip:p,base},now:{tip:q,base}}
      const s=absCross(p,base,end),t=absCross(q,base,end)
      const edge={before:{...attempt.before,end},now:{...attempt.now,end}}
      const single=passDirection(edge,w,h)
      const out={
        point:viewCheck(attempt,e).state==='stable'?passDirection(attempt,w,h):0,
        plain:Math.sign(s-t),
        wide:Math.abs(s-t)>4*e*metric(base,end)?Math.sign(s-t):0,edge:single
      }
      if(full){
        out.ratio=Math.sign(s*absCross(q,...far)-t*absCross(p,...far))
        out.parallel=passDirection({before:{...edge.before,far},now:{...edge.now,far}},w,h)
      }
      return out
    }
    for(let j=1;j<loc.length;j++)for(let i=0;i<j;i++){
      const a=loc[j],b=loc[i],equal=a.y===b.y,full=a.y!==depth
      if(equal&&!full)continue
      const results=calls(a.tip,b.tip,full),inverse=calls(b.tip,a.tip,full)
      for(const key of Object.keys(results))assert.ok(results[key]===-inverse[key],key+' changed under time reversal')
      const groups=equal?['same']:['all']
      if(!equal&&a.x===b.x)groups.push('straight')
      if(!equal&&Math.abs(a.x-b.x)>=3)groups.push('sideways')
      if(full&&!equal)groups.push('between')
      for(const g of groups){
        const entries={...results}
        if(!['between','same'].includes(g)){delete entries.ratio;delete entries.parallel}
        add(summary,g,entries,equal)
        add(totals,g,entries,equal)
      }
    }
  }
  return summary
}
const mapGrid=f=>Array.from({length:54},(_,i)=>quantize(f(i%9,Math.floor(i/9))))
const perspective=(x,y)=>{
  const s=1+.11*x
  return [27+47*x/s,109+33*(y-2.5)/s]
}
for(const [model,f] of Object.entries({flat:(x,y)=>[35+26*x,34+26*y],
  shear:(x,y)=>[228-23*x+5*y,40+3*x+9*y],
  perspective,mirror:(x,y)=>{const [u,v]=perspective(x,y);return [287-u,v]}})){
  const result=score(mapGrid(f),{})
  report.controls[model]=result
  if(['flat','shear'].includes(model)){
    assert.equal(result.all.edge.wrong,0)
    assert.equal(result.same.edge.wrong,0)
  }
  assert.equal(result.between.parallel.wrong,0)
  assert.equal(result.same.parallel.wrong,0)
}
assert.deepEqual(Object.keys(data),readFileSync('research/boards.txt','utf8').trim().split('\n').map(line=>line.split('.')[0]))
for(const [name,record] of Object.entries(data)){
  assert.equal(record.n,54)
  assert.ok(record.residual<8&&record.low>80)
  report.photos[name]={residual:record.residual,low:record.low,...score(record.points,report.totals)}
  if(process.env.PROGRESS)console.log('Scored',name)
}
for(const [name,row] of Object.entries(report.totals)){
  console.log(name,row.n,Object.entries(row).slice(1).map(([m,r])=>m+' '+r.right+'/'+r.wrong+
    ' in '+Object.values(report.photos).filter(s=>s[name][m].wrong>0).length).join(' | '))
}
const content=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync('reports/boards.json','utf8'),content)
else if(process.argv.includes('--write'))writeFileSync('reports/boards.json',content)
else writeFileSync('work/boards/results.json',content)
