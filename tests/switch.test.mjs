import test from 'node:test'
import assert from 'node:assert/strict'
import {examples,transfer,loadBook,saveBook} from '../app/book.mjs'
import {checkedRound,switchScore,whichSpread,earlierRound,pairFit,eligibleSpoons,keepWithout} from '../app/switch.mjs'
const [first,second]=examples
function trial(widths=[[36,36],[54,54]],began=125){
  return {mode:'recall',changed:false,began,ended:began+120,
    entries:examples.map((l,i)=>({id:l.id,targets:l.samples,widths:widths[i]}))}
}
const ids=new Set(examples.map(l=>l.id))
test('eligibility needs distinct lessons with one instruction and compatible evidence',()=>{
  assert.equal(pairFit(first,second),'ready')
  assert.equal(pairFit(first,first),'same')
  assert.equal(pairFit(first,{...first,id:'new'}),'overlap')
  assert.equal(pairFit(first,{...second,example:false}),'mixed')
  assert.equal(pairFit(first,{...second,instruction:'Other'}),'instructions')
  assert.equal(pairFit(first,{...second,instruction:'  '+second.instruction.replace(' ','  ')}),'ready')
  assert.equal(pairFit(first,{...second,samples:[]}),'samples')
  assert.equal(eligibleSpoons({...first,samples:[...first.samples,{a:26,b:26,y:0}]}),false)
  assert.equal(pairFit(first,{...second,samples:[{a:53,b:53,y:0},{a:52,b:52,y:-1}]}),'overlap')
})
test('distinct endpoints required, pooled success or attempting only one version cannot pass',()=>{
  assert.equal(switchScore(trial()).both,true)
  assert.equal(switchScore(trial([[54,54],[36,36]])).reverse,true)
  assert.equal(switchScore(trial([[36,36],[36,36]])).both,false)
  assert.equal(switchScore(trial([[36,36],null])).unsure,true)
  assert.equal(switchScore(trial([[34,38],[52,56]])).unsure,true)
  assert.equal(whichSpread(first.samples,first.samples,[36,36]),'both')
  assert.equal(whichSpread(first.samples,second.samples,[45,45]),'neither')
  assert.equal(whichSpread(first.samples,second.samples,[40,40]),'uncertain')
  assert.throws(()=>whichSpread(first.samples,second.samples,[22,56]))
})
test('every clear call for the example widths survives all endpoints of both measurement intervals',()=>{
  let calls=0
  for(let a=25;a<=65;a++)for(let d=-4;d<=4;d++){
    const b=a+d,u=1+Math.abs(d)/2
    const label=whichSpread(first.samples,second.samples,[a,b])
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=(a+b)/2+s*u
      if(label==='target'){calls++;assert.ok(Math.abs(x-36-t)<=4&&Math.abs(x-54-t)>4&&Math.abs(x-29-t)>4)}
      if(label==='other')assert.ok(Math.abs(x-54-t)<=4&&Math.abs(x-36-t)>4)
    }
  }
  assert.ok(calls>0)
})
test('old book has no write on load, then survives round addition, edit, redaction, reload and removal',()=>{
  const l={...first,id:'4812345612345678'}
  let bytes=JSON.stringify({v:1,history:[],lessons:[l]})
  let writes=0
  const host={getItem:()=>bytes,setItem:(_,v)=>{bytes=v;writes++}}
  const prev=loadBook(host)
  assert.equal(writes,0)
  assert.deepEqual(prev.rounds,[])
  const r=trial()
  r.entries[0].id=l.id
  const book=saveBook(host,{...prev,rounds:[r]})
  assert.equal(writes,1)
  assert.deepEqual(loadBook(host).rounds,[r])
  assert.throws(()=>saveBook(host,prev))
  const snapshot=bytes
  assert.throws(()=>saveBook(host,{...book,lessons:[]}))
  assert.equal(bytes,snapshot)
  const sent=transfer({...l,rounds:book.rounds})
  assert.doesNotMatch(sent,/rounds|widths|entries|began|ended/)
  const rest=saveBook(host,{...book,lessons:[],rounds:keepWithout(book.rounds,l.id)})
  assert.deepEqual(rest.rounds,[])
  assert.doesNotMatch(bytes,/4812345612345678|widths/)
})
test('delay uses the same IDs and samples, ignoring future and unmeasured rounds',()=>{
  const r=trial(),later=trial(undefined,605000000)
  const edited=structuredClone(r)
  edited.entries[0].targets[0].a+=1
  assert.equal(earlierRound(later,[edited]),null)
  assert.equal(earlierRound(r,[later]),null)
  assert.equal(earlierRound(later,[trial([null,null])]),null)
  later.entries.reverse()
  assert.equal(earlierRound(later,[r]),r)
  for(const modify of [
    x=>x.entries[1].id='other',x=>x.entries[0].widths=[30,0],
    x=>x.entries[1].targets=[],x=>x.entries[1].name='Hidden',x=>x.ended=0,
    x=>x.mode='unaided_promise',x=>x.changed=1,x=>x.entries[0].id=second.id
  ]){
    const row=structuredClone(r);modify(row)
    assert.throws(()=>checkedRound(row,ids))
  }
})
