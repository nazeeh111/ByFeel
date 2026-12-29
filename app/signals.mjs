import {picture} from './encode.mjs'
// Purposefully small sensor front end. Frame deltas are invitations to replay,
// not action classes. All inputs are local. No transcripts or biometric features.
export const W=64,H=40
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const average=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0
const qtile=(v,f)=>v.slice().sort((a,b)=>a-b)[Math.floor((v.length-1)*f)] || 0

export function gray(rgba) {
  if(rgba.length!==W*H*4) throw Error('Unexpected image size')
  const pixels=new Int16Array(W*H)
  for(let i=0;i<pixels.length;i++) pixels[i]=(77*rgba[4*i]+150*rgba[4*i+1]+29*rgba[4*i+2])>>8
  return pixels
}

export function frameChange(a,b) {
  // Match a small camera translation on the rim. Discount uniform changes in
  // exposure before comparing the middle of the frame to the rim.
  let best=Infinity,off=0,bias=0
  for (let dy=-2;dy<=2;dy++) for(let dx=-3;dx<=3;dx++){
    const offset=dy*W+dx
    let sum=0,n=0,abs=0
    for(let y=3;y<H-3;y+=2) for(let x=4;x<W-4;x+=2) {
      if(y>9&&y<31&&x>12&&x<52) continue
      const j=y*W+x
      sum+=b[j]-a[j+offset]; n++
    }
    const delta=sum/n
    for(let y=3;y<H-3;y+=2) for(let x=4;x<W-4;x+=2) {
      if(y>9&&y<31&&x>12&&x<52) continue
      const j=y*W+x
      abs+=Math.min(55,Math.abs(b[j]-a[j+offset]-delta))
    }
    const cost=abs/n+.12*(Math.abs(dx)+Math.abs(dy))
    if(cost<best) {best=cost;off=offset;bias=delta}
  }
  const cells=new Float32Array(15),counts=new Uint16Array(15)
  let large=0,total=0
  for(let y=3;y<H-3;y++) for(let x=4;x<W-4;x++){
    const i=y*W+x
    const d=Math.abs(b[i]-a[i+off]-bias)
    const tile=Math.floor((y-3)*3/(H-6))*5+Math.floor((x-4)*5/(W-8))
    counts[tile]++
    cells[tile]+=Math.min(80,Math.max(0,d-4))
    total++
    if(d>38)large++
  }
  const sorted=Array.from(cells,(v,i)=>v/counts[i]).sort((a,b)=>b-a)
  const local=average(sorted.slice(0,4))
  const global=large/total>.42 || best>28 || Math.abs(bias)>40
  return {motion:global?0:Math.max(0,local-.5*best),unclear:global,shift:off!==0}
}

export function soundAt(data,sampleRate,time,seconds){
  const i0=Math.max(0,Math.floor((time-seconds/2)*sampleRate))
  const i1=Math.min(data.length,Math.ceil((time+seconds/2)*sampleRate))
  if(i1<=i0) return null
  let energy=0,rough=0,last=data[i0]
  for(let i=i0;i<i1;i++){
    const x=data[i]
    energy+=x*x; rough+=(x-last)**2; last=x
  }
  return {db:10*Math.log10(1e-9+energy/(i1-i0)),rough:Math.sqrt(rough/(energy+1e-8))}
}

export function findMoments(track,maxCount=3) {
  if(track.length<6) return []
  const dt=(track.at(-1).time-track[0].time)/(track.length-1)
  if(!(dt>0)) return []
  const win=limit(Math.round(.65/dt),2,6)
  const level=qtile(track.map(s=>s.motion),.75)
  const candidates=[]
  for(let i=win;i<=track.length-win;i++){
    const before=track.slice(i-win,i),after=track.slice(i,i+win)
    if([...before,...after].some(s=>s.unclear)) continue
    const a=average(before.map(s=>s.motion)), b=average(after.map(s=>s.motion))
    const dv=Math.abs(b-a)
    const motion=dv>=Math.max(2,level*.19) ? 2.5*(1-Math.exp(-dv/(level*1.25+7.5))) : 0
    let audio=0,up=false
    if([...before,...after].every(s=>s.audio)) {
      const dbA=average(before.map(s=>s.audio.db)),dbB=average(after.map(s=>s.audio.db))
      if(Math.max(dbA,dbB)>-54){
        const rough=Math.abs(average(before.map(s=>s.audio.rough))-average(after.map(s=>s.audio.rough)))
        up=dbB>dbA
        const change=Math.max(0,Math.abs(dbB-dbA)-3)/14+Math.max(0,rough-.12)*.8
        audio=2.5*(1-Math.exp(-change/2.5))
      }
    }
    const score=Math.max(audio,motion)+.45*Math.min(audio,motion)
    if(score<.32) continue
    const reason=audio>motion?(up?'louder':'quieter'):(a>b?'slower':'faster')
    candidates.push({time:Math.max(0,track[i].time-dt/2),reason,score})
  }
  const gap=Math.max(dt*2,Math.min(12,(track.at(-1).time-track[0].time)*.16),.65)
  const picked=[]
  for(const c of candidates.sort((a,b)=>b.score-a.score)){
    if(picked.every(p=>Math.abs(p.time-c.time)>=gap)) picked.push(c)
    if(picked.length>=maxCount) break
  }
  return picked.sort((a,b)=>a.time-b.time)
}

