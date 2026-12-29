import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {pickDetail,detailValue,readDetail,showDetailExample,detailList} from '../app/detail.mjs'
import {normalizeMove,distanceMove} from '../app/move.mjs'
import {twoWays,swirlPair,detailSummary,detailAnswer} from '../app/two-ways.mjs'
import {checkedLesson,openTransfer,transfer} from '../app/book.mjs'
import {lessonFromFile} from '../app/pass.mjs'
import {kitchenCard} from '../app/card.mjs'

const timed=swirlPair()
const rhythms=timed.moments.map(m=>m.moves)
const sample=(y,scale=1,kind='touch')=>normalizeMove(
  Array.from({length:75},(_,i)=>[scale*i,15+scale*y*Math.sin(i/74*Math.PI),i/40]),kind)
const arcs=[[sample(-38),sample(-32),sample(-34)],[sample(30),sample(35),sample(37)]]
test('identical lines can carry very different pacing',()=>{
  const f=pickDetail(...rhythms)
  assert.ok(f.offered)
  assert.equal(f.axis,2)
  assert.equal(distanceMove(rhythms[0][0],rhythms[1][0]).ordered,0)
  assert.ok(detailValue(rhythms[0][1],f)<.2&&detailValue(rhythms[1][1],f)>.6)
  for(const [i,a] of rhythms.entries())for(const m of a)assert.deepEqual(detailAnswer(rhythms,f,m),{state:'match',side:i})
  assert.equal(detailAnswer(rhythms,f,sample(21,1,'point')).state,'untimed')
  assert.equal(detailValue(sample(21,1,'point'),f),null)
  const both=[...rhythms[0],sample(25,1,'point')].slice(1)
  assert.ok(detailList(both,rhythms[1]).every(o=>o.axis!==2))
})
test('swapping examples swaps the result, scaling does not, and the shown trace was observed',()=>{
  const f=pickDetail(...arcs),b=pickDetail(...arcs.slice().reverse())
  assert.equal(f.axis,1);assert.ok(f.offered)
  assert.equal(f.axis,b.axis);assert.equal(f.at,b.at);assert.equal(f.sign,-b.sign)
  assert.ok(arcs[0].includes(showDetailExample(arcs[0])))
  assert.deepEqual(detailAnswer(arcs,f,sample(-34,3)),{state:'match',side:0})
  assert.equal(readDetail(b,sample(-34)).where,'second')
  assert.equal(readDetail(f,sample(-34)).where,'first')
  assert.equal(readDetail(f,sample(0)).where,'between')
  assert.equal(detailAnswer(arcs,f,sample(0)).state,'between')
  assert.equal(readDetail(f,sample(200)).where,'outside')
})
test('repetition and separation are necessary, a contrary whole path can overrule a local number',()=>{
  assert.equal(pickDetail(arcs[0],arcs[0]).offered,false)
  assert.equal(pickDetail(arcs[0].slice(0,1),arcs[1]).offered,false)
  assert.match(detailSummary([arcs[0],arcs[0]]),/No single/)
  assert.throws(()=>pickDetail([],arcs[0]))
  const f=pickDetail(...arcs)
  const q=structuredClone(arcs[1][1])
  q.points[f.at][f.axis]=arcs[0][1].points[f.at][f.axis]
  assert.equal(readDetail(f,q).where,'first')
  assert.equal(detailAnswer(arcs,f,q).state,'conflict')
})
test('a copy with movements withdrawn has no gesture or path timing, and does not mutate the original',()=>{
  const l=twoWays(arcs,'Waves','Draw an arc.',['Lower','Higher'])
  assert.equal(l.twoWays,true)
  const original=structuredClone(l)
  const small=transfer(l)
  assert.doesNotMatch(small,/"moves"|"points"|"seconds"/)
  assert.ok(openTransfer(small).moments.length===2)
  assert.doesNotMatch(kitchenCard(small),/<polyline/)
  assert.match(kitchenCard(transfer(l,{movements:true})),/The tip is/)
  assert.deepEqual(l,original)
  // JSON has a single serialized zero. Normalize only the sign of zero.
  const normalized=structuredClone(l)
  for(const m of normalized.moments)for(const move of m.moves)
    move.points=move.points.map(p=>p.map(x=>Object.is(x,-0)?0:x))
  assert.deepEqual(openTransfer(transfer(l,{movements:true})),normalized)
  assert.deepEqual(lessonFromFile(readFileSync('dist/Two rhythms.html','utf8')),timed)
  assert.throws(()=>checkedLesson({...l,twoWays:'true'}))
  assert.throws(()=>checkedLesson({...l,kind:'yogurt'}))
  assert.throws(()=>checkedLesson({...l,moments:l.moments.slice(1)}))
})
