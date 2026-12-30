// Recover a compact, distinctive object even if other parts of the crop
// share its hue. All measures are relative to the current tap.
function pigment(data,w,h,[x,y]){
  const rad=Math.max(4,Math.round(.023*Math.max(w,h)))
  const samples=[]
  let ax=0,ay=0
  for(let j=y-rad;j<=y+rad;j++)for(let i=x-rad;i<=x+rad;i++){
    const d=(i-x)**2+(j-y)**2
    if(i<0||j<0||i>=w||j>=h||d>rad*rad)continue
    const n=4*(j*w+i),r=data[n],g=data[n+1],b=data[n+2]
    const u=r-.5*(g+b),v=.8660254*(g-b),mag=Math.hypot(u,v)
    if(mag<38)continue
    const score=mag*(1.4-.7*d/(rad*rad))
    samples.push({u,v,mag,ratio:mag/(r+g+b+25)});ax+=u*score;ay+=v*score
  }
  if(samples.length<rad*rad*.5||Math.hypot(ax,ay)<1)return null
  const m=Math.hypot(ax,ay),a=ax/m,b=ay/m
  const selected=samples.filter(s=>(s.u*a+s.v*b)>.95*s.mag)
  if(selected.length<samples.length*.57)return null
  const level=key=>selected.map(s=>s[key]).sort((a,b)=>a-b)[Math.floor(selected.length*.6)]
  return {a,b,magnitude:level('mag'),saturation:level('ratio')}
}
function islands({data},w,h,key){
  const map=new Uint8Array(w*h),queue=new Uint32Array(w*h)
  const list=[],{a,b,magnitude,saturation}=key
  const low=Math.max(32,.49*magnitude)
  let cover=0
  for(let k=0;k<w*h;k++){
    const t=4*k,r=data[t],g=data[t+1],blue=data[t+2]
    const u=r-.5*(g+blue),v=.8660254*(g-blue),proj=a*u+b*v
    if(proj<low||Math.abs(b*u-a*v)>proj*.33||proj<(r+g+blue+25)*saturation*.58)continue
    if(++cover>w*h*.17)return list
    map[k]=1
  }
  for(let i=0;i<map.length;i++){
    if(!map[i])continue
    let n=1,sx=0,sy=0,power=0,sq=0
    map[i]=0;queue[0]=i
    for(let j=0;j<n;j++){
      const idx=queue[j],x=idx%w,y=Math.floor(idx/w)
      sx+=x;sy+=y;sq+=x*x+y*y
      const t=4*idx
      power+=a*(data[t]-.5*(data[t+1]+data[t+2]))+b*.8660254*(data[t+1]-data[t+2])
      for(let k=-1;k<=1;k++)for(let z=-1;z<=1;z++){
        const off=idx+k*w+z
        if(x+z<0||x+z>=w||!map[off])continue
        map[off]=0;queue[n++]=off
      }
    }
    if(n<12||n>w*h*.027)continue
    const x=sx/n,y=sy/n
    const radius=Math.sqrt(Math.max(0,sq/n-x*x-y*y))
    if(radius>.06*Math.max(w,h))continue
    list.push({x,y,radius,power:power/n,n})
  }
  return list
}
export function localColor(batch,photos,index,{tip,base}){
  const {w,h}=batch
  if(!photos?.[index])return null
  const key=pigment(photos[index].data,w,h,tip)
  if(!key)return null
  const regions=photos.map(p=>islands(p,w,h,key))
  const dist=r=>Math.hypot(r.x-tip[0],r.y-tip[1])
  const origin=regions[index].sort((a,b)=>dist(a)-dist(b))[0]
  if(!origin||dist(origin)>Math.max(5,origin.radius*1.35))return null
  const difference=s=>Math.abs(Math.log(s.n/origin.n))+.65*Math.abs(Math.log(s.power/origin.power))
  if(regions[index].slice(1).some(v=>difference(v)<.18))return null
  const out=regions.map(frame=>{
    let best=null,top=Infinity,second=Infinity
    for(const s of frame){
      if(s.n<.32*origin.n||s.n>origin.n*2.95||s.power<.55*origin.power)continue
      const score=difference(s)+dist(s)*2.0/Math.max(w,h)
      if(score<top){second=top;top=score;best=s}
      else second=Math.min(second,score)
    }
    if(!best||second-top<.16)return null
    const xy=[Math.round(tip[0]+best.x-origin.x),Math.round(tip[1]+best.y-origin.y)]
    if(xy.some((v,k)=>v<0||v>=(k?h:w)))return null
    return {tip:xy,base,score:1/(1+top)}
  })
  return out[index]?out:null
}