export const labels={slower:'Less movement',faster:'More movement',louder:'Sound picks up',quieter:'Sound drops',manual:'Chosen by you'}
export const prompts={
  slower:'Movement eased here. Did you stop to check something, or just pause?',
  faster:'Something moved more here. What made you change what you were doing?',
  louder:'The sound picked up. Did it come from the food, the tool or the room?',
  quieter:'It got quieter here. Did the sound tell you anything?',
  manual:'What told you to make a change here?'
}

export function videoSamples(start,end){
  const span=end-start
  if (!Number.isFinite(span) || span<=.2) throw Error('Choose a longer clip, or mark the moment by hand.')
  const count=limit(Math.ceil(span*7),10,156)
  return Array.from({length:count},(_,i)=>start+span*(i+.5)/count)
}

export function seek(video,t,signal) {
  return new Promise((resolve,reject)=>{
    if(signal?.aborted) return reject(new DOMException('Stopped','AbortError'))
    const time=limit(t,0,Math.max(0,video.duration-.025))
    if(video.copyReel){
      video.currentTime=time
      return resolve()
    }
    if(!video.seeking && video.readyState>=2 && Math.abs(video.currentTime-time)<.004) return resolve()
    const done=err=>{
      clearTimeout(timer)
      video.removeEventListener('seeked',ok)
      video.removeEventListener('error',fail)
      signal?.removeEventListener('abort',stop)
      if(err) reject(err);else resolve()
    }
    const ok=()=>done(), fail=()=>done(Error('Could not read this frame. Choose a moment manually.'))
    const stop=()=>done(new DOMException('Stopped','AbortError'))
    const timer=setTimeout(fail,6000)
    video.addEventListener('seeked',ok)
    video.addEventListener('error',fail)
    signal?.addEventListener('abort',stop)
    try {video.currentTime=time} catch(err) {done(err)}
  })
}

export async function soundFile(file,duration){
  if(!Number.isFinite(duration) || duration<=0 || !file || file.size>48*1024*1024 || duration>180) return null
  let context
  try {
    context=new OfflineAudioContext(1,1,16000)
    const audio=await context.decodeAudioData(await file.arrayBuffer())
    if(Math.abs(duration-audio.duration)>.7) return null
    return {data:audio.getChannelData(0),rate:audio.sampleRate}
  } catch {return null}
}

export async function readTake(video,file,start,end,signal,progress,onSound=null){
  const times=videoSamples(start,end)
  const dt=(end-start)/times.length
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const context=canvas.getContext('2d',{willReadFrequently:true})
  const sound=video.localSound??await soundFile(file,video.duration)
  if(!signal?.aborted && onSound)onSound(sound)
  let last
  const track=[]
  for(const [i,time] of times.entries()){
    await seek(video,time,signal)
    context.drawImage(video,0,0,W,H)
    const current=gray(context.getImageData(0,0,W,H).data)
    if(last) track.push({time,...frameChange(last,current),
      audio:sound?soundAt(sound.data,sound.rate,time,Math.min(.6,dt)):null})
    last=current
    progress(Math.round(100*(i+1)/times.length))
  }
  return {picks:findMoments(track),sound:!!sound,track,dt}
}

export function still(video) {
  if(!video.videoWidth || video.readyState<2) throw Error('Wait for the picture to appear.')
  const ratio=Math.min(1,560/Math.max(video.videoWidth,video.videoHeight))
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(video.videoWidth*ratio);canvas.height=Math.round(video.videoHeight*ratio)
  canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height)
  return picture(canvas,.76)
}
