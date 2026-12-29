import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeMove,distanceMove,compareMove,shapeDistance,moveAt,checkedMove,spiral} from '../app/move.mjs'

const arc=Array.from({length:120},(_,i)=>[i,Math.sin(i/38)*40,i/100])
test('location, units and absolute tempo drop out of a movement',()=>{
  const a=normalizeMove(arc),b=normalizeMove(arc.map(([x,y,t])=>[34+8*x,5+8*y,2+t*.6]))
  assert.ok(distanceMove(a,b).loss<.0001)
  assert.equal(compareMove([a],b).kind,'close')
  assert.deepEqual(checkedMove(a),a)
  assert.deepEqual(moveAt(a,.4).at(-1),.4)
})
test('preserve direction even when the finished mark is practically identical',()=>{
  const a=spiral(false),b=spiral(true)
  assert.ok(shapeDistance(a,b)<.001)
  assert.equal(compareMove([a],b).kind,'direction')
  assert.equal(compareMove([a,b],a).kind,'uncertain')
})
test('locate pacing discrepancy separately, skip it for tap-by-tap paths',()=>{
  const a=normalizeMove(arc),slow=arc.map(([x,y,t])=>[x,y,t**2])
  const b=normalizeMove(slow)
  assert.equal(compareMove([a],b).kind,'pace')
  assert.equal(compareMove([a],normalizeMove(slow,'point')).kind,'close')
})
test('reject stationary, partial and broken data',()=>{
  assert.throws(()=>normalizeMove([[1,2,3],[1,2,4],[1,2,5]]))
  assert.throws(()=>normalizeMove([[1,2,3],[2,2,4],[1,2,2]]))
  assert.throws(()=>checkedMove({...spiral(),seconds:-.1}))
  assert.throws(()=>checkedMove({...spiral(),points:[[0,0,0]]}))
  const m=spiral();m.points[0][2]=NaN
  assert.throws(()=>checkedMove(m))
})
