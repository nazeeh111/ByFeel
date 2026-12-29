// A return to the maker. Exhaust every ordered interval and perturbation.
// Stress the inference on previously examined, often unordered real responses.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {returnNext,returnCatalog,compareReturn} from '../app/return.mjs'
const seq=n=>Array.from({length:n},(_,i)=>i)
const sha=s=>createHash('sha256').update(s).digest('hex')
const paths=['research/RETURN.md','research/return-test.mjs','app/return.mjs','app/window.mjs','app/window-table.mjs','work/cream.json']
const digests=Object.fromEntries(paths.map(p=>[p,sha(readFileSync(p))]))
function interview(labels,slip=-1,value=null){
  const answers=[]
  while(true){
    const at=returnNext(labels.length,answers)
    if(at===null)return answers
    assert.ok(answers.length<7&&answers.every(([i])=>at!==i))
    answers.push([at,answers.length===slip?value:labels[at]])
  }
}
// Construct a second, explicit hypothesis list without the app's helpers.
function score(totals,labels,answers,ordered){
  const n=labels.length,candidates=[]
  for(let l=0;l<=n;l++)for(let r=l;r<=n;r++){
    const guess=seq(n).map(x=>x<l?-1:x<r?0:1)
    const errors=answers.filter(([j,y])=>guess[j]!==y).length
    if(errors<=1)candidates.push({errors,guess})
  }
  assert.ok(!ordered||candidates.some(w=>w.guess.every((v,i)=>v===labels[i])))
  const clean=candidates.filter(w=>!w.errors)
  assert.ok(clean.length<=1)
  const add=(k,v=1)=>{totals[k]=(totals[k]||0)+Number(v)}
  add('interviews')
  add('questions',answers.length)
  add('detectedConflict',!clean.length)
  for(const j of seq(n)){
    const actual=labels[j]
    const {direct,robust}=compareReturn(n,j,{answers,shape:'once'})
    add('choices')
    const safe=!!clean.length&&candidates.every(w=>w.guess[j]===clean[0].guess[j])
    assert.equal(robust,safe?clean[0].guess[j]:undefined)
    add('stable',safe)
    add('stableErrors',safe&&robust!==actual)
    if(ordered&&safe)assert.equal(robust,actual)
    if(direct!==undefined){
      add('direct')
      add('directErrors',direct!==actual)
    }else{
      add('notAsked')
      add('naive',!!clean.length)
      add('naiveErrors',!!clean.length&&clean[0].guess[j]!==actual)
      add('inferred',safe)
      add('inferredErrors',safe&&robust!==actual)
      add('abstain',!safe)
    }
  }
}
const table=[]
for(let n=4;n<=12;n++){
  const paths=returnCatalog(n)
  const size=paths.length
  assert.equal(new Set(paths.map(a=>JSON.stringify(a))).size,size)
  const record={n,paths:size,replies:size*3,max:Math.max(...paths.map(r=>r.length)),catalog:sha(JSON.stringify(paths)),clean:{},mistakes:{}}
  for(let l=0;l<=n;l++)for(let r=l;r<=n;r++){
    const labels=seq(n).map(i=>i<l?-1:i<r?0:1)
    const answers=interview(labels)
    score(record.clean,labels,answers,true)
    for(const [k,[,y]] of answers.entries())for(const alternative of [-1,0,1])if(alternative!==y){
      score(record.mistakes,labels,interview(labels,k,alternative),true)
    }
  }
  assert.equal(record.mistakes.interviews,record.clean.questions*2)
  assert.equal(record.mistakes.directErrors,record.mistakes.interviews)
  assert.equal(record.clean.naiveErrors,0)
  assert.equal(record.clean.detectedConflict,0)
  table.push(record)
}
const rows=JSON.parse(readFileSync('work/cream.json','utf8'))
const people=[...new Set(rows.map(x=>x.juge))]
const foods=[...new Set(rows.map(x=>x.produit))].sort()
const panel=people.map(p=>foods.map(f=>rows.find(x=>x.juge===p&&x.produit===f)))
const attrs=Object.keys(rows[0]).filter(k=>k.startsWith('id_')).map(s=>s.slice(3))
assert.deepEqual([people.length,foods.length,attrs.length],[86,9,13])
const sensory={all:{},ordered:{}}
for(const attr of attrs)for(const [index,person] of panel.entries()){
  const others=panel.filter((_,j)=>index!==j)
  const means=foods.map((_,i)=>others.reduce((s,other)=>s+other[i][attr],0)/others.length)
  const order=seq(9).sort((i,j)=>means[i]-means[j]||i-j)
  const labels=order.map(i=>{
    const diff=person[i][attr]-person[i]['id_'+attr]
    return Math.abs(diff)<=1?0:Math.sign(diff)
  })
  const ordered=labels.every((v,i)=>!i||labels[i-1]<=v)
  const answers=interview(labels)
  score(sensory.all,labels,answers,ordered)
  if(ordered)score(sensory.ordered,labels,answers,true)
}
const result={scope:'All single-window hypotheses, one changed tap and a retrospective preference replay. No BY FEEL learners.',digests,table,sensory}
writeFileSync('reports/return.json',JSON.stringify(result,null,2)+'\n')
console.log(table.at(-1),sensory)
