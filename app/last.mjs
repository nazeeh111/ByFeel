const recentCapacity=48,recentLimit=6000

// Uniform centers were hard to improve on across the motion replays.
// Six sections, each with at most eight taps to choose from. A frame
// belongs to exactly one section. The display never invents a picture.
export function lastSections(n){
  if(!Number.isInteger(n)||n<1||n>recentCapacity)throw Error('Choose one short passage.')
  const count=Math.min(n,6)
  return Array.from({length:count},(_,i)=>({
    start:Math.round(i*n/count),end:Math.round((i+1)*n/count),
    index:Math.floor((i+.5)*n/count)
  }))
}

export function backwardTimes(at,duration){
  if(!Number.isFinite(at)||!Number.isFinite(duration)||duration<=0||at<0||at>duration)
    throw Error('Choose a point in this recording.')
  const end=Math.min(at,Math.max(0,duration-.025))
  const count=Math.min(recentCapacity,Math.floor(end*8+1e-8)+1)
  return Array.from({length:count},(_,i)=>end-(count-1-i)/8).map(t=>Math.max(0,t))
}

export function discardStills(samples){
  for(const {canvas} of samples){
    canvas.width=0
    canvas.height=0
  }
  samples.length=0
}

// Hold silent previews, never a media file. Clear pixels on eviction.
// Timestamp the actual observations. Do not fill a gap with duplicate pictures.
export function lastSeconds(){
  let list=[]
  function expire(now){
    if(list.length&&(now-list.at(-1).at>500||now<list.at(-1).at))discardStills(list)
    while(list.length&&now-list[0].at>recentLimit)discardStills(list.splice(0,1))
  }
  function measure(){
    return {count:list.length,span:list.length?list.at(-1).at-list[0].at:0}
  }
  return {
    append(at,canvas){
      expire(at)
      if(list.length&&(canvas.width!==list[0].canvas.width||canvas.height!==list[0].canvas.height))
        discardStills(list)
      if(!Number.isSafeInteger(at)||at<0||!canvas.width||!canvas.height||Math.max(canvas.width,canvas.height)>320||
         (list.length&&at<=list.at(-1).at)){
        discardStills([{canvas}])
        return measure()
      }
      if(list.length===recentCapacity)discardStills(list.splice(0,1))
      list.push({at,canvas})
      return measure()
    },
    read(now){expire(now);return measure()},
    take(now){expire(now);const rows=list;list=[];return rows},
    clear(){discardStills(list)}
  }
}

export function lastFrame(video){
  const w=video.videoWidth,h=video.videoHeight
  if(!w||!h||video.readyState<2)throw Error('Wait for the first picture.')
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,320/Math.max(w,h))
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
  canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height)
  return canvas
}

// Only start() may request the camera. Disposing even a pending request
// invalidates the session. A later grant is closed before attaching it.
export function cameraRoll({devices,video,host,view,onState,dead,clock=()=>Math.round(performance.now()),
  capture=lastFrame,timers=globalThis}){
  const recent=lastSeconds()
  let stream=null,open=false,closed=false,expiry=null,tick=null
  const trackStop=s=>{for(const track of s?.getTracks()||[]){
    track.removeEventListener('ended',ended)
    track.removeEventListener('mute',ended)
    track.stop()
  }}
  const ended=()=>finish('Camera interrupted. The temporary pictures were discarded.')
  const hidden=()=>{if(host.hidden)finish('Camera off. Switching away cleared the pictures.')}
  const leaving=()=>finish('Camera off. The temporary pictures were discarded.')
  function finish(message='',keep=false){
    if(closed)return []
    closed=true
    timers.clearTimeout(expiry);timers.clearInterval(tick)
    host.removeEventListener('visibilitychange',hidden)
    view.removeEventListener('pagehide',leaving)
    host.removeEventListener('freeze',leaving)
    trackStop(stream);stream=null
    video.pause();video.srcObject=null
    const rows=keep?recent.take(clock()):[]
    recent.clear()
    if(message)dead(message)
    return rows
  }
  function sample(){
    if(closed)return
    if(host.hidden)return hidden()
    const now=clock()
    if(video.readyState<2||!video.videoWidth||!video.videoHeight){
      onState(recent.read(now))
      return
    }
    try{onState(recent.append(now,capture(video)))}
    catch{finish('Could not read the camera. Try a saved recording.')}
  }
  return {
    async start(){
      if(open||closed)return
      open=true
      if(host.hidden)return hidden()
      host.addEventListener('visibilitychange',hidden)
      view.addEventListener('pagehide',leaving)
      host.addEventListener('freeze',leaving)
      expiry=timers.setTimeout(()=>finish('Camera off after two minutes. No pictures kept.'),120000)
      try{
        const result=await devices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},
          width:{ideal:640},height:{ideal:480}}})
        if(closed){trackStop(result);return}
        stream=result
        if(host.hidden)return hidden()
        const tracks=stream.getTracks()
        if(!tracks.length||tracks.some(t=>t.kind!=='video'||t.readyState==='ended'))return ended()
        for(const track of tracks){
          track.addEventListener('ended',ended,{once:true})
          track.addEventListener('mute',ended,{once:true})
        }
        video.srcObject=stream
        await video.play()
        if(closed)return
        sample()
        if(!closed)tick=timers.setInterval(sample,125)
      }catch{
        finish('Camera unavailable. Choose a recording instead, or continue in words.')
      }
    },
    take:()=>finish('',true),
    discard:()=>finish()
  }
}
