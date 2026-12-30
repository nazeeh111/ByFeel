import test from 'node:test'
import assert from 'node:assert/strict'
import {foldSources,pastryOrigin} from '../app/fold-drill.mjs'
import {foldUnits,foldPlan,foldSheet,separatesFolds,readFolds,carriedMark} from '../app/fold-test.mjs'
import {sheetCheck} from '../app/sheet.mjs'
import {sheetRules} from '../app/placement.mjs'
const box=sheetCheck(pastryOrigin.corners,pastryOrigin.dot)
const line={...box,edge:'the green edge',v:1,scale:200}
const start={...line,tenths:200,unit:'cm',answer:20,rule:'start'}
const end={...start,rule:'end',answer:70}
const share={...line,rule:'share',answer:40}
const two=[start,share]
const plan=foldPlan(two)
test('a third size can look different and still give both makers credit for the same measurement',()=>{
  assert.ok(two.every(p=>sheetRules(p,200,p.answer)[0]===p.rule))
  assert.equal(foldSheet(two,300,'cm'),null)
  assert.deepEqual(plan.map(s=>s.n),[320,510])
  assert.deepEqual(plan[0].ranges,[{low:63,mark:80,high:98},{low:102,mark:128,high:156}])
  assert.equal(foldPlan(two,'cm',50),null)
  assert.deepEqual(foldPlan(two,'cm',51),plan)
  assert.equal(foldPlan([start,start]),null)
  assert.equal(foldPlan([share,share]),null)
  for(const bad of [0,-1,NaN,999,12.5])assert.equal(foldPlan(two,'in',bad),null)
  assert.equal(foldPlan(two,'mm'),null)
})
test('every proposed second depth excludes both alternative continuations of every allowed first mark',()=>{
  for(const pair of [[start,share],[share,start],[end,share],[end,start]])for(const unit of ['cm','in']){
    const [a,b]=foldPlan(pair,unit)
    assert.ok(separatesFolds(pair,a,b))
    assert.equal(separatesFolds(pair,b,a),false)
    assert.equal(separatesFolds(pair,a,{...b,unit:'inches'}),false)
    for(const [i,p] of pair.entries()){
      const r=a.ranges[i],s=b.ranges[i]
      for(let x=r.low;x<=r.high;x++)for(let y=s.low;y<=s.high;y++){
        if(p.rule!=='start')assert.ok(Math.abs(x-y)>1)
        if(p.rule!=='end')assert.ok(Math.abs((a.n-x)-(b.n-y))>2)
        if(p.rule!=='share')assert.ok((2*x-1)*(2*b.n-1)>(2*y+1)*(2*a.n+1)||
          (2*y-1)*(2*a.n-1)>(2*x+1)*(2*b.n+1))
      }
    }
  }
})
test('repeating, crossing, two different constants inside the same bands and borrowing a margin all fail',()=>{
  const go=(x,y,z,w)=>readFolds(two,plan,[[x,y],[z,w]])
  assert.ok(go(80,128,80,204).both)
  assert.ok(go(80,128,80,205).both)
  assert.ok(go(128,80,204,80).swapped)
  assert.ok(go(80,80,80,80).repeated)
  const inconsistent=go(65,128,97,204)
  assert.deepEqual(inconsistent.records[0].where,['own','own'])
  assert.ok(!inconsistent.both)
  const copied=go(80,128,80,128)
  assert.equal(copied.both,false)
  assert.deepEqual(copied.records[1].candidates,['start'])
  assert.deepEqual(go(80,128,128,204).records[0].candidates,['share'])
  for(const x of [0,320,-1,1.5,NaN,null])assert.throws(()=>go(x,128,80,204))
})
test('either ruler and either order can test an opposite margin',()=>{
  const a=[share,end]
  for(const unit of ['cm','in']){
    const p=foldPlan(a,unit)
    const inputs=p.map(s=>[Math.round(s.n*.4),s.n-Math.round(120/(unit==='cm'?1:2.54))])
    assert.ok(readFolds(a,p,inputs).both)
    const reversed=foldPlan([...a].reverse(),unit)
    assert.ok(readFolds([...a].reverse(),reversed,inputs.map(r=>[...r].reverse())).both)
  }
})
test('rounding on both repeated readings can only widen the continuation',()=>{
  const a={low:55,high:80}
  assert.deepEqual(carriedMark('start',a,200,400),{low:54,high:81})
  assert.deepEqual(carriedMark('end',a,200,400),{low:253,high:282})
  assert.deepEqual(carriedMark('share',a,200,400),{low:109,high:162})
  assert.equal(foldUnits('km'),null)
  assert.throws(()=>carriedMark('same',a,200,300))
})
test('only personal line records can enter the chooser and media are never copied into a round',()=>{
  const item={id:'a',by:'L',title:'fold',instruction:'one step',moments:[{action:'fold here',place:start,stills:['video']},{}]}
  const list=foldSources([{...item,example:true},item,{...item,id:'b',moments:[{}]}])
  assert.equal(list.length,1)
  assert.equal(list[0].id,'a')
  assert.equal(list[0].place,start)
  assert.ok(!JSON.stringify(list).includes('video'))
})
