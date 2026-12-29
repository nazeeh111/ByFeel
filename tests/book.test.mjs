import test from 'node:test'
import assert from 'node:assert/strict'
import {transfer,openTransfer,examples,loadBook,saveBook,eraseBook,readings} from '../app/book.mjs'
const id='4421c761-a053-404b-b962-593daa78ce00'
const recorded={...examples[0],id,example:false,by:'Secret name',history:['private'],file:'phone-film.mov'}
test('only approved fields travel',()=>{
  const json=transfer(recorded)
  assert.doesNotMatch(json,/Secret name|private|phone-film|4421c761/)
  assert.equal(openTransfer(json).by,'')
  assert.equal(openTransfer(transfer(recorded,{author:true})).by,recorded.by)
  assert.equal(readings(openTransfer(json))[1].x,36)
})
test('unsafe, malformed or newer inputs fail closed before storage',()=>{
  for(const edits of [{by:{}},{title:''},{samples:[{a:20,b:-3,y:0}]},{kind:'open'},{file:'x'},
    {moments:[{...recorded.moments[0],stills:['https://example.org']}]},
    {moments:[{...recorded.moments[0],sense:'constructor'}]}]){
    const p=JSON.parse(transfer(recorded));Object.assign(p.lesson,edits)
    assert.throws(()=>openTransfer(JSON.stringify(p)))
  }
  assert.throws(()=>openTransfer(JSON.stringify({format:'by-feel/2',lesson:{}})))
  assert.throws(()=>openTransfer('null'))
  assert.throws(()=>openTransfer('x'.repeat(4500001)))
})
test('book readback, stale edits, corrupt storage and deletion',()=>{
  let snapshot=null
  const storage={getItem:()=>snapshot,setItem:(_,v)=>{snapshot=v},removeItem:()=>{snapshot=null}}
  const book=loadBook(storage), lesson={...openTransfer(transfer(recorded)),id}
  const saved=saveBook(storage,{...book,lessons:[lesson]})
  assert.deepEqual(loadBook(storage).lessons,[lesson])
  assert.throws(()=>saveBook(storage,book))
  assert.throws(()=>eraseBook(storage,null))
  assert.equal(eraseBook(storage,saved.snapshot).snapshot,null)
  snapshot='old version'
  assert.throws(()=>loadBook(storage))
  assert.throws(()=>saveBook(storage,book))
  assert.equal(snapshot,'old version')
})
