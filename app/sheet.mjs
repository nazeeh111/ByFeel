// Four corners A,B,D,C in perimeter order, starting with the named edge.
// Both windings work. All taps are integers in a picture of long side 288.
// See research/PLACE.md for the projective measurement and error bound.
const sheetCross=([x,y],[u,v],[s,t])=>(u-x)*(t-y)-(v-y)*(s-x)
const sheetPoint=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isInteger(x)&&x>=0&&x<288)

export function sheetFraction([a,b,d,c],p){
  const f=sheetCross(a,b,p)*sheetCross(d,c,a)*sheetCross(d,c,b)
  const g=sheetCross(d,c,p)*sheetCross(a,b,c)*sheetCross(a,b,d)
  return f/(f+g)
}

// Each corner occurs twice per product, once in each of two triangles.
// Expanding over the four extremes of a tap box, both copies share their
// convex weights. Their order is irrelevant. Encode one of ten unordered
// pairs in each decimal place. The interior point occurs only once.
const sheetPairs=[0,1,2,3,1,4,5,6,2,5,7,8,3,6,8,9]
function sheetAreas([x,y,z],sign){
  const out=new Float64Array(64)
  let i=0
  for(const a of x)for(const b of y)for(const c of z){
    const area=sign*sheetCross(a,b,c)
    if(!(area>0))return null
    out[i++]=area
  }
  return out
}
export function sheetCheck(corners,point,radius=288){
  const radii=Array.isArray(radius)?radius:Array(5).fill(radius)
  if(!Array.isArray(corners)||corners.length!==4||radii.length!==5||
     !Array.from(radii).every(e=>Number.isInteger(e)&&e>=0&&e<=1500))return null
  const marks=[...corners,point]
  if(!Array.from(marks).every(sheetPoint))return null
  const sign=Math.sign(sheetCross(...corners.slice(0,3)))
  if(!sign)return null
  const [A,B,D,C,P]=marks.map(([x,y],i)=>{
    const e=radii[i]
    return [-e,e].flatMap(dx=>[-e,e].map(dy=>[100*x+dx,100*y+dy]))
  })
  const area=(...pts)=>sheetAreas(pts,sign)
  const l=area(A,B,P),r=area(D,C,P)
  const ra=area(D,C,A),rb=area(D,C,B),lc=area(A,B,C),ld=area(A,B,D)
  // Require strict convexity and the point strictly inside for every
  // permitted placement. A crossed order is never auto-repaired.
  if(!l||!r||!ra||!rb||!lc||!ld||!area(B,D,P)||!area(C,A,P))return null
  const F=new Float64Array(40000),G=new Float64Array(40000)
  for(let ab=0;ab<16;ab++)for(let ij=0;ij<16;ij++){
    const i=ij>>2,j=ij&3
    const pair=100*sheetPairs[(ab&12)+i]+1000*sheetPairs[(ab&3)*4+j]
    for(let dc=0;dc<16;dc++)for(let km=0;km<16;km++){
      const k=km>>2,m=km&3
      const group=pair+sheetPairs[(dc&12)+k]+10*sheetPairs[(dc&3)*4+m]
      const f=ra[4*dc+i]*rb[4*km+j]
      const g=ld[4*ab+k]*lc[4*ij+m]
      for(let q=0;q<4;q++){
        F[4*group+q]+=l[4*ab+q]*f
        G[4*group+q]+=r[4*dc+q]*g
      }
    }
  }
  // All weights and all products here are positive. The actual fraction
  // is a weighted average of these ratios. Allow extra rounding space
  // before turning the bounds into outward-rounded ten-thousandths.
  let low=1,high=0
  for(let i=0;i<F.length;i++){
    const v=F[i]/(F[i]+G[i])
    low=Math.min(low,v);high=Math.max(high,v)
  }
  return {low:Math.max(0,Math.floor(10000*low-1e-7)),
    mark:Math.round(10000*sheetFraction(corners,point)),
    high:Math.min(10000,Math.ceil(10000*high+1e-7))}
}

// The drawn guide assumes the receiving corners are exactly where marked.
// The numerical comparison also allows uncertainty on the receiving side.
export function sheetLine([a,b,d,c],value){
  const t=value/10000
  const along=(x,y,left,right)=>{
    const z=t*left/((1-t)*right+t*left)
    return x.map((q,i)=>q+z*(y[i]-q))
  }
  return [along(a,c,sheetCross(a,b,d),sheetCross(d,c,b)),
          along(b,d,sheetCross(a,b,c),sheetCross(d,c,a))]
}
export function sheetRetap(corners,point,radii,now){
  // Where would an accurate close-up buy the most precision if the tap
  // stayed in place? Recompute after a correction. Never assume it did.
  const width=v=>v?v.high-v.low:10001
  let best=null
  for(let i=0;i<5;i++)if(radii[i]>150){
    const next=[...radii]
    next[i]=150
    const range=sheetCheck(corners,point,next)
    if(range&&width(range)<width(best?.range||now))best={i,range}
  }
  return best
}
export function sheetSide(source,attempt){
  if(!source||!attempt)return null
  if([source,attempt].some(r=>r.high-r.low>1800||r.low<=0||r.high>=10000))return null
  if(attempt.low>source.high)return 'farther'
  if(attempt.high<source.low)return 'nearer'
  return 'overlap'
}
