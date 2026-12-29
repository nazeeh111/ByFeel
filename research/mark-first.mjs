// Paired mechanism check. See BEFORE.md. This cannot measure anchoring.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {glassVolume,lineFor,availableGoals,fittingGoals,checkedGlass,checkedPour,examineMark,limitLine,transferLine} from '../app/glass.mjs'
import {planQuestions,nextFromPlan} from '../app/questions.mjs'
import {checksForRule} from '../app/surprise.mjs'
const sources=['research/BEFORE.md','research/mark-first.mjs','app/glass.mjs','app/questions.mjs','app/surprise.mjs','app/glass-teach.mjs']
const digests=Object.fromEntries(sources.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]))
let state=944277
const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
const value=(a,b)=>a+(b-a)*rand()
const noise=()=>Array.from({length:12},rand).reduce((s,x)=>s+x,-6)
function vessel(empty,original){
  const h=Math.round(value(78,168)),t=Math.round(value(53,101))
  const b=Math.round(value(.72,1.08)*t),start=empty?0:Math.round(value(.08,.30)*h)
  const g={h,t,b,start}
  if(original)g.stop=Math.round(value(start+.22*h,.79*h))
  return checkedGlass(g,original)
}
function target(a,g,rule){
  const y=a.stop,s=a.start
  let answer
  if(rule==='capacityPart'){
    const volume=glassVolume(g,g.h)*glassVolume(a,y)/glassVolume(a,a.h)
    let lo=0,hi=g.h
    for(let j=0;j<38;j++){
      const m=(lo+hi)/2
      if(glassVolume(g,m)<volume)lo=m;else hi=m
    }
    answer=(hi+lo)/2
  }else if(rule==='availableHeight')answer=g.start+(g.h-g.start)*(y-s)/(a.h-s)
  else if(rule==='mixedRise')answer=(y*g.h/a.h+g.start+y-s)/2
  else if(rule==='mixedGap')answer=.75*(g.h+y-a.h)+.25*y*g.h/a.h
  else return lineFor(a,g,rule)
  return answer<g.start+5||answer>limitLine(g)?null:answer
}
function respond(a,g,rule,z){
  const truth=target(a,g,rule)
  if(truth===null)return null
  return {...g,stop:Math.min(limitLine(g),Math.max(g.start+5,Math.round(truth+z*g.h)))}
}
const outside=['capacityPart','availableHeight','mixedRise','mixedGap']
const report={scope:'Simulation. Every matching explanation assumed endorsed. No person, anchor effect or food quality measured.',digests,
  seed:state,draws:120,results:{}}
const stats=()=>({candidates:0,suggested:0,close:0,far:0,impossible:0,wrongButClose:0,mistakesPrevented:0,closeLost:0})
const policies=['noCheck','chosen4','uniform4','chosen8','uniform8']
const group=()=>({cases:0,reachable:0,initialRefusals:0,notUnique:0,noNewPicture:0,
  methods:Object.fromEntries(policies.map(k=>[k,stats()]))})
for(const pct of [0,2,5])report.results[pct]={inside:group(),outside:group()}
const glasses=Array.from({length:report.draws},(_,i)=>[vessel(i<30,true),vessel(i<30,false)])
for(const [a,to] of glasses){
  const plan=planQuestions(a)
  const cache=new Map()
  for(const rule of [...availableGoals(a),...outside]){
    const z=[noise(),noise(),noise()],u=rand()
    for(const pct of [0,2,5]){
      const out=report.results[pct][outside.includes(rule)?'outside':'inside']
      out.cases++
      const wanted=target(a,to,rule),answers=[]
      if(wanted!==null)out.reachable++
      let refused=false
      for(let j=0;j<2;j++){
        const g=nextFromPlan(plan,answers)
        if(!g)break
        const r=respond(a,g,rule,z[j]*pct/100)
        if(!r){refused=true;break}
        answers.push(r)
      }
      if(refused||!answers.length){out.initialRefusals++;continue}
      const live=fittingGoals(a,answers,plan.band)
      if(live.length!==1){out.notUnique++;continue}
      const key=JSON.stringify([live[0],answers.map(({h,b,t,start})=>[h,b,t,start])])
      if(!cache.has(key))cache.set(key,checksForRule(a,answers,live[0]))
      const pool=cache.get(key)
      if(!pool.length)out.noNewPicture++
      const selected={chosen:pool[0],uniform:pool[Math.floor(u*pool.length)]}
      const lesson={source:a,answers,band:plan.band,confirmed:live[0]}
      const action=transferLine(lesson,to)
      const canSuggest=action.y!==undefined
      const correct=canSuggest&&wanted!==null&&Math.abs(wanted-action.y)<=.05*to.h
      for(const method of policies){
        const m=out.methods[method]
        m.candidates++
        let allow=method==='noCheck'
        if(!allow&&pool.length){
          const {g}=selected[method.slice(0,-1)]
          const answer=respond(a,g,rule,z[2]*pct/100)
          if(answer){
            const band=Number(method.at(-1))
            allow=examineMark(a,live[0],answer,band).fits
            if(band===4){
              const data=checkedPour({source:a,answers,band:plan.band,check:{rule:live[0],answer},
                ...(allow?{confirmed:live[0],preview:g}:{unresolved:true})})
              const val=transferLine(data,to)
              assert.equal(val.y,allow?action.y:undefined)
            }
          }
        }
        if(!canSuggest)continue
        if(!allow){
          if(correct)m.closeLost++
          else m.mistakesPrevented++
          continue
        }
        m.suggested++
        if(wanted===null)m.impossible++
        else if(correct){
          m.close++
          if(live[0]!==rule)m.wrongButClose++
        }else m.far++
      }
    }
  }
}
for(const [pct,results]of Object.entries(report.results))for(const [who,r]of Object.entries(results)){
  const base=r.methods.noCheck
  assert.equal(base.candidates+r.notUnique+r.initialRefusals,r.cases)
  for(const [method,s]of Object.entries(r.methods)){
    assert.equal(s.suggested,s.close+s.far+s.impossible)
    assert.equal(s.close+s.closeLost,base.close)
    assert.equal(s.far+s.impossible+s.mistakesPrevented,base.far+base.impossible)
    console.log(pct,who,r.cases,r.reachable,method,s.suggested,s.close,s.far,s.impossible,s.wrongButClose,s.mistakesPrevented,s.closeLost)
  }
}
writeFileSync('reports/mark-first.json',JSON.stringify(report,null,2)+'\n')
