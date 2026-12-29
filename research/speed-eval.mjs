// The features see six reference strokes only. Pilot omitted before reading.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {normalizeMove,checkedMove,distanceMove} from '../app/move.mjs'
import {detailList,pickDetail,readDetail} from '../app/detail.mjs'

const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const digests=Object.fromEntries(['app/detail.mjs','app/move.mjs','research/speed-inputs.py','research/ONE-DETAIL.md','research/speed-eval.mjs','work/speeds.json'].map(p=>[p,sha(p)]))
assert.equal(digests['work/speeds.json'],'ad90f03891dea10e4e26ea0ceb7a82d956ad8555e99c87366069cb2469d05eca')
const rows=JSON.parse(readFileSync('work/speeds.json','utf8'))
const groups={}
const lengths={medium:[],slow:[],fast:[]}
const counts={raw:rows.length,rejected:0,reasons:{},duplicates:0,considered:0,noThree:0,nullChecked:0,nullOffered:0,offered:0,details:[0,0,0]}
for(const [gesture,source,speed,trial,raw]of rows){
  groups[gesture]??=Array.from({length:10},()=>({medium:[],slow:[],fast:[]}))
  try{
    const m=checkedMove(normalizeMove(raw.map(([x,y,t])=>[x,y,t/1000])))
    groups[gesture][source][speed][trial]={m,key:JSON.stringify(raw)}
    lengths[speed].push(m.seconds)
  }catch(e){counts.rejected++;counts.reasons[e.message]=(counts.reasons[e.message]||0)+1}
}
function median(x){
  x=x.slice().sort((a,b)=>a-b)
  return (x[(x.length-1)>>1]+x[x.length>>1])/2
}
const duration=Object.fromEntries(Object.entries(lengths).map(([k,v])=>[k,{valid:v.length,medianSeconds:median(v)}]))
const byChance=(x,y)=>Math.abs(x-y)<1e-8?.5:x<y?1:0
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
function summarizePair(pair){
  counts.considered++
  const refs=pair.map(x=>[x.medium[0],x.medium[1],x.medium[2]])
  if(refs.flat().some(x=>!x)){counts.noThree++;return null}
  const seen=new Set(refs.flat().map(x=>x.key))
  const training=refs.map(g=>g.map(x=>x.m))
  const f=pickDetail(...training)
  const one=detailList(...training).reduce((a,b)=>a.span>=b.span?a:b)
  if(f.offered){counts.offered++;counts.details[f.axis]++}
  const result={axis:f.axis,at:f.at,offered:f.offered,stats:{}}
  for(const speed of ['medium','fast','slow']){
    const group=[]
    for(const [side,set]of pair.entries()){
      const score={n:0,detail:0,center:0,ends:0,full:0,gaveSide:0,rightSide:0}
      for(const trial of set[speed].slice(speed==='medium'?3:0)){
        if(!trial)continue
        if(seen.has(trial.key)){counts.duplicates++;continue}
        const q=trial.m
        const choice=readDetail(f,q)
        const selected=choice.side===null?.5:Number(side===choice.side)
        const most=readDetail({...one,boundary:(one.left.mean+one.right.mean)/2},q)
        const errors=fn=>training.map(ms=>mean(ms.map(m=>fn(m,q))))
        const match=fn=>{const d=errors(fn);return byChance(d[side],d[1-side])}
        score.n++
        score.detail+=selected
        score.center+=most.side===null?.5:Number(side===most.side)
        score.ends+=match((m,b)=>[0,48].reduce((s,j)=>s+Math.hypot(m.points[j][0]-b.points[j][0],m.points[j][1]-b.points[j][1]),0))
        score.full+=match((m,b)=>distanceMove(m,b).loss)
        if(choice.where==='first'||choice.where==='second'){
          score.gaveSide++
          score.rightSide+=Number(choice.where===(side===0?'first':'second'))
        }
      }
      group.push(score)
    }
    result.stats[speed]=group
  }
  return result
}
const records=[]
for(const [gesture,g]of Object.entries(groups)){
  for(let i=0;i<10;i+=2){
    const r=summarizePair(g.slice(i,i+2))
    if(r)records.push({gesture,...r})
  }
  for(const source of g){
    const nulls=[[0,2,4],[1,3,5]].map(rep=>rep.map(i=>source.medium[i]?.m))
    if(!nulls.flat().every(Boolean))continue
    counts.nullChecked++
    if(pickDetail(...nulls).offered)counts.nullOffered++
  }
}
function sum(group){
  return group.reduce((s,v)=>{
    for(const key of Object.keys(v))s[key]=(s[key]||0)+v[key]
    return s
  },{})
}
function report(records,speeds){
  const pairs=records.map(p=>[0,1].map(side=>sum(speeds.map(s=>p.stats[s][side]))))
  const both70=pairs.filter(pair=>pair.every(v=>v.n>0&&v.detail/v.n>=.7)).length
  const bothFull70=pairs.filter(pair=>pair.every(v=>v.n>0&&v.full/v.n>=.7)).length
  return {pairs:pairs.length,both70,bothFull70,...sum(pairs.flat())}
}
const rates=Object.fromEntries(Object.entries({changed:['slow','fast'],medium:['medium'],slow:['slow'],fast:['fast']}).map(([key,speeds])=>
  [key,{all:report(records,speeds),offered:report(records.filter(p=>p.offered),speeds)}]))
// Group test counts by the task. The public report needs neither a
// contributor's position in the input files nor their individual counts.
const tasks=Object.keys(groups).map(gesture=>{
  const selected=records.filter(p=>p.gesture===gesture)
  const results=Object.fromEntries(['medium','slow','fast'].map(k=>[k,{
    all:report(selected,[k]),offered:report(selected.filter(p=>p.offered),[k])
  }]))
  return {gesture,results}
})
const proof={scope:'Totals by shape. Conditional evidence in reused subjects. No learners received coaching.',digests,duration,counts,rates,tasks}
console.log(JSON.stringify({counts,duration,rates},null,2))
writeFileSync('reports/speeds.json',JSON.stringify(proof,null,2)+'\n')
