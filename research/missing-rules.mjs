// Deliberate misspecification. A close level need not mean the right reason.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {glassVolume,limitLine,fittingGoals,transferLine} from '../app/glass.mjs'
import {checksForRule} from '../app/surprise.mjs'
import {planQuestions,nextFromPlan} from '../app/questions.mjs'
const fresh=process.argv.includes('--fresh')
let seed=fresh?967225:414002
const r=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const integer=(a,b)=>Math.round(a+(b-a)*r())
function vessel(){
  const h=integer(78,166),t=integer(52,98),b=Math.round(t*(.62+.61*r()))
  return {h,b,t,start:integer(.09*h,.28*h)}
}
function depth(g,ml){
  if(ml<0||ml>glassVolume(g,g.h))return null
  let lo=0,hi=g.h
  for(let k=0;k<30;k++){
    const m=(lo+hi)/2
    if(ml>glassVolume(g,m))lo=m;else hi=m
  }
  return (lo+hi)/2
}
const actual={
  absoluteHeight:a=>a.stop,
  volumeFraction:(a,g)=>depth(g,glassVolume(g,g.h)*glassVolume(a,a.stop)/glassVolume(a,a.h)),
  unfilledVolume:(a,g)=>depth(g,glassVolume(g,g.h)-(glassVolume(a,a.h)-glassVolume(a,a.stop))),
  compromise:(a,g)=>.5*(g.start+a.stop-a.start+a.stop*g.h/a.h)
}
function stopFor(f,a,g){
  const y=f(a,g)
  return y===null||y<g.start+5||y>limitLine(g)?null:y
}
if(fresh){
  // New, deliberately non-candidate rules. No probe was chosen using their answers.
  for(const k of Object.keys(actual))delete actual[k]
  const depthFromBottom=(a,g)=>a.stop
  const fraction=(a,g)=>a.stop*g.h/a.h
  const fixedGap=(a,g)=>g.h+a.stop-a.h
  const layer=(a,g)=>g.start+a.stop-a.start
  const fixedAmount=(a,g)=>depth(g,glassVolume(g,g.start)+glassVolume(a,a.stop)-glassVolume(a,a.start))
  const blend=(one,two)=>(a,g)=>{
    const y=one(a,g),z=two(a,g)
    return y===null||z===null?null:.73*y+.27*z
  }
  Object.assign(actual,{mostlyHeight:blend(fraction,depthFromBottom),mostlySpace:blend(fixedGap,layer),
    mostlyLayer:blend(layer,fraction),mostlyAmount:blend(fixedAmount,fraction)})
}
const previews={4:{trials:0,caught:0,randomExpected:0},8:{trials:0,caught:0,randomExpected:0}}
const counts=()=>({cases:0,probeDidNotFit:0,noProbe:0,noMatch:0,anyMatch:0,singleMatch:0,canTransfer:0,proposals:0,actionClose:0,actionMiss:0,proposalForImpossible:0})
const rows=Object.fromEntries(Object.keys(actual).map(name=>[name,counts()]))
for(let k=0;k<110;k++){
  const a=vessel()
  a.stop=integer(a.start+.22*a.h,.79*a.h)
  const policy=planQuestions(a),g=vessel()
  for(const [name,f] of Object.entries(actual)){
    const stat=rows[name]
    stat.cases++
    const truth=stopFor(f,a,g)
    if(truth!==null)stat.canTransfer++
    const answers=[]
    let declined=false
    for(let i=0;i<2;i++){
      const question=nextFromPlan(policy,answers)
      if(!question)break
      const y=stopFor(f,a,question)
      if(y===null){declined=true;break}
      answers.push({...question,stop:Math.round(y)})
    }
    if(declined){stat.probeDidNotFit++;continue}
    if(!answers.length){stat.noProbe++;continue}
    const fit=fittingGoals(a,answers,policy.band)
    if(!fit.length){stat.noMatch++;continue}
    stat.anyMatch++
    if(fit.length===1){
      stat.singleMatch++
      const options=checksForRule(a,answers,fit[0])
      if(options.length)for(const [band,out] of Object.entries(previews)){
        const caught=({g:v,y})=>{
          const z=stopFor(f,a,v)
          return Number(z===null||Math.abs(y-z)>Math.max(3,+band*v.h/100))
        }
        out.trials++
        out.caught+=caught(options[0])
        out.randomExpected+=options.reduce((s,v)=>s+caught(v),0)/options.length
      }
    }
    const result=transferLine({source:a,answers,band:policy.band},g)
    if(result.y===undefined)continue
    stat.proposals++
    if(truth===null)stat.proposalForImpossible++
    else if(Math.abs(result.y-truth)<=g.h*.05)stat.actionClose++
    else stat.actionMiss++
  }
}
const total=counts()
for(const s of Object.values(rows))for(const k of Object.keys(total))total[k]+=s[k]
const digests=Object.fromEntries(['glass','questions','surprise'].map(k=>[k,createHash('sha256').update(readFileSync('app/'+k+'.mjs')).digest('hex')]))
console.log(total,previews)
writeFileSync(fresh?'reports/mixed-rules.json':'reports/missing-rules.json',JSON.stringify({digests,previews,notes:'Assumption stress test. Four synthetic intentions absent from the candidate set. Proposals are what would happen if the system acted on model agreement before a maker confirmed. Every match has the wrong generative reason by design.',rows,total},null,2)+'\n')
