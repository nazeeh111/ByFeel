import test from 'node:test'
import assert from 'node:assert/strict'
import {bands,belief,decide,ordLoss,askSpread,planPortion,widthPair,inconsistent} from '../app/model.mjs'

test('posterior normalizes and queries minimize loss by direct enumeration',()=>{
  const h=bands(7), replies=[{i:3,y:0}], m=belief(h,replies)
  const risk=model=>[1,5].map(i=>model.distribution(i)).map(p=>ordLoss(p,decide(p))).reduce((a,b)=>a+b)/2
  const candidates=[0,1,2,3,4,5,6]
  const chosen=m.choose(candidates,[1,5])
  for(const i of candidates.filter(i=>i!==3)){
    const p=m.distribution(i)
    assert.ok(Math.abs(p.reduce((a,b)=>a+b)-1)<1e-9)
    const posterior=[-1,0,1].reduce((s,y)=>s+(.82*p[y+1]+.06)*risk(belief(h,[...replies,{i,y}])),0)
    assert.ok(chosen.gain>=risk(m)-posterior-1e-9)
    if(i===chosen.i) assert.ok(Math.abs(chosen.gain-risk(m)+posterior)<1e-9)
  }
  assert.notEqual(chosen.i,3)
})
test('ask for actual observation, then adjust to reply and flag disagreement',()=>{
  assert.equal(askSpread([]).status,'anchor')
  const s=[{x:40,y:0}], q=askSpread(s)
  assert.equal(q.status,'ask')
  assert.notEqual(askSpread([...s,{x:q.x,y:Math.sign(q.x-40)}]).x,q.x)
  assert.ok(inconsistent([...s,{x:40,y:1}]))
  assert.equal(askSpread([...s,{x:39,y:1}]).status,'conflict')
  assert.equal(askSpread([...s,{x:41,y:-1}]).status,'conflict')
  assert.throws(()=>askSpread([{x:999,y:0}]))
})
test('kitchen checks require a local sample, respect different endpoints and stop on reversal',()=>{
  const s=[{x:40,y:0}], t=[{x:55,y:0}]
  const a={dose:0,x:30,u:1}, b={dose:2,x:50,u:1}
  assert.equal(planPortion([],[]).status,'ask')
  assert.equal(planPortion(s,[]).dose,0)
  assert.equal(planPortion(s,[a]).dose,2)
  assert.equal(planPortion(s,[a,b]).dose,1)
  assert.equal(planPortion(t,[a,b]).dose,4)
  assert.equal(planPortion(s,[a,b,{dose:1,x:40,u:1}]).status,'check')
  assert.equal(planPortion(s,[a,b,{dose:1,x:59,u:1}]).status,'reverse')
  assert.equal(planPortion(s,[{...a,x:50}]).status,'thin')
  assert.equal(planPortion(s,[a,{...b,dose:4,x:30}]).status,'flat')
  assert.equal(planPortion(s,[a,{...a,x:50}]).status,'reverse')
  assert.equal(planPortion(s,[a,{...b,dose:1}]).status,'between')
  assert.equal(planPortion(s,[{...a,x:40,u:4}]).status,'repeat')
  assert.equal(planPortion(s,[a,{dose:10,x:35,u:1}]).status,'limit')
  assert.throws(()=>planPortion(s,[{...a,dose:11}]))
  assert.throws(()=>widthPair(20,35))
  assert.deepEqual(widthPair(39,41),{x:40,u:2})
})
