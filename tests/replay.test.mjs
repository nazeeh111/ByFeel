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
test('the selected picture is the replay anchor for every buffered frame, even near either end',()=>{
  for(const span of [.5,.66,2.2,5.5,11,660])for(const end of [.5,.51,.9,1,5,6,14.625,1800]){
    const instants=Array.from({length:1001},(_,i)=>end*i/1000)
    for(let i=0;i<48&&i/8<end;i++)instants.push(i/8)
    for(const time of instants){
      const {times,mark,interval}=replayWindow(end,Math.min(end,time),span)
      assert.equal(times[mark],Math.min(time,end-.025))
      assert.ok(times[0]>=0&&times[11]<=end-.025)
      assert.ok(interval>=40&&interval<=60000)
      for(let i=1;i<12;i++)assert.ok(Math.abs((times[i]-times[i-1])*1000-interval)<.500001)
      if(end===6&&Number.isInteger(time*8)&&time!==6)
        assert.equal(Math.floor(times[mark]*8),time*8)
    }
  }
})
test('the previous regular grid drifted on 118 of 144 nominal frame starts',()=>{
  let oldMisses=0,oldWorst=0,nowMisses=0
  for(let frame=0;frame<48;frame++)for(const span of [.66,2.2,5.5]){
    const at=frame/8,start=Math.max(0,Math.min(6-.04-span,at-span*.65))
    const oldMark=Math.min(11,Math.max(0,Math.round(11*(at-start)/span)))
    const oldTime=start+span*oldMark/11
    const {times,mark}=replayWindow(6,at,span)
    const error=Math.abs(Math.floor(oldTime*8)-frame)
    oldWorst=Math.max(oldWorst,error)
    oldMisses+=+(error>0)
    nowMisses+=+(Math.floor(times[mark]*8)!==frame)
  }
  assert.deepEqual([oldMisses,oldWorst,nowMisses],[118,2,0])
})

test('crop stays within the source frame and never includes more than requested',()=>{
  for(const x of [0,.5,1])for(const y of [0,.5,1])for(const z of [1,1.35,4]){
    const c=roi(1080,1920,z,x,y)
    assert.ok(c.left>=0&&c.top>=0&&c.left+c.w<=1080.001&&c.top+c.h<=1920.001)
    assert.equal(c.w,1080/z)
  }
  assert.throws(()=>roi(200,200,1,.5,1.1))
})
