import {$,esc,btn,bind,modal,stamp,errorAt,panelError} from './ui.mjs'
import {waveUri,soundCut} from './memory-audio.mjs'

export function audible(m){
  if(!m.sound)return ''
  return `<figure class="voice noPrint">
    <audio controls preload="none" aria-label="Selected sound" src="${waveUri(m.sound)}"></audio>
    <figcaption>${esc(m.caption)}</figcaption>
  </figure>`
}

export function offerAudio(root,audio,at,onChange){
  if(!audio||audio.data.length<audio.rate*.25)return
  const data=audio.data,rate=audio.rate,duration=data.length/rate
  function reset(){
    root.innerHTML=`<details><summary>Keep a sound or the maker’s words</summary>
      <p class="small">Choose up to eight seconds. Listen for nearby voices and private details first.</p>
      ${btn('Choose a sound','cut','secondary','speaker')}</details>`
    bind({cut:open},root)
  }
  function open(){
    const begin=Math.max(0,Math.min(duration-.25,at-1.5))
    const end=Math.min(duration,Math.max(at+1,begin+.25))
    const d=modal('Keep only what you hear',`<div class="stack tight">
      <p>Keep a kitchen sound or a few words from the original recording. Use only a part everyone involved has agreed to keep.</p>
      <label>Start in seconds<input type="number" inputmode="decimal" step=".01" min="0" max="${Math.floor((duration-.25)*100)/100}" value="${Math.floor(begin*100)/100}" id="soundStart"></label>
      <label>End in seconds<input type="number" inputmode="decimal" step=".01" min=".25" max="${Math.floor(duration*100)/100}" value="${Math.floor(end*100)/100}" id="soundEnd"></label>
      <div class="actions">${btn('Preview selection','preview','secondary','play')}</div>
      <div id="playSelection"></div>
      <label>Caption or transcript<textarea id="caption" maxlength="480" placeholder="Write what we hear, including the maker’s words."></textarea></label>
      <label class="check"><input type="checkbox" id="audioPermission">I listened to the selection and have permission to keep it.</label>
      ${panelError}${btn('Keep this sound','use','primary')}</div>`,()=>{
        const player=$('audio',d)
        if(player)player.pause()
        selection=null
      })
    const player=$('#playSelection',d),permission=$('#audioPermission',d),err=$('.error',d)
    let selection=null
    const clear=()=>{
      $('audio',player)?.pause()
      selection=null;player.replaceChildren()
      permission.checked=false;err.hidden=true
    }
    $('#soundStart',d).oninput=$('#soundEnd',d).oninput=clear
    bind({preview:()=>{
      clear()
      try{
        if(!$('#soundStart',d).value||!$('#soundEnd',d).value)throw Error('Enter a start and an end time.')
        const a=+$('#soundStart',d).value,b=+$('#soundEnd',d).value
        selection=soundCut(data,a,b,rate)
        player.innerHTML=audible({sound:selection,caption:stamp(a)+' to '+stamp(b)})
        $('audio',player).play().catch(()=>{})
      }catch(e){errorAt(err,e.message)}
    },use:()=>{
      const caption=$('#caption',d).value.trim()
      if(!selection||!permission.checked||!caption)return errorAt(err,'Preview the selection, add a caption and confirm permission first.')
      const item={sound:selection,caption}
      d.close()
      onChange(item)
      root.innerHTML=audible(item)+btn('Remove sound','remove','link')
      bind({remove:()=>{onChange(null);reset()}},root)
    }},d)
  }
  reset()
}
