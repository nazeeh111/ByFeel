// Compare distance to one real edge relative to the opposite parallel
// edge. For the two positions the projective denominator cancels. No
// homography, focal length or distance in physical units is needed.
// For the full argument see research/EDGE.md.
function parallelLine([ax,ay],[bx,by]){
  return [ay-by,bx-ax,ax*by-bx*ay]
}
function parallelValue([a,b,c],[x,y]){
  return a*x+b*y+c
}
function parallelCorners([x,y],e){
  return [[x-e,y-e],[x-e,y+e],[x+e,y-e],[x+e,y+e]]
}
function parallelFamily(a,b,c,d,e){
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<=12*e)return null
  const sign=Math.sign(parallelValue(parallelLine(a,b),c))
  const lines=[]
  for(const p of parallelCorners(a,e))for(const q of parallelCorners(b,e)){
    const line=parallelLine(p,q).map(v=>v*sign)
    const loss=e*(Math.abs(line[0])+Math.abs(line[1]))+1e-7
    if(parallelValue(line,c)<=loss||parallelValue(line,d)<=loss)return null
    lines.push(line)
  }
  return lines
}
export function parallelBounds({base,end,far},e){
  const [c,d]=far
  const near=parallelFamily(base,end,c,d,e)
  if(!near)return null
  const other=parallelFamily(c,d,base,end,e)
  if(!other)return null
  return {near,other}
}
export function parallelGap({base,end,far,tip}){
  // For search ranking only. Scale the dimensionless ratio to the
  // approximate separation of these two edges at the ends of the board.
  const a=parallelLine(base,end),b=parallelLine(...far)
  const da=parallelValue(a,tip)/Math.hypot(a[0],a[1])
  const db=parallelValue(b,tip)/Math.hypot(b[0],b[1])
  const signedSpan=(parallelValue(a,far[0])+parallelValue(a,far[1]))/(2*Math.hypot(a[0],a[1]))
  return signedSpan*Math.abs(da)/(Math.abs(da)+Math.abs(db))
}
// For fixed tool positions x,y, each possible line gets a positive
// pair of heights hx,hy. Its ratio hx/hy attains its extrema at vertices
// of the endpoint boxes, since it is fractional-linear in each coordinate.
function ratios(lines,x,y){
  let min=Infinity,max=-Infinity
  for(const line of lines){
    const s=parallelValue(line,x),t=parallelValue(line,y)
    if(Math.min(s,t)<=1e-7)return null
    const v=s/t
    if(v<min)min=v
    if(v>max)max=v
  }
  return {min,max}
}
export function parallelVerdict(p,radius){
  const bounds=parallelBounds(p.now,radius)
  if(!bounds)return 'bounds'
  const x=parallelCorners(p.before.tip,radius),y=parallelCorners(p.now.tip,radius)
  let possible=0
  for(const s of x)for(const t of y){
    const a=ratios(bounds.near,s,t),b=ratios(bounds.other,s,t)
    if(!a||!b)return 'outside'
    // Requiring a strict relative margin keeps roundoff out of decisions.
    if(a.min>b.max*(1+1e-9))possible|=1
    else if(b.min>a.max*(1+1e-9))possible|=2
    else possible=3
  }
  return possible===1?'closer':possible===2?'farther':'small'
}
