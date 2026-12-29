// A leave-one-person-out, then leave-one-product-out replay. The consumer
// being tested can answer a question about another dessert, never this one.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {belief,bands,decide} from '../app/model.mjs'
const rows=JSON.parse(readFileSync('work/cream.json'))
const people=[...new Set(rows.map(r=>r.juge))]
const foods=[...new Set(rows.map(r=>r.produit))].sort()
const attrs=Object.keys(rows[0]).filter(k=>k.startsWith('id_')).map(k=>k.slice(3))
assert.deepEqual([people.length,foods.length,attrs.length,rows.length],[86,9,13,774])
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
const all=foods.map((_,i)=>i)
const hypotheses=bands(9)
const matrix=people.map(id=>foods.map(f=>rows.find(r=>r.produit===f && r.juge===id)))
const panels=matrix.map((_,i)=>matrix.filter((p,j)=>i!==j))
const classify=(r,k,d)=>Math.abs(r[k]-r['id_'+k])<=d ? 0 : Math.sign(r[k]-r['id_'+k])
let seed=741
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)

function policy(h,prior,query,target,oracle) {
  const replies=[]
  for(let step=0;step<3;step++){
    const m=belief(h,replies,prior)
    const i=m.choose(query,[target]).i
    assert.notEqual(i,target)
    assert.ok(!replies.some(r=>r.i===i))
    replies.push({i,y:oracle(i)})
  }
  return {prediction:decide(belief(h,replies,prior).distribution(target)),replies}
}
function allTriples(query) {
  const triples=[]
  for(const a of query) for(const b of query) if(a<b) for(const c of query) if(b<c) triples.push([a,b,c])
  assert.equal(triples.length,56)
  return triples
}
const schedules = all.map(t=>allTriples(all.filter(i=>i!==t)))
function fit(panel,attr,margin) {
  const score=all.map(i=>mean(panel.map(r=>r[i][attr])))
  const order=all.slice().sort((i,j)=>score[i]-score[j])
  const others=panel.map(row=>order.map(i=>classify(row[i],attr,margin)))
  // A separate exploratory model can also consult the other panelists'
  // response patterns. Split prior mass equally between examples and bands.
  const library=hypotheses.concat(others)
  const prior=library.map((_,i)=>i<hypotheses.length?.5/hypotheses.length:.5/others.length)
  return {order,others,library,prior}
}
function predict(fit,target,read) {
  const {order,others,library,prior}=fit
  const query=all.filter(i=>i!==target)
  const oracle=i=>{assert.ok(query.includes(i));return read(order[i])}
  const group=decide(others.reduce((p,row)=>{p[row[target]+1]+=1/others.length;return p},[0,0,0]))
  const initial=decide(belief(hypotheses).distribution(target))
  const {prediction:active,replies}=policy(hypotheses,null,query,target,oracle)
  const cohort=policy(library,prior,query,target,oracle).prediction
  const uniform=schedules[target].map(s=>decide(belief(hypotheses,s.map(i=>({i,y:oracle(i)}))).distribution(target)))
  return {preds:{group:[group],initial:[initial],active:[active],uniform,cohort:[cohort]},replies}
}
function interval(changes){
  const draws=Array.from({length:2000},()=>mean(changes.map(()=>changes[Math.floor(random()*changes.length)]))).sort((a,b)=>a-b)
  return {difference:mean(changes),lo:draws[49],hi:draws[1949]}
}
function run(attr,d){
  const scores={},hist=[0,0,0],confusion=Array.from({length:3},()=>[0,0,0])
  for(const [u,test] of matrix.entries()){
    const model=fit(panels[u],attr,d)
    for(const t of all){
      const read=i=>classify(test[i],attr,d)
      const {preds}=predict(model,t,read)
      const actual=read(model.order[t])
      hist[actual+1]++
      confusion[actual+1][preds.active[0]+1]++
      for(const [method,v] of Object.entries(preds)){
        scores[method]??={loss:people.map(()=>0),accuracy:people.map(()=>0)}
        const s=scores[method]
        s.loss[u]+=mean(v.map(y=>Math.abs(y-actual)))/foods.length
        s.accuracy[u]+=mean(v.map(y=>Number(y===actual)))/foods.length
      }
    }
  }
  const summary=Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,{loss:mean(v.loss),accuracy:mean(v.accuracy)}]))
  const diff=other=>interval(scores.active.loss.map((v,i)=>v-scores[other].loss[i]))
  return {attribute:attr,margin:d,labels:hist,confusion,summary,activeMinusGroup:diff('group'),activeMinusUniform:diff('uniform')}
}
const results=[]
for (const d of [1,.5,1.5]){
  for (const attr of ['fermete',...attrs.filter(x=>x!=='fermete')]){
    const row=run(attr,d)
    results.push(row)
    console.log(attr,d,...Object.values(row.summary).map(x=>x.loss.toFixed(4)))
  }
}
writeFileSync('reports/panel.json',JSON.stringify({unit:'person',people:people.length,products:foods.length,
  primary:'fermete',margin:1,queries:3,randomSets:56,slip:.12,results},null,2)+'\n')
console.log(results[0])
