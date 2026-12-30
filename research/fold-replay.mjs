// Each real grid measurement is the shared starting example for two
// hypothetical makers. Subsequent answers are calculated, not testimony.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {placementData} from './placement-data.mjs'
import {sheetQuestion,sheetRules} from '../app/placement.mjs'
import {foldSheet,foldPlan,separatesFolds,readFolds} from '../app/fold-test.mjs'

const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const rows='work/line/full.txt'
assert.equal(sha(rows),JSON.parse(readFileSync('reports/placement-audit.json')).rowDigest)
const lines=readFileSync(rows,'utf8').trim().split('\n')
const rules=['share','start','end']
const pairs=[[0,1],[0,2],[1,2]]
const round=x=>Math.floor(x+.5+1e-10)
const scaled=(r,x,a,b)=>r==='start'?x:r==='share'?x*b/a:x+b-a
const percent=(rule,t,scale)=>round(100*scaled(rule,t*100,100,scale)/scale)
assert.deepEqual(rules.map(rule=>percent(rule,.4,200)),[40,20,70])
const allPairs=[]
for(let u=5;u<=80;u++)for(let v=u+1;v<=80;v++)allPairs.push([u,v])
const fixed=allPairs.map(()=>0)
const evidence=[],source=['research/FOUR-MARKS.md','research/fold-replay.mjs','reports/placement-audit.json',
  'research/placement-data.mjs','app/fold-test.mjs','app/placement.mjs','app/place-ruler.mjs']
const totals=()=>({pairs:0,invalid:0,uncertain:0,eligible:0,fixed:0,offered:0,ideal:0,swappedPass:0,
  duplicateChecks:0,duplicatePass:0,wrongChecks:0,wrongPass:0,max40:0,max60:0})
const report={
  scope:'Constructed pairs of rules and calculated answers on previously measured camera grids. This is a test of the task design. No participant saw these questions.',
  sha256:Object.fromEntries(source.map(k=>[k,sha(k)])),
  sources:{},contrasts:{},all:totals(),byInput:{invalid:0,usable:0,unique:0,ambiguous:0,none:0,wrong:0},
  first:{},second:{}
}
let idx=0
for(const {name,items} of placementData()){
  const stats=report.sources[name]=totals()
  for(const {truth} of items){
    const [id,...line]=lines[idx++].split(' ')
    assert.equal(name,id)
    const [low,mark,high]=line.slice(-3).map(Number),r={low,mark,high}
    const query=sheetQuestion(r)
    const by=report.byInput
    by[query?'usable':'invalid']++
    const models=rules.map(rule=>{
      if(!query)return null
      const scale=query.scale
      const value=percent(rule,truth,scale)
      const oracle=rule==='share'?100*truth:rule==='start'?10000*truth/scale:100-10000*(1-truth)/scale
      assert.equal(value,round(oracle))
      const answer=Math.max(1,Math.min(99,value))
      const compatible=sheetRules(r,scale,answer)
      if(compatible.length!==1){by[compatible.length?'ambiguous':'none']++;return null}
      if(compatible[0]!==rule){by.wrong++;return null}
      by.unique++
      return {...r,answer,scale,rule,...(rule==='share'?{}:{unit:'cm',tenths:200})}
    })
    for(const [j,k] of pairs){
      const contrast=report.contrasts[rules[j]+'-'+rules[k]]??=totals()
      function count(key){stats[key]++;contrast[key]++;report.all[key]++}
      count('pairs')
      if(!query){count('invalid');continue}
      const places=[models[j],models[k]]
      if(places.includes(null)){count('uncertain');continue}
      count('eligible')
      const sheets=[]
      for(let d=5;d<=80;d++)sheets[d]=foldSheet(places,d*10,'cm')
      let exists=false,minimum=Infinity
      for(let i=0;i<allPairs.length;i++){
        const [s,t]=allPairs[i]
        if(!separatesFolds(places,sheets[s],sheets[t]))continue
        fixed[i]++
        exists=true;minimum=Math.min(minimum,t)
        if(s===30&&t===45)count('fixed')
      }
      if(minimum<=40)count('max40')
      if(minimum<=60)count('max60')
      const plan=foldPlan(places)
      assert.equal(!!plan,exists)
      for(const cap of [40,60])assert.equal(!!foldPlan(places,'cm',cap),minimum<=cap)
      if(!plan)continue
      count('offered')
      const [a,b]=plan
      for(const [set,v]of [[report.first,a.n],[report.second,b.n]])set[v/10]=(set[v/10]||0)+1
      evidence.push([idx,low,mark,high,j,k,a.n,b.n,...plan.flatMap(s=>s.ranges.flatMap(r=>[r.low,r.high]))].join(' '))
      const answers=plan.map(s=>places.map(p=>round(scaled(p.rule,200*truth,200,s.n))))
      if(readFolds(places,plan,answers).both)count('ideal')
      if(readFolds(places,plan,answers.map(r=>[r[1],r[0]])).both)count('swappedPass')
      for(let i=0;i<2;i++){
        count('duplicateChecks')
        if(readFolds(places,plan,answers.map(r=>[r[i],r[i]])).both)count('duplicatePass')
        for(const alt of rules)if(alt!==places[i].rule){
          const copy=[answers[0],[...answers[1]]]
          copy[1][i]=round(scaled(alt,copy[0][i],a.n,b.n))
          count('wrongChecks')
          if(readFolds(places,plan,copy).both)count('wrongPass')
        }
      }
    }
  }
}
assert.equal(idx,lines.length)
const peak=Math.max(...fixed)
const ranked=allPairs.filter((_,i)=>fixed[i]===peak)
report.bestFixed={count:peak,ties:ranked.length,first:ranked[0]}
assert.equal(report.all.pairs,3416*3)
const proof=evidence.join('\n')+'\n'
report.rowsDigest=createHash('sha256').update(proof).digest('hex')
const text=JSON.stringify(report,null,2)+'\n',file='reports/fold-replay.json'
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),text)
else if(process.argv.includes('--write'))writeFileSync(file,text)
else writeFileSync('work/line/folds-first.json',text)
writeFileSync('work/line/folds.txt',proof)
console.log(report.byInput,report.all,report.bestFixed)
