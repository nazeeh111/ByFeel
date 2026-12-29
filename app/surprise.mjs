// A confirmation should try a change the interview barely covered. Represent
// the geometry as four dimensionless contrasts. Discount directions already
// observed by a ridge covariance update, then choose high residual variance.
import {glassPool,glassDistance,availableGoals,lineTolerance,lineFor} from './glass.mjs'
function glassContrast(a,g){
  return [
    Math.log(g.h/a.h)/.42,
    Math.log((g.b*g.t)/(a.b*a.t))/.62,
    Math.log((g.t/g.b)/(a.t/a.b))/.24,
    (g.start/g.h-a.start/a.h)/.14
  ]
}
const innerProduct=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0)
function residualSize(a,seen){
  let covariance=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>Number(i===j)))
  const product=v=>covariance.map(row=>innerProduct(row,v))
  for(const q of seen){
    const v=glassContrast(a,q),p=product(v),scale=.22+innerProduct(v,p)
    covariance=covariance.map((row,i)=>row.map((x,j)=>x-p[i]*p[j]/scale))
  }
  return g=>{
    const v=glassContrast(a,g)
    return Math.sqrt(Math.max(0,innerProduct(v,product(v))))
  }
}

export function checksForRule(a,seen,rule){
  const novelty=residualSize(a,seen)
  return glassPool(a).filter(({g,levels})=>levels[rule]!==null&&glassDistance(g,a)>.28&&
    seen.every(q=>glassDistance(g,q)>.28)).map(option=>{
      const {g,levels}=option
      const score=novelty(g)
      return {g,y:levels[rule],score,levels}
    }).sort((l,r)=>r.score-l.score)
}
export function checkRule(a,answers,rule){
  return checksForRule(a,answers,rule)[0]??null
}

// Use the student's last choice as a clue to a possible shortcut. The next
// problem should separate that shortcut from the maker's rule. The student is
// not labeled or diagnosed, and no trial data is kept.
export function anotherPour(data,attempts=[]){
  const a=data.source,goal=data.confirmed
  if(!goal)return null
  const seen=[...data.answers,...(data.preview?[data.preview]:[]),...attempts]
  const pool=checksForRule(a,seen,goal)
  const last=attempts.at(-1)
  const rivals=availableGoals(a).filter(r=>r!==goal)
  let rival=null,near=Infinity
  if(last&&Math.abs(last.stop-lineFor(a,last,goal))>lineTolerance(last)){
    for(const r of rivals){
      const y=lineFor(a,last,r)
      if(y===null)continue
      if(Math.abs(y-last.stop)<near){rival=r;near=Math.abs(y-last.stop)}
    }
    if(near>.08*last.h)rival=null
  }
  let winner=null
  for(const {g,y,levels,score} of pool){
    const separation=r=>levels[r]===null?0:Math.min(1,Math.abs(y-levels[r])/(.18*g.h))
    const contrast=rivals.reduce((s,r)=>s+separation(r),0)/rivals.length
    const value=.25*score+contrast+(rival?3*separation(rival):0)
    if(!winner||value>winner.value)winner={g,y,value,rival}
  }
  return winner
}
