// This is a mechanism test on complete synthetic windows followed by two
// secondary replays on known public data. All scores are for a blind policy.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {windowNext,windowFits,windowReply,challengeWindow,windowCheck} from '../app/window.mjs'

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const seq=n=>Array.from({length:n},(_,i)=>i)
function interview(labels,slip=-1,wander=0) {
  const n=labels.length,answers=[]
  for(let step=0;step<=5;step++){
    const j=windowNext(n,answers)
    if(j===null)break
    assert.ok(!answers.some(([i])=>i===j)&&j<n&&step<5)
    let answer=labels[j]
    if(step===slip)answer=[-1,0,1].filter(v=>v!==answer)[wander]
    answers.push([j,answer])
  }
  const {exact,one}=windowFits(n,answers)
  const priorConflict=exact.length===0
  const probe=challengeWindow(n,answers)
  const fresh=seq(n).filter(i=>!answers.some(([j])=>j===i))
  assert.equal(probe!==null,!priorConflict&&!!fresh.length)
  const contradiction=i=>!exact.some(w=>windowReply(i,w)===labels[i])
  const challenge=probe===null?[]:[[probe,labels[probe]]]
  const all=[...answers,...challenge]
  const model=windowFits(n,all)
  assert.equal(model.exact.length===0,priorConflict||(probe!==null&&contradiction(probe)))
  windowCheck(n,{v:2,move:'Act',sets:[{answers:all,sign:'',shape:'once'}]})
  const ordering=labels.every((v,i)=>i===0||v>=labels[i-1])
  const maxDiff=axis=>Math.max(...exact.map(w=>w[axis]))-Math.min(...exact.map(w=>w[axis]))
  const result={
    runs:1,asked:answers.length,nonempty:Number(labels.includes(0)),hit:Number(answers.some(([,y])=>y===0)),
    fixedHit:Number((n===12?[1,3,5,7,9]:[0,2,4,6,8]).some(i=>labels[i]===0)),
    unordered:Number(!ordering),exactlyOne:Number(exact.length===1),
    priorConflict:Number(priorConflict),singleProbePossible:Number(!priorConflict&&fresh.some(contradiction)),checks:Number(probe!==null),
    caughtByCheck:Number(!priorConflict&&!model.exact.length),expectedRandom:probe!==null?fresh.filter(contradiction).length/fresh.length:0,
    afterCheckHit:Number(all.some(([,y])=>y===0))
  }
  if(slip!==-1) {
    assert.ok(one.some(w=>labels.every((y,i)=>y===windowReply(i,w))))
    result.misleadingAgreement=Number(!!model.exact.length)
  }else if(ordering){
    assert.ok(result.hit===result.nonempty)
    assert.ok(maxDiff(0)<=1&&maxDiff(1)<=1)
    assert.ok(exact.some(w=>labels.every((y,i)=>y===windowReply(i,w))))
  }
  return result
}
function summary(records){
  const out={}
  for(const r of records)for(const [k,v]of Object.entries(r))out[k]=(out[k]||0)+v
  return out
}
const clean=[],slips=[]
for(let a=0;a<=12;a++)for(let b=a;b<=12;b++){
  const labels=seq(12).map(i=>windowReply(i,[a,b]))
  const r=interview(labels)
  clean.push(r)
  for(let k=0;k<r.asked;k++)for(const alternative of [0,1])slips.push(interview(labels,k,alternative))
}
const ordered=summary(clean),mistakes=summary(slips)
const planned=JSON.parse(readFileSync('reports/windows.json','utf8')).summaries[1][5][12]
assert.deepEqual([ordered.hit,ordered.exactlyOne,ordered.asked,mistakes.runs],[78,planned.h,planned.t,planned.t*2])
const rows=JSON.parse(readFileSync('work/cream.json','utf8'))
const people=[...new Set(rows.map(x=>x.juge))]
const foods=[...new Set(rows.map(x=>x.produit))].sort()
const panel=people.map(p=>foods.map(f=>rows.find(x=>x.juge===p&&x.produit===f)))
const attrs=Object.keys(rows[0]).filter(k=>k.startsWith('id_')).map(s=>s.slice(3))
assert.deepEqual([people.length,foods.length,attrs.length],[86,9,13])
const ratings={}
for(const attr of attrs){
  const individuals=panel.map((self,u)=>{
    const rest=panel.filter((v,i)=>i!==u)
    const avg=foods.map((_,i)=>rest.reduce((s,v)=>s+v[i][attr],0)/rest.length)
    const rank=seq(9).sort((i,j)=>avg[i]-avg[j]||i-j)
    const labels=rank.map(i=>{
      const change=self[i][attr]-self[i]['id_'+attr]
      return Math.abs(change)<=1?0:Math.sign(change)
    })
    return interview(labels)
  })
  ratings[attr]=summary(individuals)
}
const levelRows=[],hashes=[]
for(let j=1;j<=30;j++){
  const p='work/level/Test_Annotations/'+String(j).padStart(3,'0')+'.csv'
  hashes.push(sha(p))
  const data=readFileSync(p,'utf8').trim().split(/\r?\n/)
  assert.equal(data.shift(),'time,square,percentage')
  const marks=data.map(s=>s.split(',').map(Number))
  assert.ok(marks.every(m=>Number.isFinite(m[0])&&Number.isFinite(m[2])))
  const levels=seq(12).map(i=>{
    const t=marks[0][0]+(marks.at(-1)[0]-marks[0][0])*i/11
    return marks.reduce((prev,r)=>Math.abs(r[0]-t)<Math.abs(prev[0]-t)?r:prev)[2]
  })
  for(const target of [25,50,75])levelRows.push(interview(levels.map(x=>Math.abs(x-target)<=5?0:Math.sign(x-target))))
}
const pressure={scope:'Intervals, synthetic mistakes, reuse of a human sensory panel and of annotated liquid levels. No BY FEEL users.',
  digests:Object.fromEntries(['policy/window.blood','app/window-table.mjs','app/window.mjs','research/window-check.mjs','research/WINDOWS.md'].map(p=>[p,sha(p)])),
  input:{panel:sha('work/cream_id.rda'),annotationSHA256List:createHash('sha256').update(hashes.join('')).digest('hex')},
  ordered,mistakes,ratings,allAttributes:summary(Object.values(ratings)),water:summary(levelRows)}
writeFileSync('reports/window-test.json',JSON.stringify(pressure,null,2)+'\n')
console.log(JSON.stringify({ordered,mistakes,firmness:ratings.fermete,all:pressure.allAttributes,water:pressure.water},null,2))
