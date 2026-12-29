import test from 'node:test'
import assert from 'node:assert/strict'
import {limeGlass as a,limitLine,availableGoals,fittingGoals,lineTolerance,lineFor,checkedPour,transferLine,glassDistance} from '../app/glass.mjs'
import {planQuestions} from '../app/questions.mjs'
import {checkRule,anotherPour} from '../app/surprise.mjs'
import {proposeLines} from '../app/find-line.mjs'
import {measureLine} from '../app/glass-input.mjs'
import {examples,openTransfer,transfer} from '../app/book.mjs'

test('two possible explanations for the same first choice give different transferable lessons',()=>{
  const policy=planQuestions(a)
  assert.equal(policy.separated,true)
  const mark={...policy.first,stop:86}
  assert.deepEqual(fittingGoals(a,[mark],policy.band),['balance','fraction'])
  const next=policy.second(mark.stop)
  for(const [stop,confirmed] of [[28,'balance'],[53,'fraction']]){
    const answers=[mark,{...next,stop}]
    assert.deepEqual(fittingGoals(a,answers,policy.band),[confirmed])
    const review=checkRule(a,answers,confirmed)
    const lesson=checkedPour({source:a,band:policy.band,answers,confirmed,preview:review.g})
    const target=anotherPour(lesson)
    assert.ok([a,review.g,...answers].every(g=>glassDistance(g,target.g)>.28))
    assert.ok(Math.abs(transferLine(lesson,target.g).y-target.y)<.01)
    const data=structuredClone(examples[0])
    data.moments[0].glass=lesson
    assert.deepEqual(openTransfer(transfer(data)).moments[0].glass,lesson)
    const other=anotherPour(lesson,[{...target.g,stop:target.g.start+5}])
    assert.ok(glassDistance(other.g,target.g)>.28)
  }
})
test('check every first mark of the lime example, including doubtful cases',()=>{
  const plan=planQuestions(a),q=plan.first
  let conflicts=0,ambiguous=0
  for(let stop=q.start+5;stop<=limitLine(q);stop++){
    const answers=[{...q,stop}],possible=fittingGoals(a,answers,plan.band),second=plan.second(stop)
    if(!possible.length){conflicts++;assert.equal(second,null);continue}
    if(possible.length>1)ambiguous++
    if(second===null){assert.equal(possible.length,1);continue}
    for(const name of possible){
      const y=lineFor(a,second,name)
      assert.notEqual(y,null)
      for(const bound of [-1,1]){
        const edge=y+bound*lineTolerance(second,plan.band)
        const chosen=Math.max(second.start+5,Math.min(limitLine(second),bound<0?Math.ceil(edge):Math.floor(edge)))
        assert.deepEqual(fittingGoals(a,[...answers,{...second,stop:chosen}],plan.band),[name])
      }
    }
  }
  assert.ok(conflicts>0&&ambiguous>0)
})
test('an unresolved real preference is allowed without issuing a recommendation',()=>{
  const plan=planQuestions(a)
  const answers=[{...plan.first,stop:82}]
  const data={source:a,answers,unresolved:true}
  assert.equal(transferLine(data,plan.first).status,'open')
  assert.equal(anotherPour(data),null)
  assert.throws(()=>checkedPour({...data,confirmed:'balance'}))
  assert.throws(()=>checkedPour({...data,band:100}))
  assert.throws(()=>checkedPour({...data,preview:plan.first}))
  assert.throws(()=>checkedPour({source:a,answers,confirmed:'balance',preview:{...plan.first,start:0}}))
  assert.equal(availableGoals(a).length,6)
})
test('manual frame measurement and no invented evidence from an empty view',()=>{
  assert.equal(measureLine(197,217,462,330),106)
  assert.throws(()=>measureLine(100,40,10,30))
  assert.throws(()=>measureLine(100,10,300,321))
  const pixels=new Uint8ClampedArray(140*200*4).fill(195)
  for(let i=3;i<pixels.length;i+=4)pixels[i]=255
  const proposed=proposeLines(pixels,140,200,{xTop:70,xBottom:70,top:20,bottom:176})
  assert.equal(proposed.offered.length,0)
})
