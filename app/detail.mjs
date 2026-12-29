import {moveSteps,distanceMove} from './move.mjs'

// Each question is about one coordinate at a recognizable place in the
// stroke or the share of time spent in a stretch of the stroke. No identity,
// absolute position, camera scale or global time is used.
export function detailFeatures(timed=true) {
  const out=[]
  for(const at of [0,48,24,12,36,6,18,30,42]){
    for(const axis of [0,1])out.push({axis,at})
  }
  if(timed)for(const at of [6,42,18,30,24,12,36])out.push({axis:2,at})
  return out
}
export function detailValue(m,f){
  if(f.axis===2){
    if(m.seconds===null)return null
    return m.points[f.at+6][2]-m.points[f.at-6][2]
  }
  return m.points[f.at][f.axis]
}
function detailSpan(group,f){
  const x=group.map(m=>detailValue(m,f))
  const low=Math.min(...x),high=Math.max(...x)
  const mean=x.reduce((s,v)=>s+v,0)/x.length
  return {low,high,mean}
}
export function detailList(a,b) {
  if(![a,b].every(g=>Array.isArray(g)&&g.length&&g.length<=3))
    throw Error('Choose one to three examples for each version.')
  const all=[...a,...b]
  const timed=all.every(m=>m.seconds!==null)
  return detailFeatures(timed).map(f=>{
    const left=detailSpan(a,f),right=detailSpan(b,f)
    const span=Math.abs(left.mean-right.mean)
    const sign=right.mean>=left.mean?1:-1
    const gap=sign===1?right.low-left.high:left.low-right.high
    const boundary=sign===1?(right.low+left.high)/2:(left.low+right.high)/2
    const slack=left.high-left.low+right.high-right.low
    const strength=(gap-.25*slack)/(f.axis===2?.10:.12)
    return {...f,left,right,boundary,sign,span,gap,slack,strength}
  })
}
export function pickDetail(a,b){
  const options=detailList(a,b)
  const best=options.reduce((p,v)=>v.strength>p.strength+1e-7?v:p)
  const repeated=a.length>=2&&b.length>=2
  const offered=repeated&&best.strength>=(Math.min(a.length,b.length)<3?1.45:1)
  return {...best,repeated,offered}
}

export function readDetail(f,m){
  const v=detailValue(m,f)
  if(v===null)return {v:null,side:null,where:'missing'}
  const delta=(v-f.boundary)*f.sign
  const side=Math.abs(delta)<1e-8?null:delta>0?1:0
  const allowance=f.axis===2?.04:.05
  const fits=range=>v>=range.low-allowance&&v<=range.high+allowance
  const left=fits(f.left),right=fits(f.right)
  const where=left&&right?'both':left?'first':right?'second':
    v<Math.min(f.left.low,f.right.low)||v>Math.max(f.left.high,f.right.high)?'outside':'between'
  return {v,side,where}
}

// Display only a real example, chosen by its distance to the other examples.
export function showDetailExample(ms){
  const d=ms.map(m=>ms.reduce((sum,other)=>sum+distanceMove(m,other).loss,0))
  return ms[d.indexOf(Math.min(...d))]
}
export function spokenDetail(f,which=0) {
  const p=which===0?f.left:f.right,q=which===0?f.right:f.left
  const larger=p.mean>q.mean
  const stage=['At the start','An eighth of the way','A quarter of the way',
    'Just before halfway','Halfway through','Just past halfway','Three quarters of the way','Near the end','At the finish'][f.at/(moveSteps/8)]
  if(f.axis===2){
    return {stage,detail:larger?'More time on this stretch':'Less time on this stretch',
      instruction:larger?'Slow down in the highlighted stretch.':'Move through the highlighted stretch a little sooner.'}
  }
  const direction=f.axis===0?larger?'right':'left':larger?'lower':'higher'
  const word=f.axis===0?'farther '+direction:direction
  return {stage,detail:'The tip is '+word,instruction:'Aim a little '+word+' in your own outline.'}
}
