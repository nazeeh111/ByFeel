import test from 'node:test'
import assert from 'node:assert/strict'
import {locate} from '../app/follow.mjs'
const w=176,h=120
function fixture(hidden) {
  const marks=Array.from({length:30},(_,i)=>({i,x:46+3*i,y:60+Math.round(26*Math.sin(i/5))}))
  const frames=marks.map(({i,x,y})=>Uint8Array.from({length:w*h},(_,k)=>{
    const dx=k%w-x,dy=Math.floor(k/w)-y
    if(hidden&&i>=10&&i<=16)return 110
    if(Math.abs(dx)<=9&&Math.abs(dy)<=9)return ((dx*17+dy*43+1000)%135)+62+i
    return 30+((k*13)%7)+i
  }))
  return {frames,marks}
}
test('anchored tracking follows a translating patch through exposure changes',()=>{
  const {frames,marks}=fixture(false)
  assert.equal(locate(frames,w,h,[]).request,0)
  assert.equal(locate(frames,w,h,[marks[0]]).request,29)
  const out=locate(frames,w,h,[marks[0],marks.at(-1)])
  assert.equal(out.request,null)
  assert.equal(out.weak,false)
  assert.ok(out.points.every(([x,y],i)=>Math.hypot(x-marks[i].x,y-marks[i].y)<2))
})
test('occlusion asks for disambiguation and resists blind completion',()=>{
  const {frames,marks}=fixture(true)
  const out=locate(frames,w,h,[marks[0],marks.at(-1)])
  assert.ok(out.request!==null)
  assert.equal(out.why,'unclear')
  assert.ok(locate(frames,w,h,[marks[0],marks.at(-1)],2).weak)
  assert.throws(()=>locate(frames,w,h,[marks[0],marks[0]]))
})
