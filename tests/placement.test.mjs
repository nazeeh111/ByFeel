import test from 'node:test'
import assert from 'node:assert/strict'
import {sheetCheck,sheetFraction,sheetRetap,sheetLine,sheetSide} from '../app/sheet.mjs'
import {sheetCue,sheetTarget,sheetDepth,sheetQuestion,sheetRules,sheetOptions} from '../app/placement.mjs'
import {rulerGuide} from '../app/place-ruler.mjs'
import {checkedLesson,transfer,openTransfer} from '../app/book.mjs'
import {kitchenCard} from '../app/card.mjs'
import {readFileSync} from 'node:fs'
const corn=JSON.parse(readFileSync('examples/Folding the corn.json')).lesson
const rectangle=[[40,40],[230,40],[230,210],[40,210]]
const source=[[91,28],[216,26],[191,156],[73,110]],dot=[131,67]
const range=sheetCheck(source,dot)
const size=(n,unit='cm')=>({unit,tenths:Math.round(10*n)})
const model=(rule,answer)=>({v:1,edge:'the striped edge',...range,rule,answer,scale:200,...(rule==='share'?{}:size(20))})
const [proportion,gap,other]=[model('share',40),model('start',20),model('end',70)]
function lesson(place){
  const m={at:null,near:null,reason:'manual',sense:'sight',cue:sheetCue(place),action:'Fold here.',
    early:'',late:'',adapt:'',change:'unknown',place,stills:[]}
  return {title:'A pastry',kind:'open',by:'',example:false,instruction:'Make a fold.',moments:[m],samples:[]}
}
test('the three answers give different distances on a third sheet',()=>{
  assert.deepEqual(range,{low:3198,mark:4012,high:4851})
  assert.equal(sheetQuestion(range).scale,200)
  for(const p of [proportion,gap,other]){
    assert.deepEqual(sheetRules(p,p.scale,p.answer),[p.rule])
    assert.deepEqual(checkedLesson(lesson(p)),lesson(p))
  }
  const depth=size(30)
  assert.deepEqual([proportion,gap,other].map(p=>Math.round(sheetTarget(p,depth).mark/100)),[40,27,60])
  assert.deepEqual([proportion,gap,other].map(p=>rulerGuide(p,depth).mark),[120,80,180])
  assert.equal(rulerGuide(gap,size(12,'in')).mark,32)
  assert.equal(rulerGuide(gap,size(6)),null)
  assert.equal(rulerGuide(other,size(12)),null)
  assert.equal(sheetTarget(gap),null)
  assert.equal(sheetDepth(0,'in'),null)
  assert.equal(sheetDepth(300,'px'),null)
  assert.equal(sheetDepth(1182,'in'),null)
  assert.equal(sheetTarget(other,size(7)),null)
  assert.equal(sheetRules(gap,200,97).length,0)
})
test('a larger question can separate two plausible answers and still allows no fit',()=>{
  const r={low:2000,mark:2500,high:3000}
  assert.deepEqual(sheetRules(r,200,17),['share','start'])
  const {scale,gap}=sheetQuestion(r)
  assert.ok(scale>200&&gap>0)
  const [share,start,end]=sheetOptions(r,scale)
  assert.ok(start.high<share.low&&share.high<end.low)
  assert.equal(sheetQuestion({low:1000,mark:5500,high:9000}),null)
  assert.equal(sheetQuestion(null),null)
  assert.deepEqual(sheetRules(r,scale,0),[])
})
test('angled rectangles give the same physical fraction and the forward guide intersects the intended edges',()=>{
  for(const k of [-.3,0,.2,.5])for(const dir of [-1,1]){
    const project=(x,y)=>{
      const z=1+k*y+.14*x
      return [130+dir*(-78+172*x-10*y)/z,100+(-62+140*y+24*x)/z]
    }
    const corners=[[0,0],[1,0],[1,1],[0,1]].map(p=>project(...p))
    for(const y of [.08,.19,.35,.5,.72,.95]){
      const actual=sheetLine(corners,10000*y)
      for(const x of [0,1])assert.ok(Math.hypot(...actual[x].map((t,i)=>t-project(x,y)[i]))<1e-9)
      for(const x of [.05,.5,.72,.99])assert.ok(Math.abs(y-sheetFraction(corners,project(x,y)))<1e-10)
    }
  }
})
test('under known bounded slips in all five taps the proposed range includes the true fraction',()=>{
  let offered=0,seed=76251
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  for(let row=0;row<96;row++){
    const k=rng()*.7-.26,dir=row%2?1:-1,dy=.08*rng()
    const xy=([x,y])=>{
      const z=1+k*y+dy*x
      return [135+dir*(-80+163*x-9*y)/z,115+(-80+170*y+15*x)/z]
    }
    const u=.15+.7*rng(),v=.14+.72*rng()
    const radii=Array.from({length:5},()=>rng()<.5?288:150)
    const points=[[0,0],[1,0],[1,1],[0,1],[u,v]].map((p,i)=>xy(p).map(t=>{
      const radius=radii[i]/100
      return rng()<.5?Math.floor(t+radius):Math.ceil(t-radius)
    }))
    const r=sheetCheck(points.slice(0,4),points[4],radii)
    if(!r)continue
    offered++
    assert.ok(r.low<=v*10000&&v*10000<=r.high)
  }
  assert.ok(offered>84)
})
test('a five-point cutoff can falsely separate two equal real positions under small tap errors',()=>{
  const corners=[[32,32],[232,32],[232,152],[32,152]]
  const shift=d=>sheetCheck(corners.map(([x,y])=>[x,y+d]),[133,92-d])
  const a=shift(2),b=shift(-2)
  assert.ok(b.mark-a.mark>500)
  assert.equal(sheetSide(a,b),'overlap')
  assert.equal(sheetSide(a,{low:7000,mark:7200,high:7350}),'farther')
  assert.equal(sheetSide(b,{low:2800,mark:3000,high:3200}),'nearer')
})
test('reject crossed corners, outside marks, boundary ambiguity, missing positions and wide ranges',()=>{
  const [a,b,c,d]=rectangle
  for(const [quad,p] of [[[a,b,d,c],dot],[[a,b,b,d],dot],[rectangle,[101,40]],
    [rectangle,[20,120]],[rectangle,[42,151]],[[a,b,,d],dot],[rectangle,[12,NaN]]])
    assert.equal(sheetCheck(quad,p),null)
  assert.equal(sheetCheck(rectangle,dot,[1200]),null)
  assert.equal(sheetCheck(rectangle,dot,-1),null)
  assert.equal(sheetSide(range,null),null)
  assert.equal(sheetSide(range,{low:20,high:2000}),null)
  const r=sheetCheck(rectangle,[134,92])
  const pick=sheetRetap(rectangle,[134,92],Array(5).fill(288),r)
  assert.equal(pick.i,4)
  assert.ok(pick.range.high-pick.range.low<r.high-r.low)
  assert.equal(sheetRetap(rectangle,[134,92],Array(5).fill(150),r),null)
})
test('the picture and all tap positions stay out of the portable guide and consent is specific',()=>{
  const l=lesson(gap)
  const plain=openTransfer(transfer(l,{pictures:true,movements:true,passes:true,replays:true}))
  assert.ok(!plain.moments[0].place)
  assert.equal(plain.moments[0].cue,sheetCue(gap))
  const shared=transfer(l,{placements:true})
  assert.deepEqual(openTransfer(shared),l)
  assert.doesNotMatch(shared,/data:image|corners|radii|pixels|coordinates|\.jpg/)
  const card=kitchenCard(shared)
  assert.match(card,/20 cm deep/)
  assert.doesNotMatch(card,/<script\b/)
  const markup=kitchenCard(transfer(lesson({...gap,edge:'<b>front</b>'}),{placements:true}))
  assert.doesNotMatch(markup,/<b>front/)
  assert.match(markup,/&lt;b&gt;/)
})
test('nonexistent rules, inconsistent answers, added private fields and contradictory cues cannot coach',()=>{
  for(const edit of [{answer:40},{answer:98},{rule:'share'},{scale:250},{unit:'hi'},{tenths:0},{edge:''},
    {edge:'x'.repeat(72)},{low:-2},{high:4020.2},{image:'pixels'},{v:2},{mark:9888}]){
    const l=lesson(gap);l.moments[0].place={...gap,...edit}
    assert.throws(()=>checkedLesson(l))
  }
  const two=lesson(gap)
  two.moments[0].replay=corn.moments[0].replay
  assert.throws(()=>checkedLesson(two))
  const wrong=lesson(gap)
  wrong.moments[0].cue='Keep a fraction'
  assert.throws(()=>checkedLesson(wrong))
})
