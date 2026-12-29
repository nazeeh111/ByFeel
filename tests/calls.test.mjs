import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {callFrames,callBounds,checkCalls,nextCall,compareCalls,callAnchor} from '../app/calls.mjs'
import {callRecord} from '../app/decision.mjs'
import {lessonFromFile} from '../app/pass.mjs'
import {transfer,openTransfer} from '../app/book.mjs'
import {kitchenCard} from '../app/card.mjs'
import {replayWindow} from '../app/replay.mjs'
const source=lessonFromFile(readFileSync('dist/One spoon.html','utf8'))
const r=source.moments[0].replay
const seq=n=>Array.from({length:n},(_,i)=>i)

test('picture sets use actual, non-duplicated marks on the same pictures',()=>{
  assert.deepEqual(callFrames(r.images),seq(12))
  assert.deepEqual(callFrames(['x','x','y','a','b','b']),[0,2,3,4])
  assert.deepEqual(callFrames(['x','y','a','b','x']),[])
  assert.deepEqual(callFrames(['x','y','y','z']),[])
  assert.equal(callAnchor([[3,false],[1,false]]),3)
  assert.equal(callAnchor([[3,null]]),null)
  const [a,b]=r.calls.sets.map(s=>s.answers)
  const finding=compareCalls(12,a,b)
  assert.equal(finding.earlier,1)
  assert.equal(finding.focus.i,8)
  assert.ok(finding.atPicture)
  const flipped=compareCalls(12,b,a)
  assert.equal(flipped.earlier,2)
  assert.equal(flipped.focus.i,8)
  assert.equal(compareCalls(12,b,b).earlier,0)
})
test('three answer paths on every supported size are bounded and never reuse a picture',()=>{
  for(let n=4;n<=12;n++){
    function walk(answers){
      assert.equal(new Set(answers.map(([p])=>p)).size,answers.length)
      assert.ok(answers.length<=5)
      const p=nextCall(n,answers)
      if(p!==null){
        assert.ok(Number.isInteger(p)&&p>=0&&p<n)
        for(const y of [false,true,null])walk([...answers,[p,y]])
      }else{
        // Independent brute force over thresholds and possible single mistakes.
        const {possible,exact}=callBounds(n,answers)
        const ok=(t,ignore)=>answers.every(([j,v],k)=>k===ignore||v===null||v===(t<=j))
        const all=seq(n+1)
        assert.deepEqual(exact,all.filter(t=>ok(t,-1)))
        assert.deepEqual(possible,all.filter(t=>answers.some((_,j)=>ok(t,j))))
      }
    }
    walk([])
  }
})
test('skips and reversals cannot authorize an ordering',()=>{
  const a=[[0,true],[1,false],[2,true],[3,true],[4,true]]
  const b=[[5,false],[6,false],[7,false],[8,false],[9,false]]
  const outcome=compareCalls(12,a,b)
  assert.equal(outcome.earlier,0)
  assert.ok(outcome.reversal)
  const skipped=compareCalls(12,[[0,true],[1,true],[2,null]],[[1,false],[8,false],[9,false]])
  assert.equal(skipped.earlier,0)
  assert.equal(skipped.focus.i,1)
  const sample=structuredClone(r)
  sample.calls.sets[1].shape='again'
  assert.doesNotMatch(callRecord(sample),/would act earlier/)
})
test('all twelve-picture first actions are distinguishable even with endpoints',()=>{
  const trace=(t,slip=-1)=>{
    const out=[]
    for(let k=0;k<5;k++){
      const i=nextCall(12,out)
      if(i===null)break
      out.push([i,(t<=i)!==(k===slip)])
    }
    return out
  }
  let direct=0,strong=0,exactPicture=0
  for(let i=0;i<13;i++)for(let j=0;j<i;j++){
    const c=compareCalls(12,trace(i),trace(j))
    if(c.focus)direct++
    if(c.earlier===2)strong++
    if(c.atPicture)exactPicture++
  }
  assert.deepEqual([direct,strong,exactPicture],[78,55,52])
  for(let t=0;t<=12;t++)for(let k=-1;k<5;k++)assert.ok(callBounds(12,trace(t,k)).possible.includes(t))
})
test('the maker can omit marks independently of replay permission and imported claims are recomputed',()=>{
  const defaultFile=transfer(source,{calls:true})
  assert.equal(openTransfer(defaultFile).moments[0].replay,undefined)
  const plain=transfer(source,{replays:true})
  assert.equal(openTransfer(plain).moments[0].replay.calls,undefined)
  assert.doesNotMatch(plain,/I like small folds/)
  const accepted=transfer(source,{replays:true,calls:true})
  assert.deepEqual(openTransfer(accepted).moments[0].replay.calls,r.calls)
  const sheet=kitchenCard(accepted)
  assert.match(sheet,/Picture 9 of 12/)
  assert.match(sheet,/one full fold/)
  assert.doesNotMatch(sheet,/<script\b/i)
  for(const alter of [
    d=>d.sets[0].answers[0][0]=3, d=>d.v=4, d=>d.sets[0].spot[0]=-2, d=>d.sets[0].spot[1]=1001,
    d=>d.sets[1].answers.length=3, d=>d.sets[0].sign='invalid\ntext', d=>d.correct='first',
    d=>d.sets[0].answers[0][1]='yes',d=>d.sets[0].answers[0][1]=true,d=>d.sets[0].shape='certain'
  ]){
    const c=structuredClone(r.calls)
    alter(c)
    assert.throws(()=>checkCalls(r.images,c))
  }
  const typed=structuredClone(source)
  typed.moments[0].replay.calls.sets[0].sign='<script>sticky()</script>'
  assert.match(kitchenCard(transfer(typed,{replays:true,calls:true})),/&lt;script&gt;sticky/)
})
test('the same 12 pictures can cover one quick movement or a gradual change',()=>{
  for(const duration of [.5,5,110,1500])for(const time of [0,duration/2,duration])for(const span of [.66,2.2,55,660]){
    const v=replayWindow(duration,time,span)
    assert.ok(v.times[0]>=0&&v.times.at(-1)<duration)
    assert.ok(v.interval>=40&&v.interval<=60000)
    assert.ok(Math.abs(v.times[v.mark]-time)<=v.interval/2000+.041)
    const copy=structuredClone(source)
    copy.moments[0].replay.interval=v.interval
    assert.equal(openTransfer(transfer(copy,{replays:true})).moments[0].replay.interval,v.interval)
  }
  assert.throws(()=>replayWindow(10,1,NaN))
})
