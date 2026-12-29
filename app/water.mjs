import {$,esc,btn,bind,stamp,panelError,errorAt} from './ui.mjs'
import {trackPour,atPour,pitchWeight} from './pour.mjs'
import {soundFile} from './signals.mjs'

export const waterInstruction='Pour cool water between two marks on an open, straight-sided cup. Ease the stream before the second mark.'
export const waterGuide='Use one continuous 2–45 second recording with sound. Keep the marks well below the rim, show the water line and keep the phone dry. Try this with cool water only.'
export function traceDisplay(trace,chosen){
  if(!trace?.ok)return `<p class="small">${esc(trace?.message||'No pitch reading. Use the visible line and your own judgment.')}</p>`
  const marker=atPour(trace,chosen)
  const x=t=>(10+300*(t-trace.begin)/(trace.end-trace.begin)).toFixed(1)
  const y=p=>(90-80*Math.max(0,Math.min(1,p))).toFixed(1)
  const blend=pitchWeight(trace)
  const line=trace.points.map(p=>x(p.time)+','+y(blend*p.part+(1-blend)*(p.time-trace.begin)/(trace.end-trace.begin))).join(' ')
  const summary=marker===null?'Move to a clear point inside the rising sound.':`At ${stamp(chosen)} · about ${marker}% through the tracked rise`
  return `<p class="kicker">Sound estimate · experimental</p>
    <svg viewBox="0 0 320 100" role="img" aria-label="Estimated relative water level over the tracked sound. ${summary}">
      <path d="M10 10h300M10 50h300M10 90h300" stroke="#b2beb3" stroke-width="1"/>
      <polyline stroke="#10574f" stroke-width="2.5" fill="none" points="${line}"/>
      ${marker!==null?`<path d="M${x(chosen)} 8v84" stroke="#222a27" stroke-dasharray="4 3"/><circle cx="${x(chosen)}" cy="${y(marker/100)}" r="5" fill="#222a27"/>`:''}
    </svg>
    <div class="row small"><span>Start · ${stamp(trace.begin)}</span><span>End · ${stamp(trace.end)}</span></div>
    <p>${summary}</p>
    <p class="small">The estimate combines rising pitch with elapsed time. It covers only the tracked part of the pour. Check both ends against the marks. It cannot tell you how full a cup is.</p>`
}
export function waterPractice(root,m,exit){
  let url='',active=true,seq=0,trace=null
  root.innerHTML=`<div class="stack"><h1>Compare your pour</h1>
    <p>Match the two start and finish marks to the maker’s setup, even if your cup is a different size. Film your attempt first. Compare only when the pour is finished.</p>
    <p class="note">${waterGuide}</p>
    <label class="check"><input type="checkbox" id="mine">I have permission to check this clip on this device.</label>
    <label>Your water recording<input disabled type="file" id="learnerClip" accept="video/*"></label>
    <div id="waterResult" class="stack tight" hidden>
      <video id="learnerTake" controls muted playsinline preload="auto" aria-label="Your water pour"></video>
      <p id="working" role="status"></p>
      <div id="waterChart" class="sheet stack tight"></div>
      <p>Move the playhead to the moment you changed the stream. Check that the recording covers the same two marks.</p>
      ${btn('Compare this moment','checkPour','primary')}
      <p id="pourResult" aria-live="polite"></p>
    </div>
    ${panelError}
    <p class="small">No recording or measurements from this attempt are saved. A rising voice or a changing background sound can fool the estimate.</p>
    <div class="actions">${btn('Back to lesson','exit','secondary','back')}</div></div>`
  const v=$('#learnerTake'),picker=$('#learnerClip'),consent=$('#mine'),error=$('.error',root)
  const btnCompare=$('[data-act=checkPour]',root)
  function clear(){
    seq++;trace=null
    v.onloadedmetadata=v.onerror=v.ontimeupdate=null
    v.pause();v.removeAttribute('src');v.load()
    if(url)URL.revokeObjectURL(url)
    url=''
  }
  consent.onchange=()=>{
    picker.disabled=!consent.checked
    if(picker.disabled){
      clear();picker.value='';$('#waterResult').hidden=true;error.hidden=true
    }
  }
  picker.onchange=()=>{
    const f=picker.files[0]
    clear()
    const token=seq
    error.hidden=true
    $('#waterResult').hidden=true
    if(!consent.checked||!f)return
    if(f.size>48*1024*1024)return errorAt(error,'Choose a clip under 48 MB.')
    $('#waterResult').hidden=false
    $('#working').textContent='Checking the sound on this device…'
    $('#pourResult').textContent='';$('#waterChart').replaceChildren()
    btnCompare.disabled=true
    v.onerror=()=>{
      if(!active||seq!==token)return
      $('#working').textContent=''
      errorAt(error,'This browser could not open the water recording.')
    }
    v.onloadedmetadata=async()=>{
      const audio=await soundFile(f,v.duration)
      if(!active||seq!==token)return
      trace=audio?trackPour(audio.data,audio.rate):null
      $('#working').textContent=trace?.ok?'Choose your moment.':'Check the visible line instead.'
      const update=()=>{
        if(!active||seq!==token)return
        $('#waterChart').innerHTML=traceDisplay(trace,v.currentTime)
        btnCompare.disabled=atPour(trace,v.currentTime)===null
      }
      v.ontimeupdate=()=>{$('#pourResult').textContent='';update()}
      update()
    }
    v.src=url=URL.createObjectURL(f)
  }
  bind({exit,checkPour:()=>{
    v.pause()
    const pct=atPour(trace,v.currentTime)
    if(pct===null)return
    const delta=pct-m.rise
    const answer=Math.abs(delta)<12?'Too close for a confident comparison. Check the water line and the sound at the change.':
      `The estimate puts your change about ${Math.round(Math.abs(delta)/5)*5} percentage points ${delta>0?'later':'earlier'} in the rise. Check the visible levels before adjusting.`
    $('#pourResult').textContent=`Maker ≈ ${m.rise}%. Your marker ≈ ${pct}%. ${answer}`
  }},root)
  return ()=>{active=false;clear()}
}
