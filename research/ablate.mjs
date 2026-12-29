// Exploratory decompositions, chosen after inspecting the main benchmark.
// The second held-out consumer is absent from the reference panel too.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {belief,bands,decide} from '../app/model.mjs'
const rows=JSON.parse(readFileSync('work/cream.json'))
const ids=[...new Set(rows.map(r=>r.juge))]
const foods=[...new Set(rows.map(r=>r.produit))].sort()
const all=foods.map((_,i)=>i)
const data=ids.map(id=>foods.map(f=>rows.find(r=>r.juge===id&&r.produit===f)))
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length
const labels=p=>p.map(r=>Math.abs(r.fermete-r.id_fermete)<=1?0:Math.sign(r.fermete-r.id_fermete))
const possible=bands(9)
const scores=[]
const predictions=[]
for(const [index,user] of data.entries()){
  const donor=(index+43)%86
  const panel=data.filter((_,i)=>i!==index && i!==donor)
  const order=all.slice().sort((a,b)=>mean(panel.map(p=>p[a].fermete))-mean(panel.map(p=>p[b].fermete)))
  const sort=p=>order.map(i=>p[i])
  const others=panel.map(p=>sort(labels(p)))
  const h=possible.concat(others)
  const prior=h.map((_,i)=>.5/(i<possible.length?possible.length:others.length))
  const own=sort(labels(user)),foreign=sort(labels(data[donor]))
  const root=belief(h,[],prior)
  const scoresForUser={}
  for(const t of all){
    const query=all.filter(i=>i!==t)
    function predict(person,count){
      let m=root
      const replies=[]
      while(replies.length<count){
        const i=m.choose(query,[t]).i
        assert.ok(i!==t && !replies.some(r=>r.i===i))
        replies.push({i,y:person[i]})
        m=belief(h,replies,prior)
      }
      return decide(m.distribution(t))
    }
    const random=[]
    for(const a of query) for(const b of query) if(b>a) for(const c of query) if(c>b){
      const probs=belief(h,[a,b,c].map(i=>({i,y:own[i]})),prior).distribution(t)
      random.push(decide(probs))
    }
    assert.equal(random.length,56)
    const group=decide(others.reduce((counts,r)=>{counts[r[t]+1]+=1/others.length;return counts},[0,0,0]))
    const preds={group:[group],zero:[predict(own,0)],one:[predict(own,1)],two:[predict(own,2)],three:[predict(own,3)],
      uniform:random,otherPerson:[predict(foreign,3)]}
    predictions.push({group,truth:own[t],prediction:preds.three[0],other:preds.otherPerson[0]})
    for(const [method,v] of Object.entries(preds)){
      const row=scoresForUser[method]??={loss:0,accuracy:0}
      row.loss+=mean(v.map(y=>Math.abs(y-own[t])))/9
      row.accuracy+=mean(v.map(y=>Number(y===own[t])))/9
    }
  }
  scores.push(scoresForUser)
}
let seed=1648
const draw=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
function delta(k){
  const v=scores.map(row=>row.three.loss-row[k].loss)
  // Resample donor pairs as units because each supplies the other's controls.
  const pair=v.slice(0,43).map((x,i)=>(x+v[i+43])/2)
  const draws=Array.from({length:5000},()=>mean(pair.map(()=>pair[Math.floor(draw()*43)]))).sort((a,b)=>a-b)
  return {difference:mean(v),lo:draws[124],hi:draws[4874],peopleImproved:v.filter(x=>x< -1e-8).length,peopleWorse:v.filter(x=>x>1e-8).length}
}
const report={population:84,pairs:43,products:9,attribute:'firmness',margin:1,summary:{},threeMinus:{}}
for(const k of Object.keys(scores[0])){
  report.summary[k]={loss:mean(scores.map(r=>r[k].loss)),accuracy:mean(scores.map(r=>r[k].accuracy))}
  if(k!=='three')report.threeMinus[k]=delta(k)
}
report.matchedGroup=predictions.filter(r=>r.prediction===r.group).length
report.corrected=predictions.filter(r=>r.prediction===r.truth&&r.group!==r.truth).length
report.broke=predictions.filter(r=>r.prediction!==r.truth&&r.group===r.truth).length
console.log(report)
writeFileSync('reports/ablation.json',JSON.stringify(report,null,2)+'\n')
