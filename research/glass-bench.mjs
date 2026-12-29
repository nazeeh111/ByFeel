// Synthetic design stress test, never a study of human behavior.
// Compare policies on the same independently generated source, recipient,
// generating law and noise draw. Random probes use the same feasible space.
import {writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {planQuestions} from '../app/questions.mjs'
import {lineFor,glassPool,glassCandidates,availableGoals,transferLine,limitLine} from '../app/glass.mjs'
let state=402281
function uniform(){
  state=Math.imul(1664525,state)+1013904223>>>0
  return state/4294967296
}
const pick=(x,y)=>Math.round(x+(y-x)*uniform())
const noise=()=>Array.from({length:12},uniform).reduce((s,x)=>s+x,-6)
function randomGlass(empty){
  const h=pick(78,168),t=pick(53,101),b=Math.round(t*(.72+.36*uniform()))
  return {h,t,b,start:empty?0:pick(Math.ceil(h*.08),Math.floor(h*.30))}
}
const perGroup={},counts={}
function score(key,action,truth,g){
  const r=perGroup[key]??={cases:0,canFit:0,offered:0,hits:0,bigMisses:0,impossible:0,overflows:0,
    noFit:0,unclear:0,disagreement:0,absoluteError:0}
  r.cases++
  if(truth===null){
    r.impossible++
    if(action.y!==undefined)r.overflows++
    return
  }
  r.canFit++
  if(action.y!==undefined){
    r.offered++
    const e=Math.abs(action.y-truth)/g.h
    r.absoluteError+=e
    if(e<=.05)r.hits++
    if(e>.10)r.bigMisses++
  }else if(action.status==='conflict')r.noFit++
  else if(action.status==='apart')r.disagreement++
  else r.unclear++
}
const n=60,replicates=4
let noQuestion=0
for(let i=0;i<n;i++){
  const a=randomGlass(i%5===0)
  a.stop=pick(a.start+Math.round(.23*a.h),Math.floor(.78*a.h))
  const all=glassPool(a),first=glassCandidates(a,[],undefined,all),robust=planQuestions(a)
  if(!first.length)noQuestion++
  const cache=new Map()
  function secondOptions(q,stop){
    const key=[q.b,q.h,q.t,q.start,stop].join('/')
    if(!cache.has(key))cache.set(key,glassCandidates(a,[{...q,stop}],undefined,all))
    return cache.get(key)
  }
  for(const rule of availableGoals(a)){
    for(let k=0;k<replicates;k++){
      const g=randomGlass(a.start===0),truth=lineFor(a,g,rule)
      counts[rule]=(counts[rule]??0)+1
      const z=[noise(),noise()],u=[uniform(),uniform()]
      const baseline=lineFor(a,g,'fraction')
      score('copy relative height',baseline===null?{}:{y:baseline},truth,g)
      score('same demonstration only',transferLine({source:a,answers:[]},g),truth,g)
      for(const sigma of [0,.02,.05]){
        for(const policy of ['adaptive','uniform','bounded']){
          const bounded=policy==='bounded'
          const answers=[]
          let pool=first
          for(let j=0;j<2;j++){
            const q=bounded?(j===0?robust.first:answers.length?robust.second(answers[0].stop):null):
              pool[policy==='adaptive'?0:Math.floor(u[j]*pool.length)]?.g
            if(q){
              const y=lineFor(a,q,rule)
              // The touch control cannot leave its range. If a wrong branch
              // proposes a glass the true rule cannot use, decline.
              const stop=y===null?null:Math.max(q.start+5,Math.min(limitLine(q),Math.round(y+sigma*q.h*z[j])))
              if(stop===null){
                for(let z2=j;z2<2;z2++)score([policy,sigma,z2+1].join('/'),{status:'conflict'},truth,g)
                break
              }
              answers.push({...q,stop})
              if(j===0&&!bounded)pool=secondOptions(q,stop)
            }
            const prediction=transferLine({source:a,answers,...(bounded?{band:robust.band}:{})},g)
            score([policy,sigma,j+1].join('/'),prediction,truth,g)
          }
        }
      }
    }
  }
}
for(const [k,r] of Object.entries(perGroup)){
  if(r.cases!==Object.values(counts).reduce((a,b)=>a+b))throw Error('Unequal cases')
  r.meanErrorWhenOffered=r.offered?r.absoluteError/r.offered:null
  delete r.absoluteError
  r.successPerReachable=r.hits/r.canFit
  console.log(k,r.canFit,'possible,',r.offered,'proposals,',r.hits,'within tolerance,',r.overflows,'given on',r.impossible,'impossible')
}
const sha256=Object.fromEntries(['glass','questions'].map(k=>[k,createHash('sha256').update(readFileSync('app/'+k+'.mjs')).digest('hex')]))
mkdirSync('reports',{recursive:true})
writeFileSync('reports/glass.json',JSON.stringify({sha256,source:'Simulated answers to pictures from the same six-rule family used for prediction. No participants.',
  n,replicates,noQuestion,counts,notes:'Keys are policy / answer noise in fractions of height / maximum questions. A simulated tap is rounded and bounded by the slider. When the true answer cannot be represented because a previous noisy answer removed it, that question is declined. No explicit confirmation. All errors are fractions of recipient height. Overflows counts unsupported suggestions when the correct action would not fit, including a starting level already above the goal.',perGroup},null,2)+'\n')
