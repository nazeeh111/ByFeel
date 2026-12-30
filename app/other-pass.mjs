import {viewCheck} from './view-angle.mjs'
import {template,normalized} from './follow.mjs'
import {comparePasses,passLength,passTolerance,passSeparation,passDirection,tapRadius} from './approach.mjs'

// Sample a short stretch of the recording, preserving the chosen instant.
// Frame files have a known discrete clock. Native videos have seek targets.
export function passTimeline(end,at,period=0,slow=false){
  if(!Number.isFinite(end)||end<.5||end>=86400||!Number.isFinite(at)||at<0||at>end||
    ![0,.125].includes(period))throw Error('Choose a visible pass in a recording of at least half a second.')
  const dt=period||(slow?1/6:1/12),last=end-.03
  const focus=period?Math.floor(Math.min(last,at)/dt)*dt:Math.min(last,at)
  const n=Math.min(56,Math.floor(focus/dt)+1+Math.floor((last-focus)/dt+1e-7))
  const i=Math.max(0,Math.min(Math.floor(focus/dt),Math.max(Math.floor(n/2),n-1-Math.floor((last-focus)/dt+1e-7))))
  const times=Array.from({length:n},(_,j)=>Math.max(0,Math.min(last,focus+(j-i)*dt)))
  return {times,index:i}
}
const gapXY=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Correlate local zero-mean texture. A broad search returns a candidate.
// A reverse search must recover the origin. Weak or repeating texture is
// an invitation to tap, not permission to guess which object moved.
function findPatch(a,b,w,h,xy,radius){
  const r=Math.max(4,Math.min(10,2*Math.round(Math.max(w,h)/60)))
  const [x,y]=xy
  const q=template(a,w,h,x,y,r)
  if(!q)return null
  let cost=-Infinity,chosen=null,score=0
  const peers=[]
  function test(i,j,remember){
    if(i<r||j<r||i>=w-r||j>=h-r)return
    const d2=((i-x)**2+(j-y)**2)/(radius*radius)
    if(d2>1.08)return
    const s=normalized(q,b,j*w+i),v=s-.05*d2
    if(remember&&s>.5)peers.push([i,j,v])
    if(v>cost){chosen=[i,j];score=s;cost=v}
  }
  const step=radius>30?3:2
  for(let j=y-radius;j<=y+radius;j+=step)for(let i=x-radius;i<=x+radius;i+=step)test(i,j,true)
  // Very fine detail can have a sharp peak. Also look on the full lattice
  // close to the previous mark even if a more distant coarse peak won.
  for(let j=y-5;j<=y+5;j++)for(let i=x-5;i<=x+5;i++)test(i,j,true)
  if(!chosen)return null
  const [u,v]=chosen
  for(let j=v-2;j<=v+2;j++)for(let i=u-2;i<=u+2;i++)test(i,j,true)
  if(score<.62)return null
  if(peers.some(([i,j,c])=>c>cost-.03&&gapXY(chosen,[i,j])>r))return null
  return {xy:chosen,score:Math.min(1,score)}
}
function stillThere(a,b,w,h,xy){
  // The maker marked a fixed reference. Never follow a passing hand or a
  // moving shadow as a substitute. Invite a check if its texture changes.
  const q=template(a,w,h,...xy)
  return !!q&&normalized(q,b,xy[1]*w+xy[0])>=.74
}
function bothWays(a,b,w,h,xy,radius){
  const forward=findPatch(a,b,w,h,xy,radius)
  if(!forward)return null
  const span=Math.ceil(gapXY(forward.xy,xy))
  const back=findPatch(b,a,w,h,forward.xy,Math.min(radius,span+8))
  if(!back||gapXY(back.xy,xy)>tapRadius(w,h))return null
  return {xy:forward.xy,score:Math.min(forward.score,back.score)}
}
function cleanBatch({frames,times,w,h},index,mark){
  if(![w,h].every(n=>Number.isInteger(n)&&n>=32&&n<=320)||
    !Array.isArray(frames)||frames.length<3||frames.length>56||frames.length!==times.length||
    frames.some((f,i)=>!(f instanceof Uint8Array)||f.length!==w*h||!Number.isFinite(times[i])||
      (i&&times[i]<=times[i-1]))||!Number.isInteger(index)||index<1||index>=frames.length||
    ![mark?.tip,mark?.base].every(p=>Array.isArray(p)&&p.length===2&&p.every((q,k)=>Number.isInteger(q)&&q>=0&&q<(k?h:w))))
    throw Error('Choose two points in a clear, short move. Leave a little time before it.')
}
function backtrack({frames,times,w,h},index,now){
  const d=Math.max(w,h),radius=Math.ceil(.14*d),e=tapRadius(w,h)
  const r=Math.max(4,Math.min(10,2*Math.round(d/60)))+6
  const q=template(frames[index],w,h,...now.tip,r)
  let current=now,score=1,steady=true,priorSign=0,lead=null
  for(let j=index-1;j>=0&&times[index]-times[j]<=1.05;j--){
    const nearby=bothWays(frames[j+1],frames[j],w,h,current.tip,Math.min(radius,16))
    const point=nearby||bothWays(frames[j+1],frames[j],w,h,current.tip,radius)
    if(!point)break
    // Check the original, wider neighborhood around the current prediction
    // to arrest the drift of a chain of small matches.
    let tip=point.xy
    if(q&&j<index-1){
      let best=.76
      for(let v=point.xy[1]-5;v<=point.xy[1]+5;v++)for(let u=point.xy[0]-5;u<=point.xy[0]+5;u++){
        if(u<r||v<r||u>=w-r||v>=h-r)continue
        const s=normalized(q,frames[j],v*w+u)-.003*((u-point.xy[0])**2+(v-point.xy[1])**2)
        if(s>best){best=s;tip=[u,v]}
      }
    }
    const before={...now,tip}
    if(!stillThere(frames[index],frames[j],w,h,now.base))steady=false
    if(passLength(before)<2*e)break
    score=Math.min(score,point.score)
    const pass={before,now,index,start:j}
    const direction=passDirection(pass,w,h)
    const incremental=passLength(before)-passLength(current)
    if(priorSign*incremental< -e||(priorSign&&direction&&direction!==priorSign))break
    if(Math.abs(incremental)>e)priorSign=Math.sign(incremental)
    if(direction){
      const stable=viewCheck(pass,e).state==='stable'
      const gain=Math.abs(passLength(before)-passLength(now))
      if(!lead||Number(stable)>Number(lead.stable)||(stable===lead.stable&&gain>lead.gain))
        lead={...pass,score,steady,stable,gain}
      // Give fingers and eyes enough separation to check the suggestion.
      if(lead.stable&&lead.gain>=.075*d)break
    }
    current=before
  }
  return lead
}
export function earlierPass(batch,index,mark){
  cleanBatch(batch,index,mark)
  return backtrack(batch,index,mark)
}
export function otherPasses(batch,pass){
  const stream=passSearch(batch,pass)
  for(;;){
    const item=stream.next()
    if(item.done)return item.value
  }
}
export function* passSearch(batch,pass){
  const {frames,times,w,h}=batch
  const {index,now}=pass
  cleanBatch(batch,index,now)
  if(!passDirection(pass,w,h))return []
  const out=[],tol=passTolerance(w,h)
  for(let j=1;j<frames.length;j++){
    yield j
    if(Math.abs(times[index]-times[j])<.28)continue
    const p=bothWays(frames[index],frames[j],w,h,now.tip,Math.ceil(tol*1.12))
    if(!p)continue
    const steady=stillThere(frames[index],frames[j],w,h,now.base)
    const spot={...now,tip:p.xy}
    const sep=passSeparation(now,spot)
    if(sep>tol||passLength(spot)<2*tapRadius(w,h))continue
    const v=backtrack(batch,j,spot)
    if(!v||comparePasses(pass,v,w,h)!=='opposite')continue
    const score=.45*p.score+.25*v.score+.3*(1-sep/tol)
    out.push({...v,steady:steady&&v.steady,score})
  }
  out.sort((a,b)=>Number(b.stable)-Number(a.stable)||b.score-a.score||a.index-b.index)
  const picks=[]
  for(const p of out){
    if(picks.every(t=>Math.abs(times[t.index]-times[p.index])>.28))picks.push(p)
    if(picks.length===3)break
  }
  return picks
}
