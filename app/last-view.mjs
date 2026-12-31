import {$,$$,btn,bind,modal,errorAt,panelError} from './ui.mjs'
import {cameraRoll,lastSections,backwardTimes,lastFrame,discardStills} from './last.mjs'
import {seek} from './signals.mjs'

const recentSeconds=ms=>ms<5?'Now':(ms/1000).toFixed(2)+' s earlier'

// Keep the samples and their timestamps together. The first view points
// to sections. The second shows every frame in the chosen section.
function browseLast(d,rows,end,pick,fromCamera){
  const groups=lastSections(rows.length),main=$('.lastBody',d)
  const earlier=i=>recentSeconds(Math.max(0,end-rows[i].at))
  const strip=(ids,section)=>`<div class="lastGrid${section?' expanded':''}">${ids.map(i=>
    `<button type="button" data-last="${i}"><span>${earlier(i)}</span></button>`).join('')}</div>`
  function show(selected=null){
    $('#dialogTitle',d).textContent=selected?'Pick the exact picture':'When did it happen?'
    const ids=selected?Array.from({length:selected.end-selected.start},(_,i)=>i+selected.start):
      groups.map(g=>g.index)
    main.innerHTML=`<p class="kicker">${fromCamera?'Camera off · Silent pictures':'Recording paused'} · ${rows.length} samples</p>
      <p>${selected?'Choose the picture closest to the change.':'Each picture stands for a short stretch. Tap one to see the moments around it.'}</p>
      ${strip(ids,selected)}${selected?btn('All sections','lastAll','secondary','back'):''}
      <p class="small">Times are estimates. ${fromCamera?'Choose a picture to use this short passage in memory. Leaving discards it.':'Closing without a choice returns you to the starting point.'}</p>
      ${btn(fromCamera?'Discard pictures':'Cancel','lastCancel','plain')}`
    $$('[data-last]',main).forEach((b,k)=>{
      const i=ids[k],canvas=rows[i].canvas
      canvas.setAttribute('aria-hidden','true')
      b.prepend(canvas)
      b.setAttribute('aria-label',(selected?'Picture ':'Section ')+(k+1)+', '+earlier(i))
      b.onclick=()=>selected?pick(i):show(groups[k])
    })
    bind({lastAll:()=>show(),lastCancel:()=>d.close()},main)
    d.scrollTop=0
    $('#dialogTitle',d).tabIndex=-1
    $('#dialogTitle',d).focus({preventScroll:true})
  }
  show()
}

export function catchMoment(onPick){
  let controller=null,rows=[],passed=false
  function clear(){
    controller?.discard()
    if(!passed)discardStills(rows)
  }
  const d=modal('Catch it after it happens',`<div class="stack lastBody">
    <p>Point the camera at the work. When you notice a decision, tap “That was it.” You can look back up to six seconds.</p>
    <div class="note">Silent pictures stay in memory. Older ones drop out as you go. The camera stops when you tap, close this view, switch away or reach two minutes.</div>
    <label class="check"><input type="checkbox" id="cameraConsent"><span>Everyone in view agrees. I’ve kept private details out of the frame.</span></label>
    <div class="actions">${btn('Start camera','lastStart','primary','film')}${btn('Cancel','lastCancel','plain')}</div>
    <p class="small">No microphone. If this browser can’t use the camera, choose a phone video and use “Look back 6 seconds.”</p>
    ${panelError}</div>`,clear)
  d.addEventListener('cancel',clear,{once:true})
  $('#close',d).addEventListener('click',clear,{capture:true,once:true})
  const body=$('.lastBody',d)
  const cancel=()=>{clear();if(d.open)d.close()}
  const unavailable=message=>{
    if(!d.open)return
    $('#dialogTitle',d).textContent='Use a recording'
    body.innerHTML=`<p role="status"></p>${btn('Back to capture','lastCancel','secondary','back')}`
    $('p',body).textContent=message
    bind({lastCancel:cancel},body)
    $('button',body).focus()
  }
  const start=$('[data-act=lastStart]',body)
  start.disabled=true
  $('#cameraConsent',body).onchange=e=>{start.disabled=!e.target.checked}
  bind({lastCancel:cancel,lastStart:()=>{
    if(controller||!d.open||!$('#cameraConsent',d)?.checked)return
    if(!navigator.mediaDevices?.getUserMedia||window.top!==window||document.hidden)
      return unavailable('This view can’t open the camera. Choose a short recording and use “Look back 6 seconds.”')
    $('#dialogTitle',d).textContent='Watch for the change'
    body.innerHTML=`<video muted playsinline autoplay id="lastPreview" aria-label="Live silent camera preview"></video>
      <p role="status" id="cameraStatus">Waiting for the camera…</p>
      ${btn('That was it','lastStop','primary','check')}
      ${btn('Stop and discard','lastCancel','secondary')}`
    const stop=$('[data-act=lastStop]',body),status=$('#cameraStatus',body)
    stop.disabled=true
    controller=cameraRoll({devices:navigator.mediaDevices,video:$('#lastPreview',body),host:document,view:window,
      dead:unavailable,onState:({count,span})=>{
        if(!d.open)return clear()
        stop.disabled=count<4||span<500
        const line=stop.disabled?'Camera on · waiting for a steady picture':
          'Camera on · up to '+Math.min(6,Math.max(1,Math.ceil(span/1000)))+' seconds available'
        if(status.textContent!==line)status.textContent=line
      }})
    bind({lastCancel:cancel,lastStop:()=>{
      if(stop.disabled||!d.open)return
      stop.disabled=true
      const at=Math.round(performance.now())
      rows=controller.take()
      if(rows.length<4||rows.at(-1).at-rows[0].at<500){
        discardStills(rows)
        return unavailable('Too few recent pictures. Try again or use a saved recording.')
      }
      browseLast(d,rows,at,index=>{
        if(!d.open||passed)return
        passed=true
        d.close()
        onPick(rows,index)
      },true)
    }},body)
    controller.start()
  }},body)
  return cancel
}

export async function lookBack(video,chosen){
  video.pause()
  const at=video.currentTime
  const times=backwardTimes(at,video.duration)
  const request=new AbortController()
  const rows=[]
  let decided=false
  const d=modal('Look back 6 seconds',`<div class="stack lastBody">
    <p id="lookingBack" role="status">Reading the moments before you paused…</p>
    <progress max="${times.length}" value="0" aria-label="Reading earlier pictures"></progress>
    ${btn('Cancel','lastCancel','secondary')}${panelError}</div>`,()=>{
      request.abort()
      discardStills(rows)
      if(!decided&&video.isConnected)video.currentTime=at
    })
  bind({lastCancel:()=>d.close()},d)
  try{
    if(times.length<4)throw Error('Play a little farther, then pause just after the change.')
    for(const t of times){
      await seek(video,t,request.signal)
      if(!d.open||request.signal.aborted)return
      rows.push({at:Math.round(t*1000),canvas:lastFrame(video)})
      $('progress',d).value=rows.length
    }
    browseLast(d,rows,Math.round(at*1000),index=>{
      if(!d.open||decided)return
      decided=true
      d.close()
      if(video.isConnected)chosen(times[index])
    },false)
  }catch{
    if(!d.open)return
    discardStills(rows)
    $('#lookingBack',d).hidden=true
    $('progress',d).hidden=true
    errorAt($('.error',d),times.length<4?'Play a little farther, then pause just after the change.':
      'These pictures could not be read. Move the playhead to your moment by hand.')
  }
}
