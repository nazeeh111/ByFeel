// Exact checks of the actual JS, plus a secondary nonmonotonic stress test.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {callBounds,nextCall,compareCalls} from '../app/calls.mjs'
import {callPaths} from '../app/call-paths.mjs'
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const design=JSON.parse(readFileSync('reports/call-design.json'))
assert.equal(sha('app/call-paths.mjs'),design.digest)
const seq=n=>Array.from({length:n},(_,i)=>i)
function run(n,answer) {
  const out=[]
  for(;;){
    const p=nextCall(n,out)
    if(p===null)return out
    assert.ok(p>=0&&p<n&&!out.some(([j])=>p===j)&&out.length<5)
    out.push([p,answer(p,out.length)])
  }
}
function exact(n) {
  let pairs=0,ordered=0,direct=0,atPicture=0,clean=0,refusals=0,unsettled=0
  const noWitness=[],traces=[]
  for(const a of seq(n+1)){
    const cleanA=run(n,i=>i>=a)
    assert.deepEqual(cleanA.map(([i])=>i),callPaths[n][a])
    assert.deepEqual(callBounds(n,cleanA).exact,[a])
    assert.deepEqual(callBounds(n,cleanA).possible,seq(n+1).filter(t=>Math.abs(t-a)<=1))
    for(const b of seq(a+1)){
      const c=compareCalls(n,cleanA,run(n,i=>i>=b))
      if(b===a){assert.equal(c.focus,null);continue}
      clean++
      if(c.focus)direct++
      if(c.earlier)ordered++
      if(c.atPicture)atPicture++
      assert.equal(!!c.earlier,a-b>=3)
      if(c.earlier&&!c.atPicture)noWitness.push([b,a])
    }
    for(const flip of seq(Math.min(5,n)+1)){
      traces.push({a,answers:run(n,(i,k)=>(i>=a)!==(k===flip))})
    }
    for(const skip of seq(Math.min(5,n))){
      const ans=run(n,(i,k)=>k===skip?null:i>=a)
      assert.ok(callBounds(n,ans).possible.includes(a))
      const c=compareCalls(n,ans,cleanA)
      assert.ok(!c.earlier&&c.skipped)
      refusals++
    }
  }
  for(const x of traces)for(const y of traces){
    pairs++
    const c=compareCalls(n,x.answers,y.answers)
    if(c.earlier){
      assert.equal(c.earlier===1?x.a<y.a:y.a<x.a,true)
      if(c.atPicture){
        const i=c.focus.i
        assert.equal(i>=x.a,c.focus.act)
        assert.equal(i>=y.a,c.focus.other)
      }
    }else unsettled++
  }
  const report=design.results[n]
  assert.deepEqual([clean,direct,ordered,atPicture],
    [report.pairs,report.chosen.direct,report.chosen.ordered,report.chosen.orderedAtDirectPicture])
  return {n,clean,direct,ordered,atPicture,noWitness,refusals,pairs,unsettled}
}
const tests=seq(9).map(i=>exact(i+4))

const rows=JSON.parse(readFileSync('work/cream.json'))
const foods=[...new Set(rows.map(r=>r.produit))].sort()
const raters=[...new Set(rows.map(r=>r.juge))]
assert.deepEqual([raters.length,foods.length,rows.length],[86,9,774])
const M=raters.map(id=>foods.map(item=>rows.find(r=>r.juge===id&&r.produit===item)))
const all=seq(foods.length)
const totals=all.map(i=>M.reduce((s,r)=>s+r[i].fermete,0))
const fixtures=[[0,2,4,6,8],design.results[9].fixedPictures]
function feed(values,method){
  if(method==='adaptive')return run(9,i=>values[i])
  const fixed=method==='even'?fixtures[0]:fixtures[1]
  return fixed.map(p=>[p,values[p]])
}
function panel(margin) {
  let pairs=0,differ=0,nonmonotone=0,opposedBothWays=0
  const methods=Object.fromEntries(['adaptive','even','bestOrderFixed'].map(k=>[k,{direct:0,reversals:0,
    order:0,oppositeElsewhere:0,unsupportedOnFull:0,orderOnMonotone:0,cleanConflicts:0}]))
  for(let a=0;a<M.length;a++)for(let b=0;b<a;b++){
    pairs++
    const score=all.map(i=>totals[i]-M[a][i].fermete-M[b][i].fermete)
    const ranking=all.slice().sort((i,j)=>score[i]-score[j]||i-j)
    const labels=who=>ranking.map(i=>M[who][i].fermete+margin>=M[who][i].id_fermete)
    const x=labels(a),y=labels(b)
    const full=compareCalls(9,x.map((v,i)=>[i,v]),y.map((v,i)=>[i,v]))
    if(full.reversal)nonmonotone++
    if(full.focus)differ++
    if(full.conflicts.some(v=>v.act)&&full.conflicts.some(v=>!v.act))opposedBothWays++
    for(const [m,r] of Object.entries(methods)){
      const c=compareCalls(9,feed(x,m),feed(y,m))
      if(c.focus){r.direct++;if(!full.reversal)r.cleanConflicts++}
      if(c.reversal)r.reversals++
      if(c.earlier){
        r.order++
        if(!full.reversal)r.orderOnMonotone++
        const [l,h]=c.earlier===1?[x,y]:[y,x]
        if(all.some(i=>!l[i]&&h[i]))r.oppositeElsewhere++
        const [first,last]=c.earlier===1?full.bounds:full.bounds.slice().reverse()
        if(!(first.possible.at(-1)<last.possible[0]))r.unsupportedOnFull++
      }
    }
  }
  return {margin,pairs,differ,nonmonotone,opposedBothWays,methods}
}
const report={design:sha('reports/call-design.json'),source:sha('app/calls.mjs'),data:sha('work/cream_id.rda'),
  scope:'Single-change guarantees. Public panel ratings reused as binary data, no intervention or skill test.',tests,fixtures,
  panels:[panel(0),panel(1)]}
writeFileSync('reports/calls.json',JSON.stringify(report,null,2)+'\n')
console.log(tests.at(-1))
console.log(JSON.stringify(report.panels,null,2))
