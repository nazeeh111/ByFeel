// Compare the original claim to a check on the new display. Use the second
// destination repeat only to grade the decision. No response row is retained.
import {contrastOrder} from '../app/notice.mjs'
import {recheckContrast} from '../app/notice-check.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const extra=process.argv.includes('--remaining')
const raw=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','research/display-inputs.py',...(extra?['--remaining']:[])]))
const labels=Object.keys(raw),ids=Array.from({length:8},(_,i)=>i)
assert.equal(labels.length,extra?13:2)
const modes=['old','observer','confirm','retry','randomRetry','local','localNext','randomLocalNext']
function table(){
  return Object.fromEntries(modes.map(k=>[k,{again:0,changed:0,tie:0,noPair:0,questions:0,
    revised:0,revisedAgain:0,revisedChange:0,revisedTie:0}]))
}
function pick(rows,{i,j}){return rows.map(row=>row[i]===row[j]?null:row[i]>row[j]?i:j)}
function probe(pairs,now,alone,local,n){
  let cost=0
  for(let k=0;k<Math.min(n,pairs.length);k++){
    const pair=pairs[k]
    const votes=pick(now,pair)
    if(alone)votes[0]=null
    const r=recheckContrast(pair,votes,alone)
    cost+=alone?1:2
    if(r.state==='again'||r.state==='observerAgain')return {cost,pair,old:true}
    if(local&&r.state==='changed')return {cost,pair:{...pair,choices:r.choices},old:false}
  }
  return {cost}
}
function grade(row,recheck,final,weight=6){
  const {cost,pair,old}=recheck
  row.questions+=cost*weight
  if(!pair){row.noPair+=weight;return}
  const later=pick(final,pair)
  const changed=later.some((v,k)=>v!==null&&v!==pair.choices[k])
  const status=changed?'changed':later.includes(null)?'tie':'again'
  row[status]+=weight
  if(!old){
    row.revised+=weight
    row[changed?'revisedChange':status==='again'?'revisedAgain':'revisedTie']+=weight
  }
}
function permutations(pairs){
  if(pairs.length<2)return [pairs]
  return pairs.flatMap((x,i)=>permutations(pairs.filter((_,j)=>i!==j)).map(other=>[x,...other]))
}

function assess(one,two){
  const t=table(),a=raw[one],b=raw[two]
  for(const i of ids)for(const j of ids)if(i!==j){
    for(const src of [0,2,4])for(const dst of [0,2,4])if(src!==dst){
      const origin=[a[i][src],b[j][src]],now=[a[i][dst],b[j][dst]],final=[a[i][dst+1],b[j][dst+1]]
      for(const anchor of [0,1,2,3]){
        const choices=contrastOrder(origin,anchor)
        grade(t.old,{pair:choices[0],old:true,cost:0},final)
        grade(t.observer,probe(choices,now,true,false,2),final)
        grade(t.confirm,probe(choices,now,false,false,1),final)
        grade(t.retry,probe(choices,now,false,false,2),final)
        grade(t.local,probe(choices,now,false,true,1),final)
        grade(t.localNext,probe(choices,now,false,true,2),final)
        const shuffled=permutations(choices)
        for(const order of shuffled){
          grade(t.randomRetry,probe(order,now,false,false,2),final,6/shuffled.length)
          grade(t.randomLocalNext,probe(order,now,false,true,2),final,6/shuffled.length)
        }
      }
    }
  }
  assert.ok(Object.values(t).every(r=>r.again+r.changed+r.tie+r.noPair===6*1344))
  return t
}
const add=(a,b)=>{for(const k of modes)for(const field in a[k])a[k][field]+=b[k][field]}
function release(r){
  for(const k of modes)for(const field in r[k])r[k][field]=Math.round(r[k][field]/6*1e6)/1e6
  return r
}
const total=table(),details=[]
for(const one of labels)for(const two of labels)if(one!==two&&(extra||one==='Sharpness')){
  const result=assess(one,two)
  add(total,result)
  details.push({one,two,again:Object.fromEntries(modes.map(k=>[k,Math.round(result[k].again/6*1e6)/1e6]))})
}
const files=['app/notice.mjs','app/notice-check.mjs','research/display-inputs.py','research/display-score.mjs','research/repeat-inputs.py']
const output={scope:'Cross-display comparison replay. The same people, products and ratings recur. No transfer of skill measured.',
  hashes:Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync(f)).digest('hex')])),
  labels,comparisons:details.length,opportunities:details.length*1344,scores:release(total),details}
const name=extra?'display-other':'display'
if(!extra)assert.equal(output.scores.old.again,242)
if(process.argv.includes('--check'))assert.deepEqual(output,JSON.parse(readFileSync('reports/'+name+'.json')))
else writeFileSync('work/cues/'+name+'.json',JSON.stringify(output,null,2)+'\n')
console.log(output.comparisons,output.opportunities)
for(const k of modes)console.log(k,...Object.values(output.scores[k]))
