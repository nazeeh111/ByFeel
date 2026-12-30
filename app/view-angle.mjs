import {edgeDirection} from './straight-edge.mjs'

// Could the ordering of two gaps reverse in another view of the same
// plane? Unknown pan, rotation, mirror and uniform scaling cancel. One axis
// may have been shortened by up to a fifth. This is a sensitivity test,
// not camera calibration. For the derivation see research/VIEW.md.
export const viewLimit=1.25
const norm2D=v=>Math.hypot(v[0],v[1])
const relativeMark=({tip,base})=>[tip[0]-base[0],tip[1]-base[1]]
const offsetBy=(a,t,u)=>[a[0]+t*u[0],a[1]+t*u[1]]
function leastView(a,b,K){
  // Stretch along the minor eigenvector of aa' - bb'. That direction
  // gives the smallest possible difference of squared lengths.
  const [x,y]=a,[s,t]=b
  const angle=.5*Math.atan2(2*(x*y-s*t),x*x-s*s-y*y+t*t)
  const axis=[-Math.sin(angle),Math.cos(angle)]
  const apply=v=>offsetBy(v,(K-1)*(axis[0]*v[0]+axis[1]*v[1]),axis)
  return {axis,a:apply(a),b:apply(b)}
}
export function viewCheck(p,e,K=viewLimit){
  if(!Number.isFinite(K)||K<1||K>8||!Number.isFinite(e)||e<0)
    throw Error('Choose a valid mark radius and change of view.')
  if(p.before.end||p.now.end)return {state:edgeDirection(p,e)?'stable':'small'}
  const before=relativeMark(p.before),now=relativeMark(p.now)
  const toward=norm2D(before)>norm2D(now)
  const [a,b]=toward?[before,now]:[now,before]
  const radius=2*e
  if(![...a,...b].every(Number.isFinite))throw Error('Check the four marks.')
  if(norm2D(a)-norm2D(b)<=2*radius)return {state:'small'}
  if(K===1)return {state:'stable'}
  const c=(K-1/K)/2,alpha=(K+1/K)/2
  const eps=1e-10*(1+norm2D(a)+norm2D(b))*K
  const witness=(x,y,adjusted)=>{
    const v=leastView(x,y,K)
    if(norm2D(v.a)+eps>=norm2D(v.b))return {state:'unclear'}
    const order=(u,w)=>toward?[u,w]:[w,u]
    return {state:'reversible',adjusted,axis:v.axis,seen:[before,now],
      possible:order(x,y),turned:order(v.a,v.b)}
  }
  // For a fixed longer vector x, the worst allowed shorter vector points
  // out from one of two circle centers. Its added radius costs exactly 2e.
  function gap(x){
    const [i,j]=x
    return alpha*norm2D(x)-Math.hypot(...b,c*i,c*j,Math.sqrt(2*c*Math.abs(i*b[1]-j*b[0])))
  }
  const center=gap(a)
  if(center< -eps)return witness(a,b,false)
  // Global K-Lipschitz bound, relative to the moving endpoint of a.
  if(center>radius*(1+K)+eps)return {state:'stable'}
  // The margin increases along every ray from the origin. It attains
  // its minimum on the boundary. Cover the gaps between samples too.
  let min=Infinity
  for(let n=32;n<=512;n*=2){
    for(let j=n===32?0:1;j<n;j+=n===32?1:2){
      const t=2*Math.PI*j/n,x=offsetBy(a,radius,[Math.cos(t),Math.sin(t)])
      const cost=gap(x)-radius
      if(cost< -eps){
        const sign=x[0]*b[1]-x[1]*b[0]>=0?1:-1
        const v=offsetBy(b,c*sign,[-x[1],x[0]])
        const y=offsetBy(b,radius/norm2D(v),v)
        return witness(x,y,true)
      }
      min=Math.min(min,cost)
    }
    if(min>2*radius*K*Math.sin(Math.PI/(2*n))+eps)return {state:'stable'}
  }
  return {state:'unclear'}
}
