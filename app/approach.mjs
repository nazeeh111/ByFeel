import {sameEdge,edgeDistance,edgeDirection} from './straight-edge.mjs'
import {viewCheck} from './view-angle.mjs'

// A lesson stores two actual short histories. Recompute their direction on
// every read. A tracker score, inferred action or learner film never travels.
export const passLength=m=>m.end?Math.abs(edgeDistance(m)):Math.hypot(m.tip[0]-m.base[0],m.tip[1]-m.base[1])
export const tapRadius=(w,h)=>Math.max(1.5,.01*Math.max(w,h))
export function passDirection({before,now},w,h){
  if(before.end||now.end)return edgeDirection({before,now},tapRadius(w,h))
  // Each of four points could be off by e in any direction. Triangle
  // inequality bounds the error in a difference of distances by 4e.
  const change=passLength(before)-passLength(now)
  if(!Number.isFinite(change)||Math.abs(change)<=4*tapRadius(w,h))return 0
  return Math.sign(change)
}
export function passSeparation(a,b){
  if(a.end||b.end){
    if(!sameEdge(a,b)||Math.sign(edgeDistance(a))!==Math.sign(edgeDistance(b)))return Infinity
    return Math.abs(edgeDistance(a)-edgeDistance(b))
  }
  // In the same take only. Allow the landmark to move with a camera pan.
  const offset=(p,k)=>p.tip[k]-p.base[k]
  return Math.hypot(offset(a,0)-offset(b,0),offset(a,1)-offset(b,1))
}
export const passTolerance=(w,h)=>.095*Math.max(w,h)
export function comparePasses(a,b,w,h){
  const first=passDirection(a,w,h),second=passDirection(b,w,h)
  if(!first||!second)return 'unclear'
  if(first===second)return 'same'
  if(passSeparation(a.now,b.now)>passTolerance(w,h))return 'distant'
  return 'opposite'
}
export function checkApproach(a,readPicture,readText){
  const expect=v=>{if(!v)throw Error('Check the two passes, the marks and all four pictures.')}
  const object=(v,keys)=>expect(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)))
  object(a,['v','w','h','part','landmark','rule','passes'])
  const {w,h,rule}=a
  expect([1,2,3].includes(a.v)&&[w,h].every(x=>Number.isInteger(x)&&x>=32&&x<=320))
  expect(['direction','context','either','paused'].includes(rule))
  const label=s=>readText(s,60,true)
  const part=label(a.part),landmark=label(a.landmark)
  expect(part.toLowerCase()!==landmark.toLowerCase())
  function point(p){
    expect(Array.isArray(p)&&p.length===2&&p.every((v,k)=>Number.isInteger(v)&&v>=0&&v<(k?h:w)))
    return [...p]
  }
  function mark(m){
    object(m,a.v===1?['tip','base']:a.v===2?['tip','base','end']:['tip','base','end','far'])
    const out={tip:point(m.tip),base:point(m.base)}
    if(a.v>=2)out.end=point(m.end)
    if(a.v===3){
      expect(Array.isArray(m.far)&&m.far.length===2)
      out.far=m.far.map(point)
    }
    expect(Number.isFinite(passLength(out))&&passLength(out)>=2*tapRadius(w,h))
    return out
  }
  expect(Array.isArray(a.passes)&&a.passes.length===2)
  const passes=a.passes.map(p=>{
    object(p,['before','now','images','gap'])
    expect(Array.isArray(p.images)&&p.images.length===2)
    expect(Number.isInteger(p.gap)&&p.gap>=35&&p.gap<=1500)
    const images=p.images.map(s=>{
      expect(typeof s==='string'&&s.length<=100000)
      return readPicture(s,w,h)
    })
    expect(images[0]!==images[1])
    return {before:mark(p.before),now:mark(p.now),gap:p.gap,images}
  })
  expect(comparePasses(...passes,w,h)==='opposite')
  return {v:a.v,w,h,part,landmark,rule,passes}
}
export function approachCue({w,h,part,landmark,passes,rule}){
  const direction=passDirection(passes[0],w,h)>0?'closer to':'farther from'
  if(rule==='either')return `Watch ${part} as it passes ${landmark}. I chose this move on both passes.`
  const why=rule==='paused'?'A later example changed the answer. Direction alone is no longer a guide.':rule==='context'?'Something else made the difference.':''
  return `I chose the pass where ${part} came ${direction} ${landmark}. ${why}`.trim()
}
export function canCoachPass(a){
  return a.rule==='direction'&&a.passes.every(p=>viewCheck(p,tapRadius(a.w,a.h)).state==='stable')
}
export function matchApproach(lesson,attempt,w,h){
  if((lesson.v>1)!==!!attempt.now.end)return 'open'
  const seen=passDirection(attempt,w,h)
  if(!seen)return 'unclear'
  if(!canCoachPass(lesson))return 'open'
  if(viewCheck(attempt,tapRadius(w,h)).state!=='stable')return 'view'
  return passDirection(lesson.passes[0],lesson.w,lesson.h)===seen?'matches':'opposite'
}
