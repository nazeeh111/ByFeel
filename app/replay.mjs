import {$,$$,esc,stamp,btn,bind,modal,panelError,errorAt} from './ui.mjs'
import {picture} from './encode.mjs'
import {insideTime} from './closer.mjs'
import {seek} from './signals.mjs'

export function replayWindow(end,at,span=2.2){
  if(!Number.isFinite(span)||span<.5||span>660)throw Error('Use a span between half a second and eleven minutes.')
  if(!Number.isFinite(end)||!Number.isFinite(at)||end<.5||at<0||at>end)throw Error('Use a recording of at least half a second.')
  // The nearest tick on an independent grid can show another frame. Build
  // around the requested instant itself. Fit the widest regular spacing
  // allowed on both sides. Prefer seven pictures of lead-in when possible.
  const endTime=end-.025,anchor=Math.min(at,endTime)
  let mark=0,step=-1
  for(let k=0;k<12;k++){
    const dt=Math.min(span/11,k?anchor/k:Infinity,k<11?(endTime-anchor)/(11-k):Infinity)
    if(dt>step||(dt===step&&Math.abs(k-7)<Math.abs(mark-7))){mark=k;step=dt}
  }
  const times=Array.from({length:12},(_,i)=>Math.max(0,Math.min(endTime,anchor+(i-mark)*step)))
  return {times,mark,interval:Math.round(1000*step)}
}
export function roi(width,height,zoom,x,y) {
  if(![width,height,zoom,x,y].every(Number.isFinite)||width<1||height<1||zoom<1||zoom>4||x<0||x>1||y<0||y>1)
    throw Error('Choose a valid crop.')
  const w=width/zoom,h=height/zoom
  return {left:x*(width-w),top:y*(height-h),w,h}
}
export function replayBlock(r,caption){
  return `<div class="filmStrip stack tight">
    <figure>
      <img class="keyframe" alt="${esc(caption)}" src="${esc(r.images[r.mark])}">
      <figcaption>Silent replay · <span class="replayPosition">At the change</span></figcaption>
    </figure>
    <div class="noPrint stack tight">
      <label class="filmScrub">Step through the move<input aria-label="Replay frame" type="range" min="0" max="${r.images.length-1}" value="${r.mark}"></label>
      <div class="actions">${btn(r.interval>400?'Play as steps':'Play slowly','slow','secondary','play')}${btn('Jump to cue','jump','plain')}</div>
    </div></div>`
}
export function hookReplay(el,r){
  const slider=$('.filmScrub input',el),image=$('img',el),pos=$('.replayPosition',el),b=$('[data-act=slow]',el)
  let timer
  function show(i){
    slider.value=i
    image.src=r.images[i]
    const delta=(i-r.mark)*r.interval/1000
    pos.textContent=i===r.mark?(r.calls?'Selected frame':'At the change'):Math.abs(delta).toFixed(2)+' s '+(delta<0?'before':'after')
    slider.setAttribute('aria-valuetext',pos.textContent)
  }
  function stop(){
    clearInterval(timer);timer=null
    b.textContent=r.interval>400?'Play as steps':'Play slowly'
  }
  slider.oninput=()=>{stop();show(+slider.value)}
  bind({jump:()=>{stop();show(r.mark)},slow:()=>{
    if(timer)return stop()
    let frame=0;show(0);b.textContent='Pause'
    timer=setInterval(()=>{
      if(!el.isConnected||frame>=r.images.length-1){stop();return}
      show(++frame)
    },Math.min(800,Math.max(160,2*r.interval)))
  }},el)
  show(r.mark)
  return stop
}
export function wireReplays(root,ms){
  const elements=$$('.filmStrip',root)
  const clips=ms.filter(m=>m.replay)
  return elements.map((el,i)=>hookReplay(el,clips[i].replay))
}

