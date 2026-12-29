import test from 'node:test'
import assert from 'node:assert/strict'
import {replayWindow,roi,syncIndex} from '../app/replay.mjs'
test('windows at start, middle and end yield twelve frames and preserve the chosen change',()=>{
  for(const end of [.55,1,2,8,120]){
    for(const t of [0,.23,end/2,end-.02,end]){
      const {times,mark,interval}=replayWindow(end,t)
      assert.equal(times.length,12)
      assert.ok(times[0]>=0&&times.at(-1)<end)
      assert.ok(Math.abs(times[mark]-t)<.11)
      assert.ok(interval>0&&interval<=200)
      assert.ok(times.every((x,i)=>i===0||x>times[i-1]))
      assert.equal(syncIndex({mark,interval},mark,1.7,2),1.7)
    }
  }
  assert.throws(()=>replayWindow(.1,0))
  assert.throws(()=>replayWindow(2,2.1))
})
test('crop stays within the source frame and never includes more than requested',()=>{
  for(const x of [0,.5,1])for(const y of [0,.5,1])for(const z of [1,1.35,4]){
    const c=roi(1080,1920,z,x,y)
    assert.ok(c.left>=0&&c.top>=0&&c.left+c.w<=1080.001&&c.top+c.h<=1920.001)
    assert.equal(c.w,1080/z)
  }
  assert.throws(()=>roi(200,200,1,.5,1.1))
})
