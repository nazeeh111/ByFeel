import {frame} from './book.mjs'

// A bounded, frame-addressable input. The optional soundtrack is never
// copied as a unit. Shares and the notebook only
// receive re-encoded selections. Never put the raw reel in a lesson.
export const clipFormat='by-feel/clip-1'
export function checkedReel(reel){
  const bad=()=>{throw Error('Use a BY FEEL frame file with 4 to 160 pictures at 8 frames per second.')}
  if(!reel||reel.format!==clipFormat||reel.fps!==8||
    !Array.isArray(reel.images)||reel.images.length<4||reel.images.length>160||
    Object.keys(reel).some(k=>!['format','fps','images','pcm16'].includes(k)))bad()
  if(reel.pcm16!==undefined){
    const s=reel.pcm16
    if(typeof s!=='string'||s.length>853336||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))bad()
    const count=atob(s).length
    if(count%2||Math.abs(count/32000-reel.images.length/reel.fps)>.15)bad()
  }
  let n=0
  for(const img of reel.images){
    n+=frame(img).length
    if(n>9000000)bad()
  }
  return reel
}

export function reelAudio(reel){
  if(!reel.pcm16)return null
  const bytes=atob(reel.pcm16)
  const data=new Float32Array(bytes.length/2)
  for(let i=0;i<data.length;i++){
    const value=bytes.charCodeAt(2*i)+bytes.charCodeAt(2*i+1)*256
    data[i]=(value>=32768?value-65536:value)/32768
  }
  return {data,rate:16000}
}
export async function openReel(raw){
  const reel=checkedReel(raw)
  const images=await Promise.all(reel.images.map(async url=>{
    const el=new Image()
    el.src=url
    await el.decode()
    return el
  }))
  const {naturalWidth:w,naturalHeight:h}=images[0]
  if(!w||!h||Math.max(w,h)>384||images.some(i=>i.naturalWidth!==w||i.naturalHeight!==h))
    throw Error('These frames have different sizes or are too large.')
  return reelPlayer(images,reel.fps,w,h,reelAudio(reel))
}

function reelPlayer(images,fps,w,h,sound){
  const player=document.createElement('canvas')
  player.width=w;player.height=h
  player.className='reel'
  player.setAttribute('aria-label','Muted recording. Use the buttons or the slider to move through it.')
  const ctx=player.getContext('2d')
  const end=images.length/fps
  let t=0,timer=null
  function paint(time){
    t=Math.max(0,Math.min(end,time))
    ctx.drawImage(images[Math.min(images.length-1,Math.floor(t*fps))],0,0)
    player.dispatchEvent(new Event('timeupdate'))
  }
  function pause(){
    clearInterval(timer);timer=null
  }
  Object.defineProperties(player,{
    currentTime:{get:()=>t,set:paint},paused:{get:()=>timer===null},
    duration:{value:end},videoWidth:{value:w},videoHeight:{value:h},readyState:{value:4},
    framePeriod:{value:1/fps},localSound:{value:sound},copyReel:{value:()=>reelPlayer(images,fps,w,h,sound)},
    pause:{value:pause},load:{value:pause},play:{value:async()=>{
      pause()
      if(t>=end-.01)t=0
      const start=performance.now()-t*1000
      timer=setInterval(()=>{
        if(!player.isConnected)return pause()
        paint((performance.now()-start)/1000)
        if(t>=end)pause()
      },1000/fps)
    }}
  })
  paint(0)
  return player
}