export function chooseReplay(video,at,save,asking=false){
  const spans=[.66,2.2,5.5,11,22,55,110,330,660].filter((x,i,a)=>i===0||x===2.2||a[i-1]<video.duration-.04)
  const signal=new AbortController(),previous=video.currentTime
  let active=true,stop=()=>{}
  video.pause()
  const d=modal('Keep a silent replay',`<div class="stack tight" id="trim">
      <p>Keep the tool and the food in view. Crop out faces, labels and anything you’d like to keep private. Check all twelve pictures before saving.</p>
      <canvas class="trackFrame" id="cropView" aria-label="Preview of the selected area"></canvas>
      <label>How much time should the pictures cover?<select id="span">
        ${spans.map(x=>`<option value="${x}" ${x===2.2?'selected':''}>${x>=110?x/60===11?'11 minutes':x===330?'5½ minutes':'1 min 50 s':x+' seconds'}${x===2.2?' · One movement':''}</option>`).join('')}</select></label>
      <p class="small" id="windowLabel" role="status"></p>
      <label>Zoom<input name="zoom" type="range" min="1" max="4" step=".05" value="1.35"></label>
      <div class="pair"><label>Across<input name="across" type="range" min="0" max="100" value="50"></label><label>Down<input name="down" type="range" min="0" max="100" value="50"></label></div>
      ${btn('Preview all frames','make','primary')}<p class="small" id="building" role="status"></p></div>
    <div id="stripReview" hidden></div>${panelError}`,()=>{
      active=false;signal.abort();stop()
      if(video.isConnected)video.currentTime=previous
    })
  const main=$('#trim',d),review=$('#stripReview',d),err=$('.error',d)
  const canvas=$('#cropView',d),ctx=canvas.getContext('2d')
  const f=Math.min(1,320/Math.max(video.videoWidth,video.videoHeight))
  canvas.width=Math.max(1,Math.round(video.videoWidth*f))
  canvas.height=Math.max(1,Math.round(video.videoHeight*f))
  function render(){
    const v=s=>Number($('[name='+s+']',main).value)
    const cut=roi(video.videoWidth,video.videoHeight,v('zoom'),v('across')/100,v('down')/100)
    ctx.drawImage(video,cut.left,cut.top,cut.w,cut.h,0,0,canvas.width,canvas.height)
  }
  const span=$('#span',main)
  const getWindow=()=>replayWindow(video.duration,at,Number(span.value))
  span.onchange=()=>{
    if(video.duration<.5)return
    const {times}=getWindow()
    $('#windowLabel',main).textContent='12 pictures from '+stamp(times[0])+' to '+stamp(times.at(-1))+'. Choose one change and check the full sequence.'
  }
  span.onchange()
  const button=$('[data-act=make]',main)
  button.disabled=true
  seek(video,at,signal.signal).then(()=>{if(active){render();button.disabled=false}}).catch(()=>{
    if(active)errorAt(err,'This frame is unavailable. Choose a different moment.')
  })
  $$('input',main).forEach(el=>el.oninput=render)
  bind({make:async()=>{
    try{
      err.hidden=true
      const {times,mark,interval}=getWindow()
      const images=[]
      for(const el of $$('input,button,select',main))el.disabled=true
      for(const t of times){
        $('#building',main).textContent='Reading frame '+(images.length+1)+' of '+times.length
        await seek(video,t,signal.signal)
        if(!active)return
        render()
        const data=picture(canvas,.65)
        if(data.length>72000)throw Error('The pictures are too detailed. Try a tighter crop.')
        images.push(data)
      }
      const r={images,mark,interval}
      main.hidden=true;review.hidden=false
      review.innerHTML=`<div class="stack">
        ${replayBlock(r,'Cropped view of the selected moment')}
        <div class="stripGrid">${images.map((src,i)=>`<img src="${esc(src)}" alt="Frame ${i+1}">`).join('')}</div>
        <label class="check"><input type="checkbox" id="permit">I have permission to keep these pictures and checked the whole crop.</label>
        <div class="actions">${btn(asking?'Use these pictures':'Keep replay','use','primary')}${btn('Adjust crop','change','link')}</div></div>`
      stop=hookReplay($('.filmStrip',review),r)
      bind({
        use:()=>{
          if(!$('#permit',review).checked)return errorAt(err,'Confirm permission and check the crop before keeping it.')
          // A request only lives while the original recording is open. Use
          // the same crop and a fresh signal independent of this dialog.
          const probe=async(positions,request,stopSignal)=>{
            const t=insideTime(times,positions,request)
            await seek(video,t,stopSignal)
            if(stopSignal.aborted)throw new DOMException('Stopped','AbortError')
            render()
            const photo=picture(canvas,.65)
            if(photo.length>72000)throw Error('This picture is too detailed to keep. Try a tighter crop.')
            return photo
          }
          d.close();save(r,asking?probe:null)
        },
        change:async()=>{
          stop();err.hidden=true;review.hidden=true;review.replaceChildren()
          main.hidden=false;button.disabled=true
          try{await seek(video,at,signal.signal);if(active){render();button.disabled=false}}
          catch{if(active)errorAt(err,'Could not load the selected frame.')}
        }
      },review)
    }catch(e){
      if(active)errorAt(err,e.message)
    }finally{
      if(active){$('#building',main).textContent='';for(const el of $$('input,button,select',main))el.disabled=false}
    }
  }},main)
}

