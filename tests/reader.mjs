// Execute the same worker in a web-like, memory-only context. It receives
// only web platform primitives and the two public test recordings.
import {sampleMovie} from '../examples/movie.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {gunzipSync} from 'node:zlib'
import {checkedReel,reelAudio} from '../app/film.mjs'
import {trackPour,atPour} from '../app/pour.mjs'
const core=readFileSync('work/ff-core.js','utf8')
const worker=readFileSync('app/reader-worker.js','utf8')
const wasm=gunzipSync(readFileSync('work/ff-core.wasm.gz')).toString('base64')
async function convert(path,start){
  const messages=[]
  const sandbox={console,WebAssembly,crypto,TextDecoder,TextEncoder,atob,btoa,Response,Blob,File,performance,URL,
    setTimeout,clearTimeout,setInterval,clearInterval,queueMicrotask,DecompressionStream,WorkerGlobalScope:{},
    location:{href:'blob:test'},navigator:{hardwareConcurrency:1},postMessage:m=>messages.push(m)}
  sandbox.self=sandbox
  vm.runInNewContext(core+'\n'+worker,sandbox,{codeGeneration:{strings:false,wasm:true}})
  await sandbox.onmessage({data:{wasm,file:new File([readFileSync(path)],'input.mov'),start}})
  const msg=messages.at(-1)
  assert.ok(msg?.reel,'decoder failed '+JSON.stringify(msg))
  const reel=checkedReel(msg.reel)
  console.log(path,'frames',reel.images.length,'unique',new Set(reel.images).size,'audio',!!reel.pcm16)
  return reel
}
const corn=await convert(sampleMovie(),0)
assert.equal(corn.images.length,40)
assert.equal(corn.pcm16,undefined)
assert.ok(new Set(corn.images).size>35)
const pour=await convert('work/pour.mp4',0)
assert.ok(pour.images.length>=116&&pour.images.length<=118)
const audio=reelAudio(pour)
const percent=atPour(trackPour(audio.data,audio.rate),7.5)
console.log('Pour percentage',percent)
assert.ok(percent>=53&&percent<=61)
