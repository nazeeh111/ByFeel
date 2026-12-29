// Motion memory. Preserve the order in which the path is traversed separately
// from the way the maker allocates time to its different parts. Spatial units
// and absolute speed cancel. No rotation, mirroring or time reversal by default.
export const moveSteps=48
const norm2=(a,b)=>Math.sqrt(a*a+b*b)
const apart=(p,q)=>norm2(p[0]-q[0],p[1]-q[1])
const moveMean=arr=>arr.reduce((s,x)=>s+x,0)/arr.length
const clamp01=n=>Math.max(0,Math.min(1,n))

function evenSamples(points,axis,steps) {
  let j=1
  const end=axis.at(-1)
  return Array.from({length:steps+1},(_,i)=>{
    if(!i)return [...points[0]]
    if(i===steps)return [...points.at(-1)]
    const pos=i*end/steps
    while(j<axis.length-1&&axis[j]<pos)j++
    const weight=clamp01((pos-axis[j-1])/(axis[j]-axis[j-1]||1))
    const a=points[j-1],b=points[j]
    return a.map((v,k)=>v+weight*(b[k]-v))
  })
}

export function normalizeMove(raw,kind='touch'){
  if(!['film','touch','point','example'].includes(kind)||!Array.isArray(raw)||raw.length<3||raw.length>8192)
    throw Error('Make a single continuous move or mark at least three points.')
  if(raw.some((p,i)=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x))||(i&&p[2]<raw[i-1][2])))
    throw Error('The points need to stay in the order you made them.')
  const dt=raw.at(-1)[2]-raw[0][2]
  if(dt<.12||dt>90)throw Error('Use a move between a fraction of a second and 90 seconds.')
  const xs=raw.map(p=>p[0]),ys=raw.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs)
  const top=Math.min(...ys),bottom=Math.max(...ys)
  const scale=Math.max(right-left,bottom-top)
  if(!(scale>1e-6 && isFinite(scale))) throw Error('Show a move with a clear change in position.')
  const norm=raw.map(([x,y,t])=>[(x-left-(right-left)/2)/scale,(y-top-(bottom-top)/2)/scale,(t-raw[0][2])/dt])
  // A uniform grid in time makes the low pass filter independent of touch rate.
  const path=evenSamples(norm,norm.map(p=>p[2]),144)
  const smoothed=path.map((p,i)=>(i===0||i===144)?p:[
    (path[i-1][0]+2*p[0]+path[i+1][0])/4,(path[i-1][1]+2*p[1]+path[i+1][1])/4,p[2]])
  const arc=[0]
  for(let i=1;i<smoothed.length;i++)arc.push(arc.at(-1)+apart(smoothed[i-1],smoothed[i]))
  if(!isFinite(arc.at(-1))||arc.at(-1)<.25)throw Error('Try a longer movement.')
  const clean=evenSamples(smoothed,arc,moveSteps).map(p=>p.map(n=>Math.round(n*10000)/10000))
  // Time of successive taps need not be the intended tempo.
  if(kind==='point')clean.forEach((p,i)=>p[2]=i/moveSteps)
  return {kind,seconds:kind==='point'?null:Math.round(dt*100)/100,points:clean}
}

export function checkedMove(v){
  const invalid=()=>{throw Error('This lesson contains an invalid movement.')}
  if(!v||!['touch','film','point','example'].includes(v.kind)||Object.keys(v).some(k=>!['kind','points','seconds'].includes(k))||
    (v.kind==='point'?v.seconds!==null:!Number.isFinite(v.seconds)||v.seconds<.12||v.seconds>90)||
    !Array.isArray(v.points)||v.points.length!==moveSteps+1)invalid()
  let distance=0
  for(let i=0;i<v.points.length;i++){
    const p=v.points[i]
    if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.abs(p[0])>.501||Math.abs(p[1])>.501||
      p[2]<0||p[2]>1||i&&p[2]<v.points[i-1][2])invalid()
    if(i)distance+=apart(p,v.points[i-1])
  }
  if(v.points[0][2]!==0||v.points.at(-1)[2]!==1||distance<.25)invalid()
  return {kind:v.kind,points:v.points.map(p=>p.slice()),seconds:v.seconds}
}

export function distanceMove(a,b){
  const n=moveSteps+1
  const space=Array.from({length:n},(_,i)=>apart(a.points[i],b.points[i]))
  const pace=Array.from({length:n},(_,i)=>Math.abs(a.points[i][2]-b.points[i][2]))
  const timed=a.seconds!==null&&b.seconds!==null
  const ordered=moveMean(space)
  const rhythm=timed?moveMean(pace):0
  return {ordered,rhythm,timed,loss:ordered+.55*rhythm}
}

