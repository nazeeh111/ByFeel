import test from 'node:test'
import assert from 'node:assert/strict'
import {rawCapacity,glassVolume,checkedGlass,checkedPour,availableGoals,limeGlass,lineFor,glassCandidates,nextGlass,fittingGoals,transferLine} from '../app/glass.mjs'
const a=limeGlass
const g={h:120,t:79,b:60,start:20}
test('volume integrates the changing cross section and measured capacity sets scale',()=>{
  assert.equal(rawCapacity({h:100,t:80,b:80}),Math.PI*160)
  for(const v of [a,g,{...g,b:90},{...g,b:45,t:77}]){
    let ml=0
    for(let i=0;i<800;i++){
      const r=(v.b+(v.t-v.b)*(i+.5)/800)/2
      ml+=Math.PI*r*r*v.h/800000
    }
    assert.ok(Math.abs(rawCapacity(v)-ml)<.0001)
    assert.ok(Math.abs(glassVolume({...v,ml:243},v.h)-243)<1e-6)
  }
})
test('a single pour fits every proposed goal, including when the glass tapers',()=>{
  for(const rule of availableGoals(a))assert.ok(Math.abs(lineFor(a,a,rule)-a.stop)<.0001)
  assert.equal(fittingGoals(a).length,6)
  assert.equal(transferLine({source:a,answers:[]},{h:a.h,t:a.t,b:a.b,start:a.start}).status,'agree')
  assert.equal(availableGoals({...a,start:0}).length,4)
})
test('two questions respond to the last answer and preserve the true candidate',()=>{
  const q=nextGlass(a),follow=new Set()
  assert.ok(q&&glassCandidates(a).length>25)
  for(const rule of availableGoals(a)){
    const answers=[{...q,stop:Math.round(lineFor(a,q,rule))}]
    const k=nextGlass(a,answers)
    follow.add(JSON.stringify(k))
    answers.push({...k,stop:Math.round(lineFor(a,k,rule))})
    assert.deepEqual(fittingGoals(a,answers),[rule])
    assert.equal(nextGlass(a,answers),null)
    assert.doesNotThrow(()=>checkedPour({source:a,answers,confirmed:rule}))
    const other=availableGoals(a).find(r=>r!==rule)
    assert.throws(()=>checkedPour({source:a,answers,confirmed:other}))
  }
  assert.ok(follow.size>=3)
})
test('agreement depends on the receiving glass. No level if a goal cannot fit',()=>{
  assert.equal(transferLine({source:a,answers:[]},nextGlass(a)).status,'apart')
  const narrow={h:100,b:42,t:42,start:50}
  assert.equal(transferLine({source:a,answers:[],confirmed:'added'},narrow).status,'outside')
  const ratio=transferLine({source:a,answers:[],confirmed:'balance'},g)
  assert.equal(ratio.status,'confirmed')
  const orig=glassVolume(a,a.stop)/glassVolume(a,a.start)
  assert.ok(Math.abs(glassVolume(g,ratio.y)/glassVolume(g,g.start)-orig)<.00001)
  const q=nextGlass(a)
  assert.equal(transferLine({source:a,answers:[{...q,stop:138}]},g).status,'conflict')
})
test('reject malformed geometry, hidden fields and impossible marks',()=>{
  for(const bad of [{h:1000},{start:-1},{start:80},{b:NaN},{t:145},{stop:100},{ml:0},{file:'name.mov'}])
    assert.throws(()=>checkedGlass({...a,...bad},true))
  assert.throws(()=>checkedPour({source:a,answers:[a,a,a]}))
  assert.throws(()=>checkedPour({source:a,answers:[],confirmed:'constructor'}))
})
