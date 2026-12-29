import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {windowNext,windowFits,windowCheck,windowStatus,challengeWindow} from '../app/window.mjs'
import {openingGap,nextInside,insideTime,closeEvidence} from '../app/closer.mjs'
import {callFrames,checkCalls} from '../app/calls.mjs'
import {lessonFromFile} from '../app/pass.mjs'
import {transfer,openTransfer,frame} from '../app/book.mjs'
import {windowRecord} from '../app/window-view.mjs'
import {kitchenCard} from '../app/card.mjs'
const base=lessonFromFile(readFileSync('dist/Just right.html','utf8'))
const r=base.moments[0].replay
const originals=JSON.parse(readFileSync('examples/mix.byfeelclip','utf8')).images.filter(s=>!r.images.includes(s))
const seq=n=>Array.from({length:n},(_,i)=>i)
const trace=(n,reply)=>{
  const a=[]
  for(let i=windowNext(n,a);i!==null;i=windowNext(n,a)){
    assert.ok(Number.isInteger(i)&&i>=0&&i<n&&a.every(([j])=>j!==i)&&a.length<5)
    a.push([i,reply(i)])
  }
  return a
}
const data=(answers,fields={})=>({v:2,move:'Lift the spoon.',sets:[{sign:'One glint.',shape:'once',answers,...fields}]})
test('the exported Blood policy finds every nonempty interval and brackets both endpoints on every strip size',()=>{
  for(let n=4;n<=12;n++){
    let hits=0,resolved=0
    for(let a=0;a<=n;a++)for(let b=a;b<=n;b++){
      const reply=j=>j<a?-1:j>=b?1:0
      const answers=trace(n,reply)
      assert.deepEqual(windowCheck(n,data(answers)),data(answers))
      const {exact}=windowFits(n,answers)
      assert.ok(exact.some(([x,y])=>x===a&&y===b))
      for(const k of [0,1]){
        const options=exact.map(w=>w[k])
        assert.ok(Math.max(...options)-Math.min(...options)<=1)
      }
      assert.equal(answers.some(([,v])=>v===0),b>a)
      assert.deepEqual(openingGap(n,answers),a===b&&a>0&&a<n?{low:a-1,high:a}:null)
      hits+=Number(b>a)
      resolved+=Number(exact.length===1)
      const probe=challengeWindow(n,answers)
      if(probe!==null){
        const checked=[...answers,[probe,reply(probe)]]
        windowCheck(n,data(checked))
        assert.throws(()=>windowCheck(n,data([...checked,[probe,reply(probe)]])))
      }
    }
    assert.equal(hits,n*(n+1)/2)
    if(n===12)assert.equal(resolved,49)
  }
})
test('a refusal, a reversal or a repeating sign never becomes a positive classification',()=>{
  const a=trace(12,()=>null)
  assert.equal(a.length,1)
  assert.equal(windowStatus(12,data(a).sets[0]),'unknown')
  assert.equal(nextInside(12,a),null)
  assert.equal(challengeWindow(12,a),null)
  const b=r.calls.sets[0].answers
  assert.equal(windowStatus(12,{shape:'again',answers:b}),'repeats')
  assert.equal(windowStatus(12,{shape:'unsure',answers:b}),'unknown')
  const c=[...b,[challengeWindow(12,b),1]]
  assert.equal(windowStatus(12,windowCheck(12,data(c)).sets[0]),'conflict')
  assert.equal(nextInside(12,c),null)
  assert.throws(()=>windowCheck(12,data(b.slice(1))))
  assert.throws(()=>windowCheck(12,data(b.slice(0,2))))
  assert.throws(()=>windowCheck(12,data(b,{guess:0})))
  assert.throws(()=>windowCheck(12,data(b,{shape:'ready'})))
})
const missed=trace(12,j=>j<6?-1:1)
const closer=[{reply:-1,quarter:2,photo:originals[0]},{reply:0,quarter:3,photo:originals[1]}]
test('closer pictures use their original time span even after collapsing slow video',()=>{
  const map=callFrames(['a','a','b','c','c','d','e'])
  const times=[0,.5,1,1.5,2,2.5,3]
  const answers=trace(map.length,j=>j<3?-1:1)
  assert.equal(insideTime(times,map,nextInside(map.length,answers)),2.25)
  assert.equal(insideTime(times,map,nextInside(map.length,answers,[{reply:-1}])),2.375)
  assert.equal(insideTime(times,map,nextInside(map.length,answers,[{reply:1}])),2.125)
  assert.equal(nextInside(map.length,answers,[{reply:0}]),null)
  assert.equal(nextInside(map.length,answers,closer),null)
  assert.throws(()=>insideTime([],map,nextInside(map.length,answers)))
  for(let x=0;x<100;x++)for(let y=x+26;y<=100;y++){
    const extra=[]
    for(let b=0;b<2;b++){
      const q=nextInside(12,missed,extra)
      if(!q)break
      const at=q.quarter*25
      extra.push({reply:at<x?-1:at>y?1:0})
    }
    assert.ok(extra.some(z=>z.reply===0))
  }
})
test('added views must be new pictures and must agree with the actual sequence of requests',()=>{
  const good=data(missed,{closer})
  assert.deepEqual(checkCalls(r.images,good,frame),good)
  assert.throws(()=>checkCalls(r.images,good))
  const cases=[
    a=>a.pop()&&a.pop(),a=>a.push(closer[1]),a=>{a[0].reply=0},a=>{a[0].reply=null},
    a=>{a[0].photo=r.images[3]},a=>{a[0].photo=a[1].photo},a=>{a[0].quarter=1},
    a=>{a[1].quarter=1},a=>{a[0].photo='data:,bad'},a=>{a[0].note='injected'},
    a=>{a[0].photo='x'.repeat(72001)}
  ]
  for(const change of cases){
    const copy=structuredClone(good)
    change(copy.sets[0].closer)
    assert.throws(()=>checkCalls(r.images,copy,frame))
  }
  assert.throws(()=>checkCalls(r.images,data(r.calls.sets[0].answers,{closer}),frame))
  assert.throws(()=>checkCalls(r.images,data(trace(12,()=>1),{closer}),frame))
})
test('new pictures need permission for both the replay and answers, including on the printed card',()=>{
  const sample=structuredClone(base)
  const replay=sample.moments[0].replay
  replay.calls=data(missed,{closer})
  for(const [replays,calls]of [[false,false],[true,false],[false,true]]){
    const message=transfer(sample,{replays,calls})
    assert.ok(!message.includes('One glint.')&&!message.includes(closer[0].photo))
    assert.ok(!kitchenCard(message).includes(closer[1].photo))
  }
  const yes=transfer(sample,{replays:true,calls:true})
  const read=openTransfer(yes).moments[0].replay
  assert.deepEqual(read.calls,replay.calls)
  const {status,rows,examples}=closeEvidence(read,seq(12))
  assert.equal(status,'observed')
  assert.deepEqual(rows.map(x=>x.at),[5,5.5,5.75,6,8])
  assert.deepEqual(examples.map(x=>x.reply),[-1,0,1])
  assert.deepEqual(examples.map(x=>x.image),[closer[0].photo,closer[1].photo,r.images[6]])
  const record=windowRecord(read,examples.map(x=>[x.at,x.reply]).reverse())
  assert.match(record,/You chose the same moments/)
  assert.match(record,/Unasked/)
  const printed=kitchenCard(yes)
  assert.doesNotMatch(printed,/<script\b/i)
  assert.ok(printed.includes('Closer view 2')&&printed.includes(closer[0].photo)&&printed.includes(closer[1].photo))
})
