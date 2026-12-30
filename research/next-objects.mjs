// Independent scoring of the original, new and interactive alternatives.
// Reads only the known time range, crop and final mark into the matcher.
// The other marks and reference distances live only in the evaluator.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {markedObjects} from './object-labels.mjs'
import {nextObjects} from './new-objects.mjs'
import {priorPass} from '../app/pass-search.mjs'
import {passTimeline} from '../app/other-pass.mjs'
import {suggestLead,suggestReturn,questionTimes} from '../app/assist-pass.mjs'
const sha=data=>createHash('sha256').update(data).digest('hex')
const w=288,h=216,pixels=w*h
const evidence=JSON.parse(readFileSync('reports/objects.json','utf8'))
const row=()=>({offered:0,unmarked:0,sign:0,joint6:0,joint9:0,joint12:0})
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const sign=(x,y)=>Math.abs(x-y)>11.52?Math.sign(x-y):0
const run=g=>{for(;;){const result=g.next();if(result.done)return result.value}}
function readTask(task){
  const file=readFileSync('work/twins/'+task+'-object.rgb')
  assert.equal(sha(file),evidence.tasks[task].cropSHA256)
  const n=file.length/pixels/3
  const photos=[],frames=[]
  for(let j=0;j<n;j++){
    const data=new Uint8ClampedArray(pixels*4),gray=new Uint8Array(pixels)
    for(let i=0;i<pixels;i++){
      const k=(j*pixels+i)*3
      const r=file[k],g=file[k+1],b=file[k+2]
      data[4*i]=r;data[4*i+1]=g;data[4*i+2]=b;data[4*i+3]=255
      gray[i]=(77*r+150*g+29*b)>>8
    }
    photos.push({data});frames.push(gray)
  }
  return {photos,frames,n}
}
function score(set,source,fresh){
  const {task,base,marks,start}=set,{photos,frames,n}=source
  const u=p=>dist(p,base)
  const result={marked:marks.filter(Boolean).length,eligible:0,first:row(),expanded:row(),
    correction:{earliest:0,oneOfThree:0,afterNoOffer:0,afterMiss:0},queries:[]}
  function test(pass,j,offset){
    if(!pass)return null
    const a=marks[pass.start+offset],b=marks[j]
    if(!a||!b)return {unmarked:true}
    const trueSign=sign(u(a),u(b))
    const predicted=sign(dist(pass.before.tip,pass.before.base),dist(pass.now.tip,pass.now.base))
    const correct=trueSign!==0&&trueSign===predicted
    const d=dist(a,pass.before.tip)
    return {via:pass.via||'texture',frame:pass.start+offset+start,
      correct,d,hit:correct&&d<=9}
  }
  function add(m,t){
    if(!t)return
    m.offered++
    if(t.unmarked)return m.unmarked++
    if(t.correct)m.sign++
    for(const k of [6,9,12])if(t.correct&&t.d<=k)m['joint'+k]++
  }
  if(!fresh&&task==='cabinet')result.shortClip={offered:0,complete:0}
  for(let i=1;i<marks.length;i++){
    if(!marks[i])continue
    const separated=k=>!!marks[k]&&Math.abs(u(marks[k])-u(marks[i]))>=20
    if(!marks.slice(0,i).some((p,k)=>i-k<=6&&separated(k)))continue
    result.eligible++
    const t=(start+i)/6,{times,index}=passTimeline(n/6,t,0,true)
    const offset=i-index,lo=start+offset,end=lo+times.length
    assert.ok(lo>=0&&end<=n)
    const pics=photos.slice(lo,end)
    const batch={w,h,times,frames:frames.slice(lo,end)}
    const now={tip:marks[i],base}
    const old=test(priorPass(batch,pics,index,now),i,offset)
    const recent=test(suggestLead(batch,pics,index,now),i,offset)
    if(old)assert.deepEqual(old,recent)
    add(result.first,old);add(result.expanded,recent)
    const offered=questionTimes(batch,index).map(j=>j+offset)
    const available=offered.some(separated)
    if(separated(offered[0]))result.correction.earliest++
    if(available)result.correction.oneOfThree++
    if(available&&!recent)result.correction.afterNoOffer++
    if(available&&recent&&!recent.hit)result.correction.afterMiss++
    result.queries.push({frame:start+i,earlier:old?.hit||false,updated:recent?.hit||false,
      source:recent?.via||(recent?'unmarked':'ask'),options:available})
    if(result.shortClip){
      const photos16=photos.slice(start,start+16)
      const batch16={frames:frames.slice(start,start+16),times:marks.map((_,j)=>j/6),w,h}
      const first=suggestLead(batch16,photos16,i,now)
      if(!first)continue
      const other=run(suggestReturn(batch16,photos16,first))[0]
      if(!other)continue
      result.shortClip.offered++
      const b=marks[other.index]
      if(b&&dist(b,other.now.tip)<=9&&test(first,i,0)?.hit&&test(other,other.index,0)?.hit&&
        dist(marks[i],b)<=.095*w&&sign(u(marks[other.start]),u(b))===-sign(u(marks[first.start]),u(marks[i])))
        result.shortClip.complete++
    }
  }
  return result
}
const report={scope:'First set revisited after observing errors. Second set has later-selected, disjoint intervals from the same four human–human CoMaD movies. Visual references marked by the project assistant. No learning result.',
  original:{},additional:{}}
for(const original of markedObjects){
  const task=original.task
  const next=nextObjects.find(q=>q.task===task)
  assert.equal(next.marks.length,16)
  assert.ok(Math.abs(original.start-next.start)>=16)
  assert.deepEqual(original.base,next.base)
  const source=readTask(task)
  report.original[task]=score(original,source,false)
  const a=report.original[task],base=evidence.tasks[task]
  assert.equal(a.eligible,base.eligible)
  for(const key of ['joint6','joint9','joint12','sign','unmarked'])assert.equal(a.first[key],base.rows.earlier[key])
  assert.equal(a.first.offered,base.rows.earlier.suggested)
  report.additional[task]=score(next,source,true)
  for(const group of ['original','additional']){
    const {eligible,first,expanded,correction,shortClip}=report[group][task]
    console.log(group,task,eligible,first.joint9,expanded.joint9,expanded.offered,expanded.sign,JSON.stringify(correction),shortClip||'')
  }
}
const src=['research/NEXT-OBJECTS.md','research/next-objects.mjs','research/new-objects.mjs','app/assist-pass.mjs','app/local-color.mjs','reports/objects.json']
report.sha256=Object.fromEntries(src.map(file=>[file,sha(readFileSync(file))]))
const body=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync('reports/next-objects.json','utf8'),body)
else if(process.argv.includes('--write'))writeFileSync('reports/next-objects.json',body)
else writeFileSync('work/twins/second.json',body)
