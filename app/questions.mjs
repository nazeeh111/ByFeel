// Construct a two-picture interview that tolerates bounded line placement
// error. Check all feasible first answers, including those between drawings.
// This guarantee concerns the finite model only. A real person can follow a
// different rule, change their mind or make a larger error.
import {availableGoals,glassCandidates,glassPool,glassDistance,lineTolerance,fittingGoals,limitLine} from './glass.mjs'

function stillPossible(option,goals,stop,band){
  const tolerance=lineTolerance(option.g,band)
  return goals.filter(r=>option.levels[r]!==null&&Math.abs(option.levels[r]-stop)<=tolerance)
}
function splitAll(option,live,band){
  const space=2*lineTolerance(option.g,band)
  for(let i=0;i<live.length;i++){
    const here=option.levels[live[i]]
    if(here===null)return false
    for(let j=0;j<i;j++)if(Math.abs(here-option.levels[live[j]])<=space+.002)return false
  }
  return true
}
function possibleGroups(option,goals,band){
  const groups=new Map()
  for(let stop=option.g.start+5;stop<=limitLine(option.g);stop++){
    const possible=stillPossible(option,goals,stop,band)
    if(possible.length>=2)groups.set(possible.join(),possible)
  }
  return [...groups.values()].sort((a,b)=>b.length-a.length)
}

export function planQuestions(a){
  const pool=glassPool(a),all=availableGoals(a)
  const ordered=new Map()
  const preferred=live=>{
    const k=live.join()
    if(!ordered.has(k))ordered.set(k,glassCandidates(a,[],live,pool))
    return ordered.get(k)
  }
  const firsts=preferred(all)
  if(!firsts.length)return {first:null,band:4,separated:false,second:()=>null}
  const legal=new Map()
  const separate=(live,band)=>{
    const k=band+' '+live.join()
    if(!legal.has(k))legal.set(k,preferred(live).filter(v=>splitAll(v,live,band)))
    return legal.get(k)
  }
  const second=(q,live,band,favorite)=>{
    const eligible=v=>splitAll(v,live,band)&&glassDistance(v.g,q)>=.28
    // Favor a second, independent check against plausible alternatives.
    // It may replace the default question only if it still separates every
    // pair consistent with the broader tolerance.
    if(favorite?.length===1){
      const prior=preferred(favorite).find(v=>glassDistance(v.g,q)>=.28)
      if(prior&&eligible(prior))return prior
    }
    return separate(live,band).find(v=>glassDistance(v.g,q)>=.28)
  }
  for(const band of [8,6,4]){
    for(const option of firsts){
      const groups=possibleGroups(option,all,band)
      if(!groups.every(live=>second(option.g,live,band)))continue
      return {first:option.g,band,separated:true,
        second:stop=>{
          const live=stillPossible(option,all,stop,band)
          if(!live.length)return null
          return second(option.g,live,band,stillPossible(option,all,stop,4))?.g??null
        }}
    }
  }
  // No complete separation at even the narrowest band in this pool. Ask
  // for a helpful contrast without assuming that the result is unique.
  const q=firsts[0].g
  return {first:q,band:4,separated:false,second:stop=>{
    const answer={...q,stop}
    return glassCandidates(a,[answer],fittingGoals(a,[answer]),pool)[0]?.g??null
  }}
}

export function nextFromPlan(plan,answers){
  return !answers.length?plan.first:answers.length===1?plan.second(answers[0].stop):null
}
