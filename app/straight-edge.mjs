import {parallelGap,parallelVerdict} from './parallel.mjs'

// The two marks on a *fixed* straight edge apply to the whole recording.
// A learner can choose a new line, at any rotation and either orientation.
// A projection can shrink perpendicular displacement but a shared affine
// view cannot change its sign. See research/EDGE.md for limits and proof.
export const samePoint=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===2&&b.length===2&&a[0]===b[0]&&a[1]===b[1]
export function sameEdge(a,b){
  return samePoint(a.base,b.base)&&samePoint(a.end,b.end)&&
    ((!a.far&&!b.far)||(a.far?.length===2&&b.far?.length===2&&samePoint(a.far[0],b.far[0])&&samePoint(a.far[1],b.far[1])))
}
export function edgeDistance(mark){
  if(mark.far)return parallelGap(mark)
  const {tip,base,end}=mark
  const x=end[0]-base[0],y=end[1]-base[1]
  return ((tip[1]-base[1])*x-(tip[0]-base[0])*y)/Math.hypot(x,y)
}
export function edgeVerdict({before,now},radius){
  if(!sameEdge(before,now)||!Number.isFinite(radius)||radius<0)return 'moved'
  if(now.far)return parallelVerdict({before,now},radius)
  const [x,y]=now.base,dx=now.end[0]-x,dy=now.end[1]-y
  const length=Math.hypot(dx,dy)
  if(length<=12*radius)return 'short'
  const sine=2*radius/length,cosine=Math.sqrt(1-sine*sine)
  // Allow both endpoints to move by radius. The true line can turn
  // through asin(sine) in either direction. Bound the normal projection
  // over that entire arc, including uncertainty in both vector endpoints.
  function side(a,b){
    const u=a[0]-b[0],v=a[1]-b[1]
    const normal=dx*v-dy*u,along=dx*u+dy*v
    return Math.abs(normal)*cosine-Math.abs(along)*sine>2*radius*length+1e-7?
      Math.sign(normal):0
  }
  const start=side(before.tip,before.base),finish=side(now.tip,now.base)
  if(!start||!finish)return 'touch'
  if(start!==finish)return 'cross'
  const movement=side(before.tip,now.tip)
  return movement===0?'small':movement===start?'closer':'farther'
}
export function edgeDirection(p,e){
  const verdict=edgeVerdict(p,e)
  return verdict==='closer'?1:verdict==='farther'?-1:0
}
export function edgeHint(pass,radius){
  return ({
    moved:'Keep the same two marks on a steady, straight edge.',
    bounds:'Trace both edges again. Keep them far apart and put both marks near the ends.',
    outside:'Choose a clearer moment with the dot between both edges.',
    short:'Place the ends of the line farther apart.',
    touch:'A mark could be on the line. Find a clearer view of the gap.',
    cross:'The dot crosses the line. Choose two pictures on one side.',
    small:'The gap changes too little. Choose a clearer earlier picture or a longer edge.'
  })[edgeVerdict(pass,radius)]
}
