import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {questionFromText,newQuestion,returnNext,returnCatalog,readQuestion,compareReturn} from '../app/return.mjs'
import {feedbackAt,visibleDifference,messageNumber,messageRecord} from '../app/complete.mjs'
const {images}=JSON.parse(readFileSync('examples/Folding the corn.json','utf8')).lesson.moments[0].replay
const q=newQuestion(images,'Turn the scoop back into the corn.',true)
const seq=n=>Array.from({length:n},(_,i)=>i)
function simulate(labels,shape='once',complete=false){
  const answers=[],extra=[]
  let i
  while((i=returnNext(labels.length,answers))!==null)answers.push([i,labels[i]])
  if(complete)for(const j of seq(labels.length))if(!answers.some(([k])=>k===j))extra.push([j,labels[j]])
  return {answers,shape,extra}
}
const change=(a,b,n=12)=>seq(n).map(j=>j<a?-1:j<b?0:1)
test('a question has only the approved action and the distinct silent images plus any required credit',()=>{
  const unmarked=newQuestion([...images.slice(0,3),...images.slice(2,11)],' Lift. ')
  assert.deepEqual(unmarked,{format:'by-feel/question-1',move:'Lift.',images:images.slice(0,11)})
  assert.deepEqual(questionFromText(JSON.stringify(q)),q)
  assert.ok(q.credit.includes('Apache'))
  assert.equal(questionFromText('{"format":"by-feel/1"}'),null)
  assert.equal(questionFromText('<p>Only read as a file</p>'),null)
  for(const patch of [{mark:4},{move:' '},{move:'x'.repeat(141)},{by:'me'},{sound:'a'},{images:[]},
    {images:images.slice(0,3)},{credit:'Other'},{format:'by-feel/question-2'},{images:[...images,images[0]]},
    {images:[images[0],images[0],...images.slice(2)]},{images:['https://example.invalid',...images.slice(1)]}]){
    assert.throws(()=>readQuestion({...q,...patch}))
  }
})
test('the format 1 codebook and every question path agree for all supported strip sizes',()=>{
  const report=JSON.parse(readFileSync('reports/return.json','utf8'))
  for(const {n,catalog,max,paths} of report.table){
    const actual=returnCatalog(n)
    assert.equal(createHash('sha256').update(JSON.stringify(actual)).digest('hex'),catalog)
    assert.equal(actual.length,paths)
    assert.ok(paths*3<1000&&max<=7)
    for(const a of actual){
      const prefix=[]
      for(const [i,v] of a){
        assert.equal(i,returnNext(n,prefix))
        assert.ok(!prefix.some(([j])=>j===i))
        prefix.push([i,v])
      }
      assert.equal(returnNext(n,prefix),null)
    }
  }
  assert.equal(returnCatalog(12).length,235)
})
test('every possible choice is directly quoted or cautiously inferred on ordered pictures',()=>{
  for(let n=4;n<=12;n++)for(let a=0;a<=n;a++)for(let b=a;b<=n;b++){
    const values=change(a,b,n)
    const r=simulate(values)
    for(const j of seq(n)){
      const {direct,robust,accepted}=compareReturn(n,j,r)
      if(direct!==undefined)assert.equal(direct,values[j])
      if(robust!==undefined)assert.equal(robust,values[j])
      assert.ok(accepted.every(k=>values[k]===0))
      assert.equal(accepted.length>0,a!==b)
      for(const shape of ['again','unsure'])assert.equal(compareReturn(n,j,{...r,shape}).robust,undefined)
    }
  }
})
test('sample reply preserves all prompts, including a leading zero and a refusal',async()=>{
  const a=simulate(change(5,8)),b=simulate(change(7,10))
  assert.equal(await messageNumber(q,a),'267 561 918')
  assert.equal(await messageNumber(q,b),'096 503 203')
  assert.deepEqual(await messageRecord(q,'096-503-203'),b)
  for(const r of [a,b,simulate(seq(12).map(()=>null),'unsure'),simulate(change(0,12),'again',true)]){
    const code=await messageNumber(q,r)
    assert.equal(code.replaceAll(' ','').length,r.extra.length?14:9)
    assert.deepEqual(await messageRecord(q,code),r)
    await assert.rejects(messageRecord({...q,move:'Another question'},code))
    await assert.rejects(messageRecord({...q,images:images.slice().reverse()},code))
    await assert.rejects(messageRecord(q,code.replace(/\d$/,v=>String((+v+1)%10))))
  }
  for(const wrong of ['','-','123','267 561 918 0','999 999 999','1234 5678 900 000','@12345678',null])await assert.rejects(messageRecord(q,wrong))
  await assert.rejects(messageNumber(q,{...a,answers:a.answers.slice(1)}))
})
test('a maker who judges the rest can give a direct response on any picture including unobservable changes',async()=>{
  for(let n=4;n<=12;n++){
    const question=newQuestion(images.slice(0,n),'Lift.')
    for(const shape of ['once','again','unsure'])for(let shift=0;shift<4;shift++){
      const labels=seq(n).map(i=>[-1,1,0,null][(i+shift)%4])
      const r=simulate(labels,shape,true)
      const code=await messageNumber(question,r)
      const restored=await messageRecord(question,code)
      assert.deepEqual(restored,r)
      for(const [i,v] of labels.entries())assert.equal(feedbackAt(n,i,restored).direct,v)
    }
  }
  const a=simulate(change(5,8),'once',true),b=simulate(change(7,10))
  assert.deepEqual(visibleDifference(12,a,b,8),[8,1,0])
  assert.deepEqual(visibleDifference(12,a,b),[5,0,-1])
  assert.equal(visibleDifference(12,a,a),undefined)
  assert.equal(visibleDifference(12,b,simulate(seq(12).map(()=>null))),undefined)
  assert.throws(()=>feedbackAt(12,0,{...a,extra:a.extra.slice(1)}))
  assert.throws(()=>feedbackAt(12,12,a))
})
