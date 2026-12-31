import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readFour,makeFour,fourCups,cupLesson,fourFromText,fourRanks,fourPairs,distinctFour,sampleFour} from '../app/four.mjs'
import {contrastOrder,sharedContrast} from '../app/notice.mjs'
import {recheckContrast} from '../app/notice-check.mjs'
import {openTransfer,transfer,recipe} from '../app/book.mjs'

const replay=openTransfer(readFileSync('examples/Folding the corn.json','utf8')).moments[0].replay
const ids=[0,1,2,3]
const dense=ids.flatMap(a=>ids.flatMap(b=>ids.flatMap(c=>ids.map(d=>[a,b,c,d]))))
  .filter(row=>new Set(row).size===Math.max(...row)+1)
const permutations=dense.filter(r=>new Set(r).size===4)

test('choose the strongest shared contrast for every target and all 5,625 paired orders, including ties',()=>{
  let checks=0
  for(const one of dense)for(const two of dense)for(const target of ids){
    const rows=[one,two]
    // Calculate independent interval widths by removing the endpoints
    // then counting every possible intervening observation.
    function strength(j){
      return rows.map(row=>1+ids.filter(i=>(row[i]-row[target])*(row[i]-row[j])<0).length)
    }
    const selected=ids.filter(j=>rows.every(r=>r[j]!==r[target]))
    const score=j=>10*Math.min(...strength(j))+Math.max(...strength(j))
    selected.sort((a,b)=>score(b)-score(a)||a-b)
    const pairs=contrastOrder(rows,target)
    assert.deepEqual(pairs.map(q=>q.j),selected)
    const {first,second,trap,probe}=fourPairs({ranks:one,target},two)
    assert.deepEqual(first,pairs[0])
    assert.deepEqual(second,pairs[1])
    if(selected.length){
      const relation=j=>Math.sign((one[j]-one[target])*(two[j]-two[target]))
      const rival=selected.find(j=>relation(j)!==relation(selected[0]))
      assert.equal(trap?.j,rival)
      assert.equal(probe?.j,rival??selected[1])
      for(const pair of pairs){
        assert.deepEqual(pair.gaps,strength(pair.j))
        assert.deepEqual(pair.choices,rows.map(r=>r[pair.j]>r[target]?pair.j:target))
        assert.equal(pair.same,relation(pair.j)===1)
      }
    }
    checks++
  }
  assert.equal(checks,22500)
})

test('a tied, absent or changed judgment cannot confirm the pair',()=>{
  for(const p of permutations)for(const q of permutations){
    const rows=[p,q],rev=rows.map(r=>r.map(x=>-x))
    const {first}=sharedContrast(rows)
    const over=sharedContrast(rev).first
    assert.deepEqual([first.i,first.j],[over.i,over.j])
    assert.deepEqual(first.gaps,over.gaps)
    for(const a of [first.i,first.j,null])for(const b of [first.i,first.j,null]){
      const judged=recheckContrast(first,[a,b])
      assert.equal(judged.state,[a,b].includes(null)?'open':
        a===first.choices[0]&&b===first.choices[1]?'again':'changed')
      const solo=recheckContrast(first,[a,b],true)
      assert.deepEqual(solo,{state:b===null?'open':b===first.choices[1]?'observerAgain':'observerChanged'})
    }
  }
  assert.throws(()=>contrastOrder([ids,[1,1]]))
  assert.throws(()=>contrastOrder([ids,[1,2,3,NaN]]))
  assert.throws(()=>contrastOrder([ids,ids],4))
})

