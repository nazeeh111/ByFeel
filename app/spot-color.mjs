// A colored handle can rotate, disappear and turn up again. Learn a local
// hue from this tap only. Require one compact response in the entire crop.
// Never store a palette, template or track with the lesson.
const chromaAngles=Array.from({length:32},(_,i)=>{
  const a=i*Math.PI/16
  return [Math.cos(a),Math.sin(a)]
})
function tapHue(rgba,w,h,[x,y]){
  const r=Math.max(3,Math.round(.038*Math.max(w,h)))
  const votes=Array(32).fill(0)
  let n=0
  for(let b=Math.max(0,y-r);b<=Math.min(h-1,y+r);b++){
    for(let a=Math.max(0,x-r);a<=Math.min(w-1,x+r);a++){
      if((a-x)**2+(b-y)**2>r*r)continue
      const i=4*(b*w+a)
      const u=rgba[i]-.5*(rgba[i+1]+rgba[i+2]),v=.8660254*(rgba[i+1]-rgba[i+2])
      n++
      const magnitude=Math.hypot(u,v)
      if(magnitude<36)continue
      const bin=(Math.round(Math.atan2(v,u)*16/Math.PI)+32)%32
      votes[bin]+=Math.min(1,magnitude/70)
    }
  }
  const weights=votes.map((t,i)=>t+.75*(votes[(i+1)%32]+votes[(i+31)%32]))
  const high=Math.max(...weights)
  return high>=.12*n?chromaAngles[weights.indexOf(high)]:null
}
function colorSpot(rgba,w,h,[a,b]){
  let sx=0,sy=0,squares=0,n=0
  const cap=w*h*.045
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const u=rgba[i]-.5*(rgba[i+1]+rgba[i+2]),v=.8660254*(rgba[i+1]-rgba[i+2])
    const dot=a*u+b*v
    if(dot<31||Math.abs(a*v-b*u)>.42*dot)continue
    sx+=x;sy+=y;squares+=x*x+y*y
    if(++n>cap)return null
  }
  if(n<Math.max(8,w*h*.00035))return null
  const x=sx/n,y=sy/n
  if(squares/n-x*x-y*y>(.073*Math.max(w,h))**2)return null
  return {x,y,n}
}
export function byColor(batch,photos,index,mark){
  const {w,h}=batch
  if(!photos?.[index]?.data||photos.length!==batch.frames.length)return null
  const color=tapHue(photos[index].data,w,h,mark.tip)
  if(!color)return null
  const origin=colorSpot(photos[index].data,w,h,color)
  const extent=Math.max(w,h)
  if(!origin||Math.hypot(origin.x-mark.tip[0],origin.y-mark.tip[1])>.042*extent)return null
  const found=photos.map(({data})=>{
    const s=colorSpot(data,w,h,color)
    if(!s||s.n<.43*origin.n||s.n>2.3*origin.n)return null
    const tip=[Math.round(mark.tip[0]+s.x-origin.x),Math.round(mark.tip[1]+s.y-origin.y)]
    if(tip.some((v,k)=>v<0||v>=(k?h:w)))return null
    return {tip,base:mark.base,score:Math.min(s.n/origin.n,origin.n/s.n)}
  })
  if(found.filter(Boolean).length<3)return null
  return found
}
