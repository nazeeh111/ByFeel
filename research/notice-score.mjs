// First session only selects the pair. Each of the two original directions
// must survive independently. Reversing both is a failure, not an agreement.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {sharedContrast,noticePair,noticeAgain} from '../app/notice.mjs'

const tables=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','research/repeat-inputs.py'],{encoding:'utf8'}))
const indices=n=>Array.from({length:n},(_,i)=>i)
const methods=['shared','maker','observer','uniform','clear','gapTwo','half','withException']
const row=()=>({again:0,changed:0,tie:0,noPair:0})
const sheet=()=>Object.fromEntries(methods.map(k=>[k,row()]))
const screens=indices(3).flatMap(i=>indices(3).filter(j=>j!==i).map(j=>[i,j]))
const singleGap=(arr,i,j)=>arr[i]===arr[j]?0:1+arr.reduce((n,x)=>n+Number((x-arr[i])*(x-arr[j])<0),0)

function examine(group,orders,repeat,anchor){
  const n=orders[0].length
  const {first,exception}=sharedContrast(orders,anchor)
  const choices=[]
  for(const i of anchor===null?indices(n):[anchor]){
    for(const j of indices(n))if(anchor===null?j>i:i!==j){
      choices.push({pair:noticePair(orders,i,j),gaps:orders.map(x=>singleGap(x,i,j))})
    }
  }
  const maximum=k=>choices.reduce((best,next)=>next.gaps[k]>best.gaps[k]?next:best).pair
  const outcome=p=>{
    if(!p)return 'noPair'
    const {i,j}=p
    const newVotes=repeat.map(r=>r[i]===r[j]?null:r[i]>r[j]?i:j)
    const result=noticeAgain(p,newVotes)
    if(result==='again')return result
    return newVotes.some((v,k)=>v!==null&&v!==p.choices[k])?'changed':'tie'
  }
  const average=(k,items)=>{
    if(!items.length){group[k].noPair++;return}
    for(const q of items)group[k][outcome(q.pair)]+=1/items.length
  }
  average('uniform',choices)
  average('clear',choices.filter(q=>q.pair))
  group.maker[outcome(maximum(0))]++
  group.observer[outcome(maximum(1))]++
  const grade=outcome(first)
  group.shared[grade]++
  const span=first?Math.min(...first.gaps):0
  group.gapTwo[span>=2?grade:'noPair']++
  group.half[span>=Math.ceil(n/2)?grade:'noPair']++
  const both=[grade,outcome(exception)]
  group.withException[['noPair','changed','tie','again'].find(k=>both.includes(k))]++
}

function score(rows,one,two,changed=false){
  const result={one,two,each:sheet(),free:sheet(),high:sheet()}
  const read=(x,k)=>k===null?x:x.slice(4*k,4*k+4)
  for(const a of rows)for(const b of rows)if(a!==b){
    for(const [before,after] of changed?screens:[[null,null]]){
      const train=[read(a[0][one],before),read(b[0][two],before)]
      const repeat=[read(a[1][one],after),read(b[1][two],after)]
      for(const i of indices(train[0].length))examine(result.each,train,repeat,i)
      examine(result.free,train,repeat,null)
      examine(result.high,train,repeat,train[0].indexOf(Math.max(...train[0])))
    }
  }
  for(const group of [result.each,result.free,result.high]){
    const n=Object.values(group.shared).reduce((a,b)=>a+b)
    for(const m of methods){
      const x=group[m]
      assert.ok(Math.abs(Object.values(x).reduce((a,b)=>a+b)-n)<1e-5)
      for(const k of Object.keys(x))x[k]=Math.round(x[k]*1e6)/1e6
    }
    group.cases=n
  }
  return result
}
const cues=['Crunchy','Melting','Sticky','Granular']
const all=cues.flatMap(x=>cues.map(y=>score(tables.chocolate,x,y)))
const main=all.find(x=>x.one==='Melting'&&x.two==='Crunchy')
const files=['app/notice.mjs','research/notice-score.mjs','research/repeat-inputs.py','research/NOTICE-PLAN.md','research/chocolates.py','research/cream.py']
const out={
  scope:'Overlapping comparisons of two real assessments. No teaching, enrollment, live prompts or learner outcomes.',
  hashes:Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync(f)).digest('hex')])),
  chocolate:main,bottles:score(tables.bottles,'Bitterness','Bitterness'),
  pictures:score(tables.pictures,'Sharpness','Contrast'),changed:score(tables.pictures,'Sharpness','Contrast',true),
  texture:all.filter(x=>x!==main).map(({one,two,each})=>({one,two,each}))
}
if(process.argv.includes('--check'))assert.deepEqual(out,JSON.parse(readFileSync('reports/notice.json')))
else writeFileSync('work/cues/notice.json',JSON.stringify(out,null,2)+'\n')
for(const name of ['chocolate','bottles','pictures','changed']){
  const group=out[name].each
  console.log(name,group.cases)
  for(const k of methods)console.log(k,...Object.values(group[k]))
}
