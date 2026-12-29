import test from 'node:test'
import assert from 'node:assert/strict'
import {trackPour,atPour} from '../app/pour.mjs'

function fake(rate,duration,h,r,v=x=>x,noise=.035,gap=false) {
  let phase=0,state=27
  return Float32Array.from({length:duration*rate},(_,i)=>{
    const t=i/(rate*duration)
    if(gap&&t>.31&&t<.71)return 0
    state=(Math.imul(state,1664525)+1013904223)>>>0
    const hz=8500/(h*(1-.72*v(t))+.62*r)
    phase+=hz*2*Math.PI/rate
    return .16*Math.sin(phase)+.07*Math.sin(phase*3)+noise*(state/4294967296-.5)
  })
}
test('relative rise survives different durations, air columns, rates and end corrections',()=>{
  for(const [rate,d,h,r] of [[16000,7,18,3],[44100,5,23,4],[16000,6,14,2],[8000,9,20,5]]){
    const trace=trackPour(fake(rate,d,h,r,t=>t**1.6),rate)
    assert.ok(trace.ok,trace.message)
    for(const f of [.36,.52,.75]){
      const pct=atPour(trace,f*d)
      assert.ok(pct!==null && Math.abs(pct-100*f**1.6)<=8,String(pct))
    }
    assert.equal(atPour(trace,0),null)
  }
})
test('silence, broadband noise, broken pours, steady and falling tones do not yield a cue',()=>{
  const x=fake(16000,6,18,3)
  let j=63
  const noise=Float32Array.from(x,()=>((j=(j*16807)%2147483647)/2147483647)-.5)
  for(const s of [new Float32Array(64000),noise,fake(16000,6,18,3,()=>.5),x.reverse(),fake(16000,6,18,3,t=>t,.035,true)])
    assert.equal(trackPour(s).ok,false)
})
