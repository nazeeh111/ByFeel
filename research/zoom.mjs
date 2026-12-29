// See BETWEEN.md. Only the oracle in question() can look at a hidden mark.
// No camera images, times of other answers or numeric labels reach the policy.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {windowNext} from '../app/window.mjs'
import {nextInside,insideTime} from '../app/closer.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const files=(split,n)=>arr(n,i=>'work/level/'+split+'_Annotations/'+String(i+1).padStart(3,'0')+'.csv')
const known=[...files('Test',30),...files('Train',24)],fresh=files('Train',120).slice(24)
const all=[...known,...fresh],hashes=all.map(p=>sha(readFileSync(p)))
const kept=fresh.filter((p,i)=>hashes.indexOf(hashes[known.length+i])===known.length+i)
const source=['research/BETWEEN.md','research/zoom.mjs','research/zoom-inputs.py','research/water-inputs.py',
  'app/closer.mjs','app/window.mjs','app/window-table.mjs']
const report={scope:'A replay of visual level annotations. No new participants, no tests of a person or of video decoding.',
  source:Object.fromEntries(source.map(p=>[p,sha(readFileSync(p))])),
  files:{usedBefore:known.length,reserved:fresh.length,duplicate:fresh.length-kept.length,kept:kept.length,sha:sha(hashes.join(''))},
  targets:[25,50,75],primary:2,results:{}}
function read(p){
  const data=readFileSync(p,'utf8').trim().split(/\r?\n/)
  assert.equal(data.shift(),'time,square,percentage')
  const rows=data.map(line=>line.split(',').map(Number))
  assert.ok(rows.length>11&&rows.every(([t,,v],i)=>Number.isFinite(t)&&Number.isFinite(v)&&(!i||t>rows[i-1][0])))
  // All requested times are in [0,1] relative to recording endpoints.
  const times=rows.map(([t])=>(t-rows[0][0])/(rows.at(-1)[0]-rows[0][0]))
  const nearest=t=>times.reduce((best,x,j)=>Math.abs(t-x)<Math.abs(t-times[best])-1e-12?j:best,0)
  return {nearest,values:rows.map(r=>r[2])}
}
const recordings=kept.map(read)
function question(record,target,tolerance){
  const labels=record.values.map(v=>Math.abs(v-target)<=tolerance?0:Math.sign(v-target))
  const ask=j=>labels[j]
  const full=labels.includes(0),unordered=labels.some((x,i)=>i>0&&x<labels[i-1])
  return {ask,full,unordered}
}
function bisect(nearest,ask,budget){
  const seen=new Set()
  let lo=0,hi=1
  while(seen.size<budget){
    const t=(lo+hi)/2,j=nearest(t)
    if(seen.has(j))break
    seen.add(j)
    const r=ask(j)
    if(r===0)return {hit:true,cost:seen.size}
    if(r===-1)lo=t
    else hi=t
  }
  return {hit:false,cost:seen.size}
}
function zoom(nearest,ask){
  const times=arr(12,i=>i/11),strip=times.map(nearest),positions=arr(12,i=>i).filter(i=>i===0||strip[i]!==strip[i-1])
  const n=positions.length,answers=[],extra=[],shown=new Set(strip)
  assert.ok(n>=4)
  for(let k=0;k<5;k++){
    const i=windowNext(n,answers)
    if(i===null)break
    answers.push([i,ask(strip[positions[i]])])
  }
  const first=answers.some(([,y])=>y===0)
  let duplicate=false,attempted=false
  for(let k=0;k<2;k++){
    const request=nextInside(n,answers,extra)
    if(!request)break
    attempted=true
    const j=nearest(insideTime(times,positions,request))
    if(shown.has(j)){duplicate=true;break}
    shown.add(j)
    extra.push({quarter:request.quarter,reply:ask(j)})
  }
  const inside=extra.findIndex(p=>p.reply===0)
  assert.ok(!first||!extra.length)
  return {first,cost:answers.length,extra:extra.length,duplicate,attempted,half:inside===0,quarter:inside===1,
    hit:first||inside>=0,stripHas:strip.some(j=>ask(j)===0)}
}
for(const tolerance of [2,1,5]){
  const total={}
  for(const r of recordings)for(const target of report.targets){
    const {ask,full,unordered}=question(r,target,tolerance)
    const result=zoom(r.nearest,ask),used=result.cost+result.extra
    const grid=arr(7,i=>ask(r.nearest((i+0.5)/7))).includes(0)
    const binary=bisect(r.nearest,ask,7),matched=bisect(r.nearest,ask,used)
    const row={cases:1,full,unordered,...result,questions:used,grid,gridCost:7,
      binary:binary.hit,binaryCost:binary.cost,matched:matched.hit,matchedCost:matched.cost,
      gainOverBinary:result.hit&&!binary.hit,lossToBinary:binary.hit&&!result.hit,
      gainOverMatched:result.hit&&!matched.hit,lossToMatched:matched.hit&&!result.hit}
    assert.ok(used<=7&&(!result.first||result.stripHas))
    assert.ok(full||!(row.hit||grid||binary.hit||matched.hit))
    for(const [k,v] of Object.entries(row))total[k]=(total[k]||0)+Number(v)
  }
  assert.equal(total.hit,total.first+total.half+total.quarter)
  assert.equal(total.cases,kept.length*3)
  report.results[tolerance]=total
}
writeFileSync('reports/zoom.json',JSON.stringify(report,null,2)+'\n')
console.log(report.files,report.results)