export function shapeDistance(a,b){
  // Baseline: unordered image of the mark left behind.
  const nearest=(p,q)=>moveMean(p.points.map(x=>Math.min(...q.points.map(y=>apart(x,y)))))
  return (nearest(a,b)+nearest(b,a))/2
}

export function replayDistance(a,b){
  const atTime=v=>evenSamples(v.points,v.points.map(p=>p[2]),moveSteps)
  const p=atTime(a),q=atTime(b)
  return moveMean(p.map((x,i)=>apart(x,q[i])))
}

export function compareMove(refs,attempt){
  const n=moveSteps
  if(!refs.length||refs.length>3) throw Error('Choose one to three moves.')
  // Choose an observed medoid, never a mean stroke that no maker performed.
  const losses=refs.map(a=>moveMean(refs.map(b=>distanceMove(a,b).loss)))
  const ref=refs[losses.indexOf(Math.min(...losses))]
  const d=distanceMove(ref,attempt)
  const area=(i)=>i<8?'At the start':i<20?'Early in the move':i<29?'Around the middle':i<40?'Near the end':'At the finish'
  const pool=(i,fn)=>moveMean(Array.from({length:5},(_,k)=>fn(Math.min(n,Math.max(0,i+k-2)))))
  const candidates=[]
  const reverse={...attempt,points:attempt.points.slice().reverse().map(([x,y,t])=>[x,y,1-t])}
  const backwards=distanceMove(ref,reverse).ordered
  const variability=Math.max(...refs.map(v=>distanceMove(ref,v).ordered))
  const flags={timed:d.timed,variable:variability>.19}
  const pick=(i,title,detail,kind='shape')=>({ref,...flags,at:i,title,detail,kind})
  if(flags.variable)return pick(0,'Two different moves','The demonstrations split into different paths. Check the direction or choose a single version before comparing.','uncertain')
  if(backwards<.14&&d.ordered>backwards+.15)
    return pick(0,'Try the other direction','You traced a similar shape in reverse. Begin at the solid dot and follow the moving tip.','direction')
  if(d.ordered>.42)
    return pick(0,'Find the same starting view','The paths are far apart. Check the camera angle, start point and direction before comparing small differences.','uncertain')
  for(let i=0;i<=n;i+=2){
    const offset=(m,k)=>pool(i,j=>m.points[j][k]-ref.points[j][k])
    const dx=offset(attempt,0),dy=offset(attempt,1)
    const diff=norm2(dx,dy)
    const spread=Math.max(...refs.map(m=>norm2(offset(m,0),offset(m,1))))
    const direction=Math.abs(dx)>Math.abs(dy)?(dx>0?'left':'right'):(dy>0?'up':'down')
    const move=diff>.23?'toward the guide':'a little'
    const detail=`${area(i)}, shift ${direction} ${move}. Compare the two marked points, then try that part again.`
    candidates.push({score:(diff-spread-.06)/.15,value:pick(i,`Move ${direction} ${area(i).toLowerCase()}`,detail)})
  }
  if(d.timed && refs.every(m=>m.seconds!==null)){
    const part=(m,i)=>m.points[i+12][2]-m.points[i][2]
    for(let i=0;i<=36;i+=4){
      const target=part(ref,i),current=part(attempt,i)
      const vary=Math.max(...refs.map(m=>Math.abs(part(m,i)-target)))
      const delay=target-current
      const noun=delay>0?'Give this part more time':'Move through this part sooner'
      const detail=`${area(i+6)}, this stretch took ${Math.round(100*current)}% of your move. The maker used ${Math.round(100*target)}% of theirs. Keep your own overall speed.`
      candidates.push({score:(Math.abs(delay)-vary-.055)/.105,value:pick(i+6,noun,detail,'pace')})
    }
  }
  const best=candidates.sort((a,b)=>b.score-a.score)[0]
  if(best.score>.23)return best.value
  return pick(24,'Try it without the guide',d.timed?'The path and relative timing were close in this view. Compare what the move did to the material.':'The path was close in this view. Compare the effect on the material. Timing was left out.','close')
}

export function spiral(outward=false){
  const path=Array.from({length:145},(_,j)=>{
    const f=j/144,progress=outward?1-f:f
    const r=.47-.405*progress
    const theta=progress*4*Math.PI-.5*Math.PI
    return [.5+r*Math.cos(theta),.5+r*Math.sin(theta),3.1*f]
  })
  return normalizeMove(path,'example')
}

export function moveAt(m,t){
  const p=m.points
  const i=p.findIndex(z=>z[2]>=t)
  if(i<=0)return i===0?p[0]:p.at(-1)
  const w=clamp01((t-p[i-1][2])/(p[i][2]-p[i-1][2]||1))
  return [p[i-1][0]*(1-w)+p[i][0]*w,p[i-1][1]*(1-w)+p[i][1]*w,t]
}
