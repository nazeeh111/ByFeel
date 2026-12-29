// Replay the final app's exercised comparisons without showing it a query
// while deciding which marker or interval it will use. This is a secondary
// analysis. The basic detail score was developed in a prior, separate check.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {normalizeMove,checkedMove} from '../app/move.mjs'
import {pickDetail,readDetail} from '../app/detail.mjs'
import {detailAnswer} from '../app/two-ways.mjs'

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const before=JSON.parse(readFileSync('reports/speeds.json','utf8'))
for(const [path,digest] of Object.entries(before.digests))assert.equal(sha(path),digest)
const rows=JSON.parse(readFileSync('work/speeds.json'))
const groups=new Map()
for(const [task,i,condition,n,path] of rows){
  if(!groups.has(task))groups.set(task,Array.from({length:10},()=>({})))
  const g=groups.get(task)[i]
  g[condition]??=[]
  g[condition][n]=checkedMove(normalizeMove(path.map(([x,y,t])=>[x,y,t/1000])))
}
const bySource=new Set()
function assess(speeds){
  const report={offered:0,cases:0,withDetail:0,feedback:0,correct:0,incorrect:0,other:{},tasks:{}}
  for(const [task,g]of groups)for(let j=0;j<10;j+=2){
    const pair=g.slice(j,j+2)
    const reference=pair.map(r=>r.medium.slice(0,3))
    const f=pickDetail(...reference)
    if(f.offered)report.offered++
    const counters={labels:0,failures:0}
    for(const speed of speeds)for(let k=0;k<2;k++){
      const held=pair[k][speed].slice(speed==='medium'?3:0)
      for(const [n,x]of held.entries()){
        const id=[task,j+k,speed,n].join('-')
        assert.ok(!bySource.has(id))
        bySource.add(id)
        report.cases++
        if(f.offered)report.withDetail++
        const r=detailAnswer(reference,f,x)
        if(r.state==='match'){
          counters.labels++;report.feedback++
          if(r.side===k)report.correct++
          else {counters.failures++;report.incorrect++}
        }else report.other[r.state]=(report.other[r.state]??0)+1
      }
    }
    const totals=report.tasks[task]??={labels:0,failures:0}
    totals.labels+=counters.labels
    totals.failures+=counters.failures
  }
  assert.equal(report.feedback,report.correct+report.incorrect)
  assert.equal(report.feedback+Object.values(report.other).reduce((x,y)=>x+y,0),report.cases)
  return report
}
const speed={medium:assess(['medium']),changed:assess(['fast','slow'])}
assert.equal(bySource.size,4320)
const development={}
if(!process.argv.includes('--speed-only')){
  const {groups:writing}=await import('./paths.mjs')
  const curves=[]
  let negatives=0,comparisons=0
  for(const g of writing){
    for(let j=1;j<g.length;j+=2){
      const p=g.slice(j-1,j+1).map(d=>d.map(r=>r.m))
      const h=pickDetail(...p.map(d=>d.slice(0,3)))
      const count=p.reduce((s,v,i)=>s+v.slice(3).filter(m=>readDetail(h,m).side===i).length,0)
      curves.push({show:h.offered,count})
    }
    for(const s of g){
      const h=pickDetail([s[0].m,s[2].m],[s[1].m,s[3].m])
      comparisons++
      negatives+=Number(h.offered)
    }
  }
  const selected=curves.filter(x=>x.show)
  Object.assign(development,{pairs:curves.length,selected:selected.length,correct:selected.reduce((n,x)=>n+x.count,0),queries:selected.length*4,
    sameSource:comparisons,falseOffer:negatives})
}
const output={description:'Exploratory replay of displayed feedback. Correct means agreement with the generating example set. The original exercise did not use BY FEEL or involve a novice imitating a teacher.',
  digests:Object.fromEntries(['app/detail.mjs','app/two-ways.mjs','app/move.mjs','research/contrast-eval.mjs','research/paths.mjs','reports/speeds.json'].map(p=>[p,sha(p)])),speed,development}
for(const [k,v] of Object.entries(speed))console.log(k,{...v,pairs:undefined})
console.log('development',development)
if(!process.argv.includes('--speed-only'))writeFileSync('reports/coach.json',JSON.stringify(output,null,2)+'\n')