export function replayEditor(root,clip,change){
  root.innerHTML=`<div class="stack tight">${btn('Crop a silent replay','clip','secondary','film')}
    <p class="small">Optional. Keep twelve small pictures around this moment. You choose whether to pass them on.</p></div>`
  bind({clip:()=>{
    const {video,at}=clip()
    chooseReplay(video,at,r=>{
      change(r)
      root.innerHTML=`<div class="stack tight">${replayBlock(r,'Your cropped replay')}${btn('Remove replay','remove','link')}</div>`
      const stop=hookReplay($('.filmStrip',root),r)
      bind({remove:()=>{stop();change(null);replayEditor(root,clip,change)}},root)
    })
  }},root)
}

export function syncIndex(replay,i,marker,speed=1){
  return marker+(i-replay.mark)*replay.interval/1000*speed
}
export function compareReplay(m) {
  const r=m.replay
  let url='',ctrl=null,active=true
  const d=modal('Compare at the change',`<div class="stack tight">
    <p>Film your attempt from a similar angle. Pause at the moment you made the move. Scrub both versions together, even if one took longer.</p>
    <p class="note">${esc(m.cue)}</p>
    <label class="check"><input id="permission" type="checkbox">I have permission to check this clip here.</label>
    <label>My attempt<input type="file" accept="video/*" id="mineFile" disabled></label>
    <div class="pair" id="twoClips">
      <figure><img id="makerFrame" alt="${esc(m.cue)}" src="${esc(r.images[r.mark])}"><figcaption>Maker</figcaption></figure>
      <figure><video controls muted playsinline id="mineVideo" aria-label="My attempt" hidden></video><figcaption id="myCaption">Your attempt</figcaption></figure>
    </div>
    ${btn('Line up this moment','match','primary')}
    <div id="together" class="stack tight" hidden>
      <label>Step through together<input aria-label="Linked frame" type="range" id="both" min="0" max="${r.images.length-1}" value="${r.mark}"></label>
      <label>My move took<select id="scale"><option value="1">About the same time</option><option value="0.5">Half as long</option><option value="1.5">Half as much time again</option><option value="2">Twice as long</option></select></label>
      <p id="syncLabel" role="status" class="small"></p>
      <p>${esc(m.action)}</p>${btn('Pick a different moment','free','plain')}
    </div>${panelError}
    <p class="small">Your attempt is discarded when you close this view.</p></div>`,()=>{active=false;release()})
  const v=$('#mineVideo',d),file=$('#mineFile',d),match=$('[data-act=match]',d)
  const both=$('#both',d),scale=$('#scale',d),panel=$('#together',d),error=$('.error',d)
  let at=0
  match.disabled=true
  function release(){
    ctrl?.abort()
    v.pause();v.onerror=v.onloadedmetadata=null;v.removeAttribute('src');v.load()
    if(url)URL.revokeObjectURL(url)
    url=''
  }
  function free(){
    ctrl?.abort();v.controls=true;panel.hidden=true;match.hidden=false
    $('#makerFrame',d).src=r.images[r.mark]
    $('#myCaption',d).textContent='Your attempt'
  }
  $('#permission',d).onchange=e=>{
    file.disabled=!e.target.checked
    if(file.disabled){file.value='';release();free();v.hidden=true;match.disabled=true}
  }
  file.onchange=()=>{
    release();free();error.hidden=true;v.hidden=true;match.disabled=true
    if(file.disabled||!file.files[0])return
    v.onerror=()=>errorAt(error,'Your recording could not be opened. Try an MP4 file.')
    v.onloadedmetadata=()=>{v.hidden=false;match.disabled=!Number.isFinite(v.duration)}
    v.src=url=URL.createObjectURL(file.files[0])
  }
  async function show(){
    ctrl?.abort();ctrl=new AbortController()
    const signal=ctrl.signal,i=+both.value
    const time=syncIndex(r,i,at,+scale.value)
    $('#makerFrame',d).src=r.images[i]
    $('#syncLabel',d).textContent=i===r.mark?'At the change':i<r.mark?'Before the change':'After the change'
    const visible=time>=0&&time<=v.duration
    v.hidden=!visible
    $('#myCaption',d).textContent=visible?'You · '+stamp(time):'Outside your clip'
    if(visible)try{await seek(v,time,signal)}
    catch{if(active&&!signal.aborted)errorAt(error,'Could not read this frame.')}
  }
  both.oninput=show;scale.onchange=show
  bind({match:()=>{
    v.pause();at=v.currentTime
    v.controls=false;both.value=r.mark;panel.hidden=false;match.hidden=true;show()
  },free:()=>{free();v.hidden=false}},d)
}
