import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {passesExample} from '../app/example.mjs'
import {laterScoop,scoopFrames} from '../app/next-scoop.mjs'
import {matchApproach} from '../app/approach.mjs'
import {localColor} from '../app/local-color.mjs'
import {suggestLead,suggestReturn,questionTimes,possibleLandings} from '../app/assist-pass.mjs'
import {passTimeline} from '../app/other-pass.mjs'
const w=192,h=136
function clip(same=false){
  const times=Array.from({length:37},(_,i)=>i/12)
  const mark={base:[12,68],tip:[84,68]}
  const photos=times.map((_,i)=>{
    const data=new Uint8ClampedArray(w*h*4)
    data.fill(116)
    function paint(cx,cy,r){
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r){
        data.set([234,40,28,255],4*((cy+y)*w+x+cx))
      }
    }
    paint(36+6*Math.min(i,36-i),68,6)
    paint(145,20,same?6:10)
    return {data}
  })
  return {batch:{w,h,times,frames:times.map(()=>new Uint8Array(w*h).fill(121))},mark,photos}
}
test('the later exercise uses four different real pictures and flips both coordinates and reference',()=>{
  const lesson=passesExample(JSON.parse(readFileSync('examples/passes.json')))
  const reference=lesson.moments[0].approach
  const fresh=scoopFrames(JSON.parse(readFileSync('examples/mix.byfeelclip')).images)
  assert.equal(new Set([...fresh,...reference.passes.flatMap(p=>p.images)]).size,8)
  const next=laterScoop(reference,fresh)
  assert.deepEqual(next.passes.map(p=>matchApproach(reference,p,272,220)),['matches','opposite'])
  for(const p of next.passes)assert.ok(p.before.base[0]>220&&p.now.base[0]>220)
  assert.ok(next.passes[0].now.tip[0]>next.passes[0].before.tip[0])
  assert.equal(laterScoop(reference,Array(4).fill(fresh[0])),null)
})
test('a second red object in a different size does not drag the first dot across the frame',()=>{
  const {batch,photos,mark}=clip()
  const p=suggestLead(batch,photos,8,mark)
  assert.equal(p.via,'patch')
  assert.equal(p.before.tip[1],68)
  const search=suggestReturn(batch,photos,p)
  let v=search.next()
  while(!v.done)v=search.next()
  assert.equal(v.value[0].index,28)
  assert.deepEqual(v.value[0].now,mark)
  assert.equal(v.value[0].via,'patch')
  const tied=clip(true)
  assert.equal(localColor(tied.batch,tied.photos,8,tied.mark),null)
})
test('earlier choices are distinct real samples, never the answer or a time outside the recording',()=>{
  for(const end of [.5,.8,3,7,11])for(const t of [.2,.5,end/2,end])for(const clock of [0,.125]){
    if(t>end)continue
    const {times,index}=passTimeline(end,t,clock)
    const batch={times,w,h}
    const options=questionTimes(batch,index)
    assert.ok(options.length>0&&options.length<=3&&new Set(options).size===options.length)
    assert.ok(options.every(i=>i>=0&&i<index&&times[index]-times[i]<=1.011))
    const choices=possibleLandings(batch,{index})
    assert.ok(choices.every(i=>i>=1&&i<times.length&&Math.abs(times[index]-times[i])>.27999))
    assert.equal(new Set(choices).size,choices.length)
  }
})
