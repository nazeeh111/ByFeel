import {template,normalized} from './follow.mjs'
import {passLength,passSeparation,passDirection,tapRadius,comparePasses,passTolerance} from './approach.mjs'
import {viewCheck} from './view-angle.mjs'

// A second look for a weak chain of matches. Ask each picture independently
// where the original feature is. A hidden tool can disappear and come back
// without propagating a mistaken step through all the pictures in between.
const recallDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function thumbnail(frame,w,h){
  const width=Math.floor(w/3),height=Math.floor(h/3),pixels=new Uint8Array(width*height)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=3*y*w+3*x
    let s=0
    for(let k=i;k<=i+2*w;k+=w)s+=frame[k]+frame[k+1]+frame[k+2]
    pixels[y*width+x]=Math.round(s/9)
  }
  return pixels
}
function recallMatcher({frames,w,h},index,{tip,base}){
  const short=Math.floor(w/3),tall=Math.floor(h/3)
  const span=Math.max(w,h),radius=Math.round(span*.205)
  const r=Math.max(6,2*Math.round(span/34))
  const [u,v]=tip,[x,y]=tip.map(q=>Math.floor(q/3))
  const original=template(frames[index],w,h,u,v,r)
  const reduced=template(thumbnail(frames[index],w,h),short,tall,x,y,6)
  if(!original||!reduced)return null
  return j=>{
    if(j===index)return {tip,base,score:1}
    const im=thumbnail(frames[j],w,h)
    const reach=Math.ceil(radius/3)
    const peaks=[]
    for(let b=Math.max(6,y-reach);b<=Math.min(tall-7,y+reach);b++){
      for(let a=Math.max(6,x-reach);a<=Math.min(short-7,x+reach);a++){
        const dist=((a-x)**2+(b-y)**2)/(reach*reach)
        if(dist>1.1)continue
        const score=normalized(reduced,im,b*short+a)-.04*dist
        if(score>.36)peaks.push({a,b,score})
      }
    }
    peaks.sort((a,b)=>b.score-a.score)
    // Refine up to three distinct peaks in the full-resolution picture.
    const tested=[]
    let best=null,next=-1
    for(const p of peaks){
      if(tested.some(q=>Math.abs(p.a-q.a)<4&&Math.abs(p.b-q.b)<4))continue
      const cx=u+3*(p.a-x),cy=v+3*(p.b-y)
      let top=null
      for(let b=cy-4;b<=cy+4;b++)for(let a=cx-4;a<=cx+4;a++){
        if(a<r||b<r||a>=w-r||b>=h-r)continue
        const score=.75*normalized(original,frames[j],b*w+a)+.25*p.score
        if(!top||top.score<score)top={tip:[a,b],base,score}
      }
      if(top){
        if(!best||top.score>best.score){next=best?.score??next;best=top}
        else next=Math.max(next,top.score)
      }
      tested.push(p)
      if(tested.length>=3)break
    }
    if(!best||best.score<.59||best.score-next<.035)return null
    return best
  }
}
export function* recallTrack(batch,index,mark,first=0,end=batch.frames.length){
  const search=recallMatcher(batch,index,mark),trace=[]
  if(search){
    for(let j=first;j<end;j++){
      trace[j]=search(j)
      yield j
    }
  }
  return trace
}
export function recallLead({times,w,h,edge},trace,index){
  const bareMark=m=>({...edge,tip:m.tip,base:m.base})
  const spot=trace[index]
  if(!spot)return null
  const e=tapRadius(w,h),now=bareMark(spot)
  let prev=now,prior=0,score=spot.score,chosen=null
  for(let k=index-1;k>=0&&times[index]-times[k]<=1.05;k--){
    if(!trace[k])break
    const next=bareMark(trace[k])
    if(passLength(next)<2*e||recallDistance(prev.tip,next.tip)>.11*Math.max(w,h))break
    const delta=passLength(next)-passLength(prev)
    if(delta*prior< -e)break
    if(Math.abs(delta)>e)prior=Math.sign(delta)
    score=Math.min(score,trace[k].score)
    const p={index,start:k,now,before:next}
    if(passDirection(p,w,h)){
      const gain=Math.abs(passLength(next)-passLength(now))
      const stable=viewCheck(p,e).state==='stable'
      if(!chosen||Number(stable)>Number(chosen.stable)||(stable===chosen.stable&&gain>chosen.gain))
        chosen={...p,gain,score,stable,steady:false}
      if(chosen.stable&&chosen.gain>=.075*Math.max(w,h))break
    }
    prev=next
  }
  return chosen
}
export function recallFirst(batch,index,mark){
  const stream=recallTrack(batch,index,mark,Math.max(0,index-12),index+1)
  for(;;){
    const it=stream.next()
    if(it.done)return recallLead(batch,it.value,index)
  }
}
export function recallReturns(batch,trace,first){
  const {times,w,h}=batch
  const list=[]
  for(let i=1;i<trace.length;i++){
    if(!trace[i]||Math.abs(times[i]-times[first.index])<.28)continue
    const v=recallLead(batch,trace,i)
    if(!v||comparePasses(first,v,w,h)!=='opposite')continue
    const offset=passSeparation(first.now,v.now)/passTolerance(w,h)
    list.push({...v,score:v.score*.7+.3*(1-offset)})
  }
  list.sort((a,b)=>Number(b.stable)-Number(a.stable)||b.score-a.score||a.index-b.index)
  return list.filter((q,i)=>!list.slice(0,i).some(v=>Math.abs(times[q.index]-times[v.index])<.28)).slice(0,3)
}
