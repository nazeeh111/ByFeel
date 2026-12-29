// Offline, retrospective cue for one continuous cool-water pour into an open,
// straight-sided cup. No volume, remaining capacity or live stop prediction.
// A moving resonance can be easier to hear than to name. With f ∝ 1/(L+c),
// the fraction (1/f0 - 1/f) / (1/f0 - 1/f1) cancels the fixed end correction,
// sound speed and unit scale. It refers only to the observed interval.

function quantile(xs,f) {
  const a=Array.from(xs).sort((u,v)=>u-v)
  return a[Math.floor((a.length-1)*f)]
}
function fftPower(samples,at,size) {
  const real=new Float64Array(size),imag=new Float64Array(size)
  for(let i=0,j=0;i<size;i++){
    real[j]=samples[at+i]*(.5-.5*Math.cos(2*Math.PI*i/(size-1)))
    let b=size>>1
    for(;j&b;b>>=1)j^=b
    j^=b
  }
  for(let n=2;n<=size;n<<=1){
    const c=Math.cos(-2*Math.PI/n),s=Math.sin(-2*Math.PI/n)
    for(let start=0;start<size;start+=n){
      let x=1,y=0
      for(let i=start;i<start+(n>>1);i++){
        const j=i+(n>>1)
        const a=x*real[j]-y*imag[j],b=x*imag[j]+y*real[j]
        real[j]=real[i]-a;imag[j]=imag[i]-b
        real[i]+=a;imag[i]+=b
        const next=x*c-y*s
        y=x*s+y*c;x=next
      }
    }
  }
  const power=new Float64Array(size/2)
  for(let i=0;i<power.length;i++)power[i]=real[i]**2+imag[i]**2
  return power
}

function tones(samples,start,rate,size){
  const p=fftPower(samples,start,size)
  const df=rate/size,first=Math.ceil(225/df),last=Math.floor(2700/df)
  let energy=0
  for(let j=first;j<=last;j++)energy+=p[j]
  const level=10*Math.log10(energy/(size*size)+1e-14)
  const floor=quantile(p.subarray(first,last),.5)
  const peaks=[]
  for(let j=first;j<=last;j++){
    if(p[j]<p[j-1]||p[j]<=p[j+1])continue
    const a=Math.log(p[j-1]+1e-12),b=Math.log(p[j]+1e-12),c=Math.log(p[j+1]+1e-12)
    const frac=(a-c)/(2*(a+c-2*b)||1)
    const freq=(j+frac)*df
    const salience=10*Math.log10((p[j-1]+p[j]+p[j+1]+1e-14)/(3*floor+1e-14))
    const share=(p[j-1]+p[j]+p[j+1])/(energy+1e-12)
    if(salience<6 || share<.009)continue
    peaks.push({freq,share,score:Math.min(22,salience)*.055+Math.min(1.1,share*4)})
  }
  return {level,time:(start+.5*size)/rate,peaks:peaks.sort((a,b)=>b.score-a.score).slice(0,16)}
}

// Retain either pitch direction in the search. Requiring upward continuity
// here would manufacture a rise out of the upper peaks of broadband noise.
export function trackPour(samples,rate=16000) {
  const reject=message=>({ok:false,message})
  if (!samples || !Number.isFinite(rate)||rate<8000||rate>96000||samples.length/rate<2||samples.length/rate>46)
    return reject('Use one uninterrupted pour between 2 and 45 seconds with the sound on.')
  const size=2**Math.round(Math.log2(rate*.128))
  const frames=[]
  for(let i=0;i+size<=samples.length;i+=Math.round(.08*rate))frames.push(tones(samples,i,rate,size))
  const loud=quantile(frames.map(f=>f.level),.95)
  if(loud< -64)return reject('The recording is too quiet. Move the phone closer or mark a visible cue.')
  const active=frames.map(f=>f.level>Math.max(loud-29,-80))
  const from=active.indexOf(true),to=active.lastIndexOf(true)
  if(from<0||to-from<18||active.filter(Boolean).length/(to-from+1)<.79)
    return reject('The sound breaks up. Record one continuous pour without talking or stopping.')
  const layers=[]
  let best=null
  for(let i=from;i<=to;i++){
    const next=[]
    if(active[i])for(const peak of frames[i].peaks){
      let prior=null,value=0
      for(let gap=1;gap<=4 && gap<=layers.length;gap++){
        for(const q of layers[layers.length-gap]){
          const df=Math.abs(Math.log(peak.freq/q.freq))
          if(df>.095*gap)continue
          const score=q.value-11*df-.48*(gap-1)
          if(score>value){value=score;prior=q}
        }
      }
      const node={...peak,prior,time:frames[i].time,value:value+peak.score-.29}
      next.push(node)
      if(!best||node.value>best.value)best=node
    }
    layers.push(next)
  }
  const path=[]
  for(let p=best;p;p=p.prior)path.push({time:p.time,freq:p.freq,share:p.share})
  path.reverse()
  if(path.length<18||path.length/(to-from+1)<.6||quantile(path.map(p=>p.share),.5)<.052)
    return reject('No persistent pitch stood out. Use the water line instead.')
  const hz=path.map((p,i)=>quantile(path.slice(Math.max(0,i-2),i+3).map(v=>v.freq),.5))
  const start=quantile(hz.slice(0,4),.5),end=quantile(hz.slice(-4),.5)
  if(!(end/start>1.32 && end/start<7))return reject('No clear rise in pitch. Use a visible water line or listen again.')
  const initial=1/start,span=initial-1/end
  const points=path.map(({time},i)=>({time,hz:hz[i],part:(initial-1/hz[i])/span}))
  let worst=0,mx=-Infinity
  for(const p of points) {mx=Math.max(mx,p.part);worst=Math.max(worst,mx-p.part)}
  if(worst>.2 || points.at(-1).time-points[0].time<1.6)
    return reject('The pitch doubles back. Compare the visible levels instead.')
  const buckets=new Set(points.map(p=>Math.floor(p.part*10)))
  if(buckets.size<8)return reject('The pitch jumps abruptly. Check the recording for cuts.')
  return {ok:true,startHz:start,endHz:end,points,begin:points[0].time,end:points.at(-1).time,
    coverage:path.length/(to-from+1),worst}
}

export function pitchOnly(trace,time) {
  if(!trace?.ok || !Number.isFinite(time) || time<trace.begin || time>trace.end)return null
  const near=trace.points.filter(p=>Math.abs(p.time-time)<=.2).map(p=>p.part)
  if(near.length<3)return null
  const part=quantile(near,.5)
  if(part<.04 || part>.96||Math.max(...near)-Math.min(...near)>.22)return null
  return Math.round(part*100)
}

// Blend only after the sound passes every gate. When many samples are missing
// or the pitch doubles back, a steady-flow baseline is useful regularization.
// High-coverage, consistently rising tracks can carry changes in pour speed.
export function pitchWeight(trace) {
  return .5+.5*Math.min(1,Math.max(0,(trace.coverage-.80)/.15))*Math.min(1,Math.max(0,(.08-trace.worst)/.05))
}
export function atPour(trace,time) {
  const pitch=pitchOnly(trace,time)
  if(pitch===null)return null
  const w=pitchWeight(trace)
  const clock=100*(time-trace.begin)/(trace.end-trace.begin)
  return Math.round(pitch*w+clock*(1-w))
}
