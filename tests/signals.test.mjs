import test from 'node:test'
import assert from 'node:assert/strict'
import {frameChange,gray,findMoments,soundAt,videoSamples,W,H} from '../app/signals.mjs'

const seq=f=>Array.from({length:42},(_,i)=>({time:i*.12,motion:0,...f(i)}))
test('fixed image and lighting do not create invented judgments',()=>{
  const a=new Int16Array(W*H).fill(70)
  const b=new Int16Array(W*H).fill(95)
  assert.equal(frameChange(a,b).motion,0)
  assert.equal(frameChange(a,b.fill(212)).unclear,true)
  assert.deepEqual(findMoments(seq(()=>({}))),[])
  assert.deepEqual(findMoments(seq(i=>({motion:i===17?36:0,unclear:i===17}))),[])
  assert.throws(()=>gray([1]))
})
test('a localized action survives small camera translation',()=>{
  const a=Int16Array.from({length:W*H},(_,i)=>(i*37+i%17*13)%169)
  const b=Int16Array.from(a,(_,i)=>a[i-2]??0)
  assert.equal(frameChange(a,b).motion,0)
  for(let i=0;i<b.length;i++) if(i%W>20 && i%W<42 && i/W>12 && i/W<26) b[i]=244
  assert.ok(frameChange(a,b).motion>12)
})
test('audio-only onset, silence and a pause with no audio',()=>{
  const samples=Float32Array.from({length:5000},(_,i)=>i<2500?0:.07*Math.sin(i))
  const sound=findMoments(seq(i=>({audio:soundAt(samples,1000,i*.12,.12)})))
  assert.equal(sound.length,1)
  assert.equal(sound[0].reason,'louder')
  assert.ok(Math.abs(sound[0].time-2.5)<.2)
  samples.fill(0)
  assert.deepEqual(findMoments(seq(i=>({audio:soundAt(samples,1000,i*.12,.12)}))),[])
  const pick=findMoments(seq(i=>({motion:i<20?12:1})))
  assert.equal(pick[0].reason,'slower')
  assert.ok(Math.abs(pick[0].time-2.4)<.2)
  assert.equal(videoSamples(0,2000).length,156)
  assert.throws(()=>videoSamples(1,1))
})
