// Exploratory replay. Compare three examples per version. The scored speed
// is always absent from examples. No part of this code chooses a cutoff.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {normalizeMove,checkedMove,distanceMove} from '../app/move.mjs'
import {pickDetail,readDetail} from '../app/detail.mjs'

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const prior=JSON.parse(readFileSync('reports/speeds.json','utf8'))
for(const [name,digest] of Object.entries(prior.digests))assert.equal(sha(name),digest)
const data=JSON.parse(readFileSync('work/speeds.json'))
const tables=new Map()
for(const [task,index,group,rep,raw]of data){
  if(!tables.has(task))tables.set(task,Array.from({length:10},()=>({slow:[],fast:[],medium:[]})))
  tables.get(task)[index][group][rep]=checkedMove(normalizeMove(raw.map(([x,y,t])=>[x,y,t/1000])))
}
const add=(a,b)=>a+b
function run(train,test){
  const h=pickDetail(...train)
  const correct=[0,0],full=[0,0]
  let sideGiven=0,sideRight=0,agreeGiven=0,agreeRight=0
  for(const [i,trials]of test.entries()){
    assert.equal(trials.length,10)
    for(const q of trials){
      const d=train.map(v=>v.map(p=>distanceMove(q,p).loss).reduce(add,0))
      const right=d[i]<d[1-i]
      full[i]+=Math.abs(d[0]-d[1])<1e-8?.5:Number(right)
      const s=readDetail(h,q)
      correct[i]+=s.side===null?.5:Number(s.side===i)
      if(!['first','second'].includes(s.where))continue
      const belongs=s.where===(i?'second':'first')
      sideRight+=Number(belongs);sideGiven++
      if(right===belongs){agreeGiven++;agreeRight+=Number(belongs)}
    }
  }
  return {correct,full,offered:h.offered,strength:h.strength,sideGiven,sideRight,agreeGiven,agreeRight}
}
function summarize(A){
  const sum=k=>A.reduce((s,r)=>s+[r[k]].flat().reduce(add,0),0)
  return {pairs:A.length,n:A.length*20,detail:sum('correct'),full:sum('full'),both:A.filter(p=>p.correct.every(v=>v>=7)).length,
    sideGiven:sum('sideGiven'),sideRight:sum('sideRight'),agreeGiven:sum('agreeGiven'),agreeRight:sum('agreeRight')}
}
const results={}
for(const speed of ['fast','slow']){
  const other=speed==='fast'?'slow':'fast'
  const repeat=[],varied=[],both=[]
  for(const [task,g]of tables){
    for(let i=0;i<10;i+=2){
      const pair=g.slice(i,i+2)
      const test=pair.map(x=>x[speed])
      const base=run(pair.map(x=>x.medium.slice(0,3)),test)
      const change=run(pair.map(x=>[x.medium[0],x.medium[1],x[other][0]]),test)
      repeat.push(base);varied.push(change)
      if(base.offered&&change.offered)both.push([base,change])
    }
  }
  const score=(v,j)=>{
    const offered=v.filter(p=>p.offered),all=summarize(v)
    const sameCount=v.slice().sort((a,b)=>b.strength-a.strength).slice(0,prior.counts.offered)
    return {all,offered:summarize(offered),strongest27:summarize(sameCount),common:summarize(both.map(pair=>pair[j]))}
  }
  const summarizeChanges=key=>{
    const changes=repeat.map((p,i)=>varied[i][key].reduce(add,0)-p[key].reduce(add,0))
    return {better:changes.filter(x=>x>0).length,worse:changes.filter(x=>x<0).length,tie:changes.filter(x=>!x).length}
  }
  results[speed]={repeat:score(repeat,0),varied:score(varied,1),detail:summarizeChanges('correct'),wholePath:summarizeChanges('full')}
  assert.equal(results[speed].repeat.all.detail,prior.rates[speed].all.detail)
  assert.equal(results[speed].repeat.all.full,prior.rates[speed].all.full)
  const show=v=>[v.pairs,v.detail,v.full,v.both,v.sideGiven,v.sideRight,v.agreeGiven,v.agreeRight]
  console.log(speed)
  for(const group of ['all','offered','strongest27','common'])
    console.log(group,show(results[speed].repeat[group]).join('/'),show(results[speed].varied[group]).join('/'))
  console.log(summarizeChanges('correct'),summarizeChanges('full'))
}
writeFileSync('reports/variation.json',JSON.stringify({scope:'Exploratory comparison on reused exercises. Scored speed excluded from both sets of demonstrations.',
  source:sha('reports/speeds.json'),script:sha('research/variation.mjs'),results},null,2)+'\n')
