import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {edgeDirection,edgeVerdict,edgeDistance} from '../app/straight-edge.mjs'
import {parallelVerdict} from '../app/parallel.mjs'
import {canCoachPass,comparePasses,matchApproach,passDirection} from '../app/approach.mjs'
import {passesExample} from '../app/example.mjs'
import {tableRows,tableEvidence} from '../app/board-example.mjs'
import {checkLineInput,linedMark} from '../app/edge-view.mjs'
import {checkedLesson,transfer,openTransfer} from '../app/book.mjs'
import {kitchenCard} from '../app/card.mjs'
import {suggestLead,suggestReturn} from '../app/assist-pass.mjs'
const level=([x,y])=>({tip:[x,y],base:[25,36],end:[228,36]})
const double=p=>({...level(p),far:[[25,198],[228,198]]})
const pass=(f,a,b)=>({before:f(a),now:f(b)})
const flip=p=>({before:p.now,now:p.before})
const close=pass(level,[110,157],[160,90])
const outgoing=pass(level,[62,58],[90,95])
const original=passesExample(JSON.parse(readFileSync('examples/passes.json')))
const lesson=structuredClone(original)
const m=lesson.moments[0]
m.approach.v=2
Object.assign(m.approach.passes[0],close)
Object.assign(m.approach.passes[1],outgoing)
const two=structuredClone(lesson)
const a=two.moments[0].approach
a.v=3
for(const p of a.passes)for(const key of ['before','now'])p[key]=double(p[key].tip)
test('moving along an edge can increase distance from a corner while approaching the edge',()=>{
  const movement=pass(level,[40,112],[203,81])
  const point=v=>({tip:v.tip,base:v.base})
  assert.equal(passDirection({before:point(movement.before),now:point(movement.now)},272,220),-1)
  assert.equal(passDirection(movement,272,220),1)
  assert.equal(comparePasses(close,outgoing,272,220),'opposite')
  assert.equal(matchApproach(m.approach,pass(double,[95,160],[89,87]),272,220),'matches')
  assert.equal(matchApproach(a,outgoing,272,220),'opposite')
  assert.equal(matchApproach(original.moments[0].approach,close,272,220),'open')
  assert.equal(matchApproach(a,{before:point(close.before),now:point(close.now)},272,220),'open')
})
test('touches, crossing, reversed lines, too short a reference and likely sideways changes',()=>{
  const fail=(p,reason)=>assert.equal(edgeVerdict(p,2.72),reason)
  fail(pass(level,[80,60],[80,36]),'touch')
  fail(pass(level,[80,90],[33,21]),'cross')
  fail(pass(level,[50,57],[195,56]),'small')
  fail(pass(double,[50,120],[195,120]),'small')
  fail(pass(double,[50,110],[195,210]),'outside')
  fail(pass(p=>({...double(p),far:[[25,98],[228,16]]}),[95,74],[88,68]),'bounds')
  fail(pass(p=>({...level(p),end:[34,36]}),[80,90],[102,59]),'short')
  fail({before:level([80,90]),now:{...level([101,64]),base:[71,36]}},'moved')
  const reversed=p=>({...double(p),base:[228,36],end:[25,36],far:[[228,198],[25,198]]})
  assert.equal(edgeDirection(pass(reversed,[80,128],[183,77]),2.72),1)
  assert.ok(checkLineInput(linedMark([[58,65],[45,19],[52,16]]),2.72))
  assert.ok(checkLineInput(double([84,210]),2.72))
  assert.equal(checkLineInput(double([144,100]),2.72),'')
})
test('both kinds of edge survive sharing only with permission, and moved references fail closed',()=>{
  for(const v of [lesson,two]){
    assert.equal(canCoachPass(v.moments[0].approach),true)
    const text=transfer(v,{passes:true})
    assert.deepEqual(openTransfer(text),v)
    assert.ok(!transfer(v,{pictures:true,movements:true}).includes('"end"'))
    const card=kitchenCard(text)
    assert.ok(card.includes('Solid line'))
    assert.equal(card.includes('opposite edge'),v===two)
    assert.doesNotMatch(card,/<script/)
    for(const change of [p=>p.before.end.pop(),p=>p.before.base[1]++,p=>delete p.now.end,p=>p.now.end[0]=405,
      p=>p.before.end[0]='1',p=>p.before.end[0]=1.12,p=>p.now.far=[[25,50]],p=>p.before.far='yes']){
      const bad=structuredClone(v)
      change(bad.moments[0].approach.passes[0])
      assert.throws(()=>checkedLesson(bad))
    }
  }
})
test('the tilted board reproduces an actual reversal from the left02 grid and a sideways non-call',()=>{
  const grid=JSON.parse(readFileSync('reports/board-points.json')).left02
  assert.deepEqual(tableRows,Array.from({length:6},(_,i)=>[grid[9*i],grid[9*i+8]]))
  assert.deepEqual(tableEvidence(3),{gaps:[65,78],answer:1})
  assert.equal(tableEvidence(4).answer,0)
  assert.throws(()=>tableEvidence(5))
  const mark=tip=>({base:tableRows[0][0],end:tableRows[0][1],tip})
  assert.equal(edgeDirection(pass(mark,tableRows[4][0],tableRows[3][1]),2.88),-1)
})
test('arbitrary planar transformations, independent bounded mark errors and failed crossings',()=>{
  let state=87
  const u=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32)
  let issued=0
  for(let trial=0;trial<420;trial++){
    const r=u()*2*Math.PI,k=trial%2===0?-1:1
    const c=Math.cos(r),s=Math.sin(r),a=.45*(u()-.5),b=.65*(u()-.5)
    const camera=([x,y])=>{
      const z=1+a*x+b*y,m=45/z
      return [144+k*m*(c*x-s*y),108+m*(s*x+c*y)]
    }
    const touched=p=>camera(p).map(v=>v+(u()-.5)*5.76)
    const ref={base:touched([-1,-1]),end:touched([1,-1]),far:[touched([1,1]),touched([-1,1])]}
    const at=p=>({tip:touched(p),...ref})
    const y=1.35*(u()-.5),z=trial%4===0?y:1.35*(u()-.5)
    const p=pass(at,[u()*2-1,y],[u()*2-1,z])
    const call=edgeDirection(p,2.88)
    assert.ok(call===-edgeDirection(flip(p),2.88))
    if(call){
      assert.equal(call,Math.sign(y-z))
      issued++
    }
  }
  assert.ok(issued>110)
})
test('a proposed track carries the fixed lines through the whole search, never a hidden point',()=>{
  const w=200,h=140,times=Array.from({length:29},(_,i)=>i/12)
  const frames=times.map(()=>new Uint8Array(w*h).fill(70))
  const photos=times.map((_,i)=>{
    const cy=35+5*Math.min(i,28-i)
    const data=new Uint8ClampedArray(w*h*4)
    data.fill(80)
    for(let v=-4;v<=4;v++)for(let x=-4;x<=4;x++)
      data.set([85,15,209,255],4*((cy+v)*w+x+100))
    return {data}
  })
  const edge={end:[185,12],far:[[14,124],[185,124]]}
  const batch={frames,times,w,h,edge}
  const first=suggestLead(batch,photos,7,{base:[14,12],tip:[100,70],...edge})
  assert.equal(edgeDirection(first,2),-1)
  const stream=suggestReturn(batch,photos,first)
  let step=stream.next()
  while(!step.done)step=stream.next()
  const second=step.value[0]
  assert.equal(second.index,21)
  assert.deepEqual(second.before.end,edge.end)
  assert.equal(comparePasses(first,second,w,h),'opposite')
})
