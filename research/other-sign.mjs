// Score only aggregate counts. The app never receives the panel data.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {signPlan,signRules,signResult} from './signs.mjs'

const panel=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','research/chocolates.py'],{encoding:'utf8'}))
const cues=['Crunchy','Melting','Sticky','Granular'],all=[0,1,2,3,4,5]
const pairs=ids=>ids.flatMap((i,j)=>ids.slice(j+1).map(k=>[i,k]))
const splits=pairs(all).map(test=>({train:all.filter(i=>!test.includes(i)),test}))
assert.equal(panel.length,29)
const point=(row,[i,j])=>Math.sign(row[i]-row[j])

// A cheaper competitor. Use one strong pair of each kind.
function two(orders){
  const ranked=orders.map(list=>{
    const sorted=[...new Set(list)].sort((a,b)=>a-b)
    return list.map(x=>sorted.indexOf(x))
  })
  const options=pairs([0,1,2,3]).map(([i,j])=>{
    const gap=ranked.map(row=>row[i]-row[j])
    return {i,j,sign:gap.map(Math.sign),span:Math.min(...gap.map(Math.abs))}
  }).filter(q=>q.span).sort((a,b)=>b.span-a.span)
  const qs=[true,false].map(same=>options.find(q=>(q.sign[0]===q.sign[1])===same))
  return qs.every(Boolean)?qs:null
}

function tally(){
  return {correct:0,wrong:0,bothTied:0,referenceTied:0,signTied:0,noRule:0}
}
function add(cell,prediction,truth){
  const key=prediction===null?'noRule':!prediction&&!truth?'bothTied':!prediction?'signTied':
    !truth?'referenceTied':prediction===truth?'correct':'wrong'
  cell[key]++
}
function finish(cell){
  const n=Object.values(cell).reduce((a,b)=>a+b,0)
  const calls=cell.correct+cell.wrong+cell.referenceTied
  const net=cell.correct-cell.wrong
  return {...cell,cases:n,calls,netPerCase:n?net/n:null,netPerCall:calls?net/calls:null}
}
function cells(){return {four:tally(),two:tally(),lessFirst:tally(),sameSign:tally()}}
function summarize(group){return Object.fromEntries(Object.entries(group).map(([k,c])=>[k,finish(c)]))}

function replay(target,signs,select=false){
  const methods=cells(),matched=cells()
  const counts={cases:0,noDesign:0,tiedReply:0,conflict:0,rule:0}
  const repeat={fourAgain:0,correct:0,wrong:0,tie:0}
  const rules=[{higher:0,lower:0},{higher:0,lower:0}]
  for(const learner of panel){
    const orders=signs.map(k=>learner[0][k])
    const search=select?signPlan(orders):null
    const picked=search?[...new Set(search.flatMap(q=>[q.i,q.j]))].sort((a,b)=>a-b):[]
    const choice={train:picked,test:all.filter(i=>!picked.includes(i))}
    for(const {train,test} of select?[choice]:splits){
      if(select&&!search){counts.cases+=28;counts.noDesign+=28;continue}
      assert.equal(train.length,4)
      assert.equal(test.length,2)
      const narrow=orders.map(row=>train.map(i=>row[i]))
      // Preserve the full-rank choices in the selection check.
      const qs=select?search.map(q=>({...q,i:train.indexOf(q.i),j:train.indexOf(q.j)})):signPlan(narrow)
      const cheap=two(narrow)
      for(const maker of panel)if(maker!==learner){
        counts.cases++
        const asks=questions=>questions.map(({i,j})=>{
          const a=maker[0][target][train[i]],b=maker[0][target][train[j]]
          return a===b?null:a>b?i:j
        })
        const predict=r=>r?point(learner[1][signs[r.axis]],test)*r.direction:null
        const truth=point(maker[1][target],test)
        const candidates=cheap?signRules(cheap,asks(cheap)):[]
        const prediction={four:null,two:predict(candidates[0]),lessFirst:-point(learner[1][signs[0]],test),
          sameSign:point(learner[1][target],test)}
        if(!qs)counts.noDesign++
        else{
          const answers=asks(qs)
          const result=signResult(qs,answers)
          if(answers.includes(null))counts.tiedReply++
          else if(result.state!=='possible')counts.conflict++
          else{
            counts.rule++
            rules[result.axis][result.direction===1?'higher':'lower']++
            prediction.four=predict(result)
            const next=learner[1][signs[result.axis]]
            let ok=true
            for(const {i,j} of qs){
              const pair=[train[i],train[j]]
              const v=point(next,pair)*result.direction*point(maker[1][target],pair)
              repeat[v>0?'correct':v<0?'wrong':'tie']++
              if(v!==1)ok=false
            }
            repeat.fourAgain+=+ok
          }
        }
        for(const [key,guess] of Object.entries(prediction)){
          add(methods[key],guess,truth)
          if(prediction.four)add(matched[key],guess,truth)
        }
      }
    }
  }
  assert.equal(counts.cases,29*28*(select?1:15))
  assert.equal(counts.cases,counts.rule+counts.conflict+counts.tiedReply+counts.noDesign)
  assert.equal(counts.rule*4,repeat.correct+repeat.wrong+repeat.tie)
  const result={target,signs,counts,rules,repeat,all:summarize(methods),matched:summarize(matched)}
  if(select){
    // No unasked pair exists for an unsuccessful selector.
    result.selectionMisses=counts.noDesign
    result.netPerAvailableCase=(methods.four.correct-methods.four.wrong)/counts.cases
  }
  assert.equal(result.matched.four.cases,result.all.four.calls)
  return result
}

const runs=cues.flatMap(target=>pairs(cues.filter(k=>k!==target)).map(signs=>replay(target,signs)))
const primary=runs.find(r=>r.target==='Melting'&&r.signs.join()==='Crunchy,Sticky')
const selection=replay(primary.target,primary.signs,true)
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const files=['research/signs.mjs','research/chocolates.py','research/cream.py','research/other-sign.mjs','research/OTHER-SIGN-PLAN.md']
const results={scope:'Comparisons derived from repeated chocolate ratings. Overlapping ordered pairs. No BY FEEL participants or learning outcomes.',
  hashes:Object.fromEntries(files.map(f=>[f,digest(f)])),primary,selection,other:runs.filter(r=>r!==primary)}
if(process.argv.includes('--check'))assert.deepEqual(results,JSON.parse(readFileSync('reports/other-sign.json')))
else writeFileSync(new URL('../work/cues/current.json',import.meta.url),JSON.stringify(results,null,2)+'\n')
console.log(JSON.stringify({primary:primary.counts,repeat:primary.repeat,selection:selection.counts}))
console.table(runs.map(({target,signs,counts,all})=>({target,signs:signs.join(' '),eligible:counts.cases-counts.noDesign,
  rules:counts.rule,correct:all.four.correct,wrong:all.four.wrong,referenceTied:all.four.referenceTied})))
