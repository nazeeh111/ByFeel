// Record the exact branching table used on the device, including refusal.
// Include possible slider stops, not just ideal simulated choices.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {planQuestions} from '../app/questions.mjs'
import {limeGlass,fittingGoals,limitLine} from '../app/glass.mjs'
const sources=[limeGlass]
for(const h of [62,109,173,218])for(const t of [44,76,115]){
  for(const taper of [.75,1,1.22])for(const startPart of [0,.1,.25])for(const endPart of [.47,.73])
    sources.push({h,t,b:Math.round(t*taper),start:Math.round(h*startPart),stop:Math.round(h*endPart)})
}
const plans=[]
for(const a of sources){
  const p=planQuestions(a),q=p.first,branches=[]
  if(q)for(let stop=q.start+5;stop<=limitLine(q);stop++){
    const live=fittingGoals(a,[{...q,stop}],p.band)
    const second=p.second(stop)
    const key=JSON.stringify({live,second})
    if(branches.length&&branches.at(-1).key===key)branches.at(-1).hi=stop
    else branches.push({lo:stop,hi:stop,live,second,key})
  }
  for(const branch of branches){
    const {lo,live,second}=branch
    if(!second||!live.length||!p.separated)continue
    const final=Object.fromEntries(live.map(r=>[r,[]]))
    for(let stop=second.start+5;stop<=limitLine(second);stop++){
      const matches=fittingGoals(a,[{...q,stop:lo},{...second,stop}],p.band)
      if(matches.length>1)throw Error('Non-unique second answer')
      if(matches.length)final[matches[0]].push(stop)
    }
    for(const k of live){
      const range=final[k]
      if(!range.length||range.at(-1)-range[0]+1!==range.length)throw Error('Missing second answers')
      final[k]=[range[0],range.at(-1)]
    }
    branch.final=final
  }
  plans.push({a,first:q,band:p.band,separated:p.separated,branches:branches.map(({key,...rest})=>rest)})
}
const digests=Object.fromEntries(['glass','questions'].map(k=>[k,createHash('sha256').update(readFileSync('app/'+k+'.mjs')).digest('hex')]))
writeFileSync('work/question-tables.json',JSON.stringify({digests,plans})+'\n')
console.log('designs',plans.length,'separated',plans.filter(p=>p.separated).length)
