import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkedReel,reelAudio} from '../app/film.mjs'
import {examples,transfer,openTransfer} from '../app/book.mjs'
import {spiral} from '../app/move.mjs'
import {pocketFile} from '../app/pass.mjs'

test('real embedded clip has no sound. Frame files have bounded JPEG and PCM payloads',()=>{
  const sample=JSON.parse(readFileSync('examples/mix.byfeelclip'))
  assert.equal(checkedReel(sample).images.length,40)
  assert.equal(reelAudio(sample),null)
  const u=Buffer.alloc(16000)
  u.writeInt16LE(-2000)
  const r={...sample,images:sample.images.slice(0,4),pcm16:u.toString('base64')}
  assert.equal(reelAudio(checkedReel(r)).data[0],-2000/32768)
  for(const bad of [{fps:30},{images:sample.images.slice(0,2)},{url:'file:///tmp/video'},{pcm16:'uri'},{pcm16:'AAAA'},{images:Array(161).fill(sample.images[0])}])
    assert.throws(()=>checkedReel({...r,...bad}))
})
test('explicit opt-in for paths in addition to voices, images, names and replays',()=>{
  const lesson=structuredClone(examples[0])
  lesson.moments[0].moves=[spiral()]
  assert.equal(openTransfer(transfer(lesson)).moments[0].moves,undefined)
  assert.equal(openTransfer(transfer(lesson,{movements:true})).moments[0].moves.length,1)
})
test('lesson words cannot replace the shell, break a script or carry a literal HTML tag',()=>{
  const l=structuredClone(examples[0])
  l.title='My lesson %%FALLBACK%% </script><img src=x>'
  const text=transfer(l)
  const html=pocketFile(text,'%%POLICY%%<noscript>%%FALLBACK%%</noscript>%%CONTENT%%','void 0',"connect-src 'none'")
  assert.equal((html.match(/<script/g)||[]).length,2)
  assert.ok(!html.includes('<img src=x>'))
  const inner=html.match(/id="fromMaker">([\s\S]+?)<\/script>/)[1]
  assert.equal(openTransfer(inner).title,l.title)
})