test('the four approved pictures travel alone and the original stays unchanged',()=>{
  const source=structuredClone(replay),original=sampleFour(source)
  const card=makeFour({...original,credited:true,by:'private',file:'private',extra:'private',observer:'private'})
  const data=JSON.stringify(card)
  assert.equal(data.includes('private'),false)
  assert.deepEqual(fourFromText(data),original)
  assert.deepEqual(source,replay)
  for(const [i,image] of replay.images.entries())assert.equal(data.includes(image),[1,4,9,10].includes(i))
  assert.equal(fourFromText('{"format":"by-feel/1"}'),null)
  for(const change of [{secret:'extra'},{credit:'partial'},{target:'2'},{ranks:[1,1,1,1]},
    {ranks:[0,0,0,2]},{labels:['a','b','A','B']},{task:'a\nb'},{sign:null},
    {pictures:original.pictures.with(1,original.pictures[0])},{pictures:original.pictures.with(1,'not a frame')},
    {water:[0,2,4,6]}])assert.throws(()=>readFour({...original,...change}))
})

test('rank groups, four shuffled cups and fresh labels preserve the actual conditions',()=>{
  assert.deepEqual(fourRanks([[3,2],[0],[1]]),[1,0,2,2])
  for(const bad of [[[3,1],[1,2]],[[0],[1]],[[3,0],[],[2,1]]])assert.throws(()=>fourRanks(bad))
  for(const order of permutations){
    const initial=fourCups(order),card=fourFromText(JSON.stringify(initial))
    assert.deepEqual(card.water,order.map(i=>i*2))
    assert.equal(card.pictures,undefined)
    assert.deepEqual(card.water.slice().sort(),[0,2,4,6])
    assert.equal(new Set(card.labels).size,4)
    for(const water of [[0,2,4,7],[0,2,4,6,8],[0,0,2,4],['0',2,4,6],{}])
      assert.throws(()=>readFour({...card,water}))
    assert.throws(()=>readFour({...card,labels:card.labels.slice().reverse()}))
  }
})

test('a first choice requires separate acceptance and keeps one real contrast in a normal lesson',()=>{
  for(const water of permutations){
    const card=fourCups(water)
    const reading={a:39,b:40,y:0,private:'do not copy'}
    const lesson=cupLesson(card,reading,{by:'Private',words:'A little resistance.'})
    assert.equal(lesson.instruction,recipe)
    assert.equal(cupLesson({...card,task:'My actual instruction.'},reading).instruction,'My actual instruction.')
    assert.deepEqual(lesson.samples,[{a:39,b:40,y:0}])
    const text=transfer(lesson)
    assert.doesNotMatch(text,/Private|do not copy|ranks|four-1|data:image|cup [ABCD]/i)
    const m=openTransfer(text).moments[0]
    assert.equal(m.cue,'A little resistance.')
    assert.ok(m.action.includes('accepted '+card.water[0]+' g'))
    const neighbor=Math.min(...card.water.slice(1).map(x=>Math.abs(x-card.water[0])))
    const values=m.adapt.match(/\d+ g/g).slice(0,2).map(x=>parseInt(x))
    assert.equal(values[1],card.water[0])
    assert.equal(values[0],card.water.slice(1).find(x=>Math.abs(x-card.water[0])===neighbor))
    for(const y of [-1,1,null,undefined])assert.throws(()=>cupLesson(card,{...reading,y}))
    assert.throws(()=>cupLesson(card,{a:11,b:78,y:0}))
  }
  assert.throws(()=>cupLesson(sampleFour(replay),{a:40,b:40,y:0}))
})
test('the marked frame stays, exact copies are excluded, and extra visual change can beat spacing',()=>{
  const {images}=replay
  const index=images.map((_,i)=>i)
  for(const i of index){
    const kept=distinctFour(images,i)
    assert.ok(kept.includes(i)&&kept.length===4)
    assert.deepEqual(distinctFour(images,i,index.map(k=>[k,k,k,k])),kept)
  }
  const rows=index.map(i=>[0,[1,4,9,10].includes(i)?5*(i+1):0,0])
  const proposed=distinctFour(images,9,rows)
  assert.ok(proposed.includes(9)&&proposed.includes(4)&&proposed.includes(1))
  const copies=images.map((_,i)=>images[i%3])
  assert.equal(distinctFour(copies,3),null)
  assert.throws(()=>distinctFour(images,12))
  assert.throws(()=>distinctFour(images,5,[[1,2]]))
})
