import test from 'node:test'
import assert from 'node:assert/strict'
import {limeGlass,checkedPour,lineFor,transferLine,examineMark} from '../app/glass.mjs'
import {planQuestions} from '../app/questions.mjs'
import {checkRule,anotherPour} from '../app/surprise.mjs'
import {openTransfer,transfer,examples,loadBook,saveBook} from '../app/book.mjs'
import {kitchenCard} from '../app/card.mjs'
const source=limeGlass,plan=planQuestions(source)
const answers=[{...plan.first,stop:86},{...plan.second(86),stop:28}]
const preview=checkRule(source,answers,'balance').g
const lesson={source,answers,band:plan.band,confirmed:'balance',preview}
const check=stop=>({rule:'balance',answer:{...preview,stop}})
test('an imagined check records the actual line and keeps older, explicitly approved previews readable',()=>{
  const approved={...lesson,check:check(57)}
  assert.deepEqual(checkedPour(approved),approved)
  assert.deepEqual(checkedPour(lesson),lesson)
  assert.equal(examineMark(source,'balance',check(54).answer).fits,true)
  assert.equal(examineMark(source,'balance',check(53).answer).fits,false)
  const newGlass=anotherPour(approved).g
  assert.equal(transferLine(approved,newGlass).y,lineFor(source,newGlass,'balance'))
  for(const patch of [{preview:undefined},{preview:{...preview,h:75}},{check:check(53)},{check:check(38)},
    {check:null},{check:{...check(57),score:1}},{check:{...check(57),rule:'layer'}},
    {check:{rule:'balance',answer:answers[1]}},{check:{rule:'balance',answer:{...preview,stop:57,ml:271}}}]){
    assert.throws(()=>checkedPour({...approved,...patch}))
  }
})
test('a failed prediction travels as an exception, gives no new instruction and survives a save over an older book',()=>{
  const older=structuredClone(examples[0])
  older.id='56ac'.repeat(5)
  older.moments[0].glass=lesson
  const before=JSON.stringify({v:1,lessons:[older],history:[]})
  let bytes=before
  const storage={getItem:()=>bytes,setItem:(_,s)=>{bytes=s}}
  const loaded=loadBook(storage)
  assert.equal(bytes,before)
  const mismatch={source,answers,band:plan.band,unresolved:true,check:check(38)}
  assert.throws(()=>checkedPour({...mismatch,unresolved:undefined}))
  assert.equal(transferLine(mismatch,preview).status,'open')
  assert.equal(anotherPour(mismatch),null)
  const newer=structuredClone(older)
  newer.id='ebcb'.repeat(5)
  newer.moments[0].glass=mismatch
  const stored=saveBook(storage,{...loaded,lessons:[...loaded.lessons,newer]})
  assert.deepEqual(stored.lessons[0].moments[0].glass,lesson)
  assert.deepEqual(stored.lessons[1].moments[0].glass,mismatch)
  const text=transfer(newer),card=kitchenCard(text)
  assert.deepEqual(openTransfer(text).moments[0].glass,mismatch)
  assert.match(card,/The maker marked 3.8 cm/)
  assert.match(card,/This idea missed the mark/)
  assert.doesNotMatch(card,/<script\b/i)
})
