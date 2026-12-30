import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {passesExample} from '../app/example.mjs'
import {byColor} from '../app/spot-color.mjs'
import {priorPass,returnSearch,earlierQuestion} from '../app/pass-search.mjs'
import {focusMarks} from '../app/pass-focus.mjs'
import {predictPair,pauseDirection} from '../app/pair-check.mjs'
import {recallFirst,recallTrack,recallReturns} from '../app/reacquire.mjs'
import {matchApproach,canCoachPass} from '../app/approach.mjs'
import {openTransfer,transfer} from '../app/book.mjs'
const lesson=passesExample(JSON.parse(readFileSync('examples/passes.json')))
const a=lesson.moments[0].approach
const finish=g=>{for(;;){const t=g.next();if(t.done)return t.value}}
const mark=(x,y=100,base=[48,100])=>({tip:[x,y],base})
const crossing=(x,y)=>({before:mark(x),now:mark(y)})
test('the prediction follows the evidence under a change of order, and disagreement can retire the shortcut',()=>{
  const pair=[crossing(158,106),crossing(77,109)]
  assert.equal(predictPair(a,pair,240,200),0)
  assert.equal(predictPair(a,pair.reverse(),240,200),1)
  assert.equal(predictPair(a,[pair[0],pair[0]],240,200),null)
  assert.equal(predictPair({...a,rule:'either'},pair,240,200),null)
  assert.equal(predictPair(a,[crossing(111,107),pair[1]],240,200),null)
  const original={id:'aaaaaaaaaaaaaaaa',...lesson}
  const revised=pauseDirection(original,0,'Feel the weight of the spoon.')
  assert.equal(revised.id,undefined)
  assert.equal(revised.moments[0].approach.rule,'paused')
  assert.equal(canCoachPass(revised.moments[0].approach),false)
  assert.equal(matchApproach(revised.moments[0].approach,pair[0],240,200),'open')
  assert.deepEqual(revised.moments[0].approach.passes,a.passes)
  assert.equal(a.rule,'direction')
  assert.throws(()=>pauseDirection(revised,0,''))
  const without=transfer(revised)
  assert.match(without,/A later example changed/)
  assert.match(without,/Feel the weight/)
  assert.doesNotMatch(without,/jpeg|paused|approach|"id":/)
  assert.deepEqual(openTransfer(transfer(revised,{passes:true})),revised)
})
test('a closer read is offered only when source detail and field of view allow the question',()=>{
  const settings={w:288,h:216,width:1920,height:1440,zoom:1,x:.5,y:.5}
  const p=crossing(113,106)
  const plan=focusMarks(p,settings)
  assert.ok(plan&&plan.zoom>1.6)
  for(const t of [p.before,p.now])for(const point of [t.tip,t.base]){
    for(const [i,s] of [settings.w,settings.h].entries()){
      const pos=((point[i]+.5)/s-(1-1/plan.zoom)*(i?plan.y:plan.x))*plan.zoom
      assert.ok(pos>.07&&pos<.93)
    }
  }
  assert.equal(focusMarks(crossing(151,102),settings),null)
  assert.equal(focusMarks(crossing(108,108),settings),null)
  assert.equal(focusMarks(p,{...settings,width:288,height:216}),null)
  assert.equal(focusMarks({before:mark(144,42),now:mark(90,200)},settings),null)
})
function sequence(color,duplicate=false){
  const w=176,h=126,times=Array.from({length:35},(_,i)=>i/12)
  const x=i=>34+Math.min(i,34-i)*6
  const photos=times.map((_,i)=>{
    const data=new Uint8ClampedArray(w*h*4)
    data.fill(149)
    const center=x(i)
    for(let y=-5;y<=5;y++)for(let j=-5;j<=5;j++){
      if(y*y+j*j>25)continue
      const draw=(cx,cy)=>data.set([...color,255],4*((cy+y)*w+cx+j))
      draw(center,72)
      if(duplicate)draw(35,20)
    }
    return {data}
  })
  const batch={w,h,times,frames:times.map(()=>new Uint8Array(w*h).fill(149))}
  return {photos,batch,x}
}
test('a compact color can carry a rotation or an absence with no grayscale texture',()=>{
  for(const hue of [[212,40,14],[20,157,93],[47,89,243]]){
    const {photos,batch,x}=sequence(hue)
    photos[17].data.fill(140)
    const point=mark(x(8),72,[18,70])
    const trace=byColor(batch,photos,8,point)
    assert.ok(trace)
    assert.equal(trace[17],null)
    assert.equal(trace[26].tip[0],x(26))
    const p=priorPass(batch,photos,8,point)
    assert.equal(p.via,'color')
    const [b]=finish(returnSearch(batch,photos,p))
    assert.equal(b.via,'color')
    assert.equal(b.index,26)
    assert.equal(b.before.tip[0],x(b.start))
    assert.equal(earlierQuestion(batch,23),11)
  }
})
test('ambiguous colors, textureless scenes and identical views elicit a mark instead of an invented track',()=>{
  const {photos,batch,x}=sequence([215,44,5],true)
  const origin=mark(x(7),72,[18,70])
  assert.equal(byColor(batch,photos,7,origin),null)
  assert.equal(priorPass(batch,photos,7,origin),null)
  assert.equal(recallFirst(batch,7,origin),null)
  const trace=finish(recallTrack(batch,7,origin))
  assert.deepEqual(recallReturns(batch,trace,{now:origin,before:mark(32,72,[18,70]),index:7}),[])
})
