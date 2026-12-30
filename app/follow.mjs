// Local tracking on a short, user-selected interval. An anchor is a tap
// on the same visible point. Track each gap in both directions, then choose
// where the maker's next tap would resolve the largest disagreement.
export function luminance(rgba) {
  const result=new Uint8Array(rgba.length/4)
  for(let i=0;i<result.length;i++)result[i]=(rgba[i*4]*77+rgba[i*4+1]*150+rgba[i*4+2]*29)>>8
  return result
}
export function template(img,w,h,x,y,r=8){
  x=Math.round(x);y=Math.round(y)
  if(x<r||y<r||x>=w-r||y>=h-r)return null
  let total=0,total2=0
  const values=[],offsets=[]
  for(let j=-r;j<=r;j+=2) for(let i=-r;i<=r;i+=2){
    const off=j*w+i,v=img[(y*w+x)+off]
    values.push(v);offsets.push(off);total+=v;total2+=v*v
  }
  const avg=total/values.length,sigma=Math.sqrt(Math.max(0,total2-total*avg))
  if(sigma<5*Math.sqrt(values.length))return null
  return {weights:Float32Array.from(values,v=>(v-avg)/sigma),offsets,r}
}
export function normalized(patch,pixels,center){
  const {weights,offsets}=patch
  let a=0,b=0,res=0
  for(let k=0;k<weights.length;k++){
    const value=pixels[center+offsets[k]]
    a+=value;b+=value*value;res+=weights[k]*value
  }
  const variance=b-a*a/weights.length
  return variance<weights.length*9?-1:res/Math.sqrt(variance)
}
function match(previous,frame,w,h,xy,prior){
  const [x,y]=xy
  const p=template(previous,w,h,x,y)
  if(!p)return {xy,confidence:0}
  let best=-Infinity,px=x,py=y,confidence=0
  const distance=Math.max(10,Math.min(32,Math.round(Math.max(w,h)*.1)))
  function search(ox,oy,r,step){
    for(let j=oy-r;j<=oy+r;j+=step) for(let i=ox-r;i<=ox+r;i+=step){
      if(i<8||j<8||i>=w-8||j>=h-8)continue
      const v=normalized(p,frame,j*w+i)
      const anchor=prior?normalized(prior,frame,j*w+i):v
      const cost=.78*v+.22*anchor-.1*((i-x)**2+(j-y)**2)/(distance*distance)
      if(cost>best){best=cost;px=i;py=j;confidence=Math.max(0,Math.min(1,v))}
    }
  }
  search(Math.round(x),Math.round(y),distance,2)
  // Fine search around the last known position also catches one-pixel features
  // whose correlation peaks can vanish on the coarse two-pixel lattice.
  search(Math.round(x),Math.round(y),8,1)
  search(px,py,2,1)
  return {xy:[px,py],confidence}
}
function follow(frames,w,h,from,to,xy){
  const dir=from<to?1:-1
  let current=xy,certainty=1
  const observations=[]
  const initial=template(frames[from],w,h,xy[0],xy[1])
  for(let i=from+dir;i!==to;i+=dir){
    const step=match(frames[i-dir],frames[i],w,h,current,initial)
    certainty=Math.min(certainty,step.confidence)
    observations[i]={xy:step.xy,certainty}
    current=step.xy
  }
  return observations
}

export function locate(frames,w,h,annotations,maxQuestions=6) {
  if(frames.length<3||frames.length>97||!Number.isInteger(w)||!Number.isInteger(h)||w<32||h<32||
    frames.some(v=>v.length!==w*h))throw Error('Choose a short clear move and try again.')
  const anchors=[...annotations].sort((a,b)=>a.i-b.i)
  if(!anchors.length)return {request:0,why:'first'}
  if(anchors[0].i!==0||anchors.some(({i,x,y},j)=>!Number.isInteger(i)||i<0||i>=frames.length||
     (j&&i===anchors[j-1].i)||![x,y].every(Number.isFinite)||x<0||y<0||x>=w||y>=h))throw Error('Check the marked points.')
  if(anchors.at(-1).i!==frames.length-1)return {request:frames.length-1,why:'last'}
  const out=[],ambiguity=[],tol=Math.max(3.5,Math.max(w,h)*.022)
  for(let k=0;k<anchors.length;k++){
    const {i:a,x,y}=anchors[k]
    out[a]=[x,y];ambiguity[a]=0
    if(k+1===anchors.length)break
    const {i:b,x:x1,y:y1}=anchors[k+1]
    const left=follow(frames,w,h,a,b,[x,y]),right=follow(frames,w,h,b,a,[x1,y1])
    for(let i=a+1;i<b;i++){
      const l=left[i],r=right[i],f=(i-a)/(b-a)
      const gap=Math.hypot(l.xy[0]-r.xy[0],l.xy[1]-r.xy[1])
      const dl=(1-f)*(.05+l.certainty),dr=f*(.05+r.certainty)
      out[i]=[0,1].map(j=>(l.xy[j]*dl+r.xy[j]*dr)/(dl+dr))
      const loss=Math.max(gap/tol,(1-Math.min(l.certainty,r.certainty))/.45)
      ambiguity[i]=loss*(.55+.45*4*f*(1-f))
    }
  }
  const peak=Math.max(...ambiguity)
  const request=peak>1&&anchors.length<maxQuestions?ambiguity.indexOf(peak):null
  const questionable=ambiguity.filter(v=>v>1).length
  return {request,why:request===null?'review':'unclear',points:out,peak,questionable,
    weak:questionable>Math.max(1,out.length*.12)||peak>2.25}
}
