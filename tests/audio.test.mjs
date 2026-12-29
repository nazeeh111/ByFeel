import test from 'node:test'
import assert from 'node:assert/strict'
import {checkedAudio,soundCut,waveBytes} from '../app/memory-audio.mjs'
import {transfer,openTransfer,examples} from '../app/book.mjs'
test('export keeps only the selected samples, with no source header or surrounding audio',()=>{
  const a=new Float32Array(48000).fill(-.8)
  a.fill(.25,16000,32000)
  const cut=soundCut(a,1,2)
  const wav=waveBytes(cut),v=new DataView(wav.buffer)
  assert.equal(wav.length,32044)
  assert.equal(v.getUint32(24,true),16000)
  assert.equal(v.getUint16(22,true),1)
  assert.equal(v.getUint32(40,true),32000)
  for(let i=44;i<wav.length;i+=2)assert.equal(v.getInt16(i,true),8192)
  const l=structuredClone(examples[0])
  Object.assign(l.moments[0],{at:1,sound:cut,caption:'A private voice.'})
  const safe=transfer(l)
  assert.ok(!safe.includes('private voice')&&!safe.includes(cut))
  assert.equal(openTransfer(transfer(l,{audio:true})).moments[0].sound,cut)
})
test('refuse opaque URLs, invalid audio lengths and silence',()=>{
  assert.throws(()=>checkedAudio('https://example.org'))
  assert.throws(()=>checkedAudio('A'.repeat(350000)))
  assert.throws(()=>soundCut(new Float32Array(32000),.25,.5))
  assert.throws(()=>soundCut(new Float32Array(32000),-1,1))
  assert.throws(()=>soundCut(new Float32Array(320000),0,9))
})
