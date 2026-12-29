import {bracket} from './bracket.mjs'
import {$,btn,bind,esc,modal,stamp,errorAt,panelError} from './ui.mjs'
import {seek,still} from './signals.mjs'

export const visualCue='The maker recognized this change by sight. Compare the two pictures.'
export function showChange(video,start,end,accept){
  const replies=[],ctrl=new AbortController()
  const d=modal('Show the difference',`<div class="stack" id="contrast"></div>`,()=>{
    ctrl.abort()
    if(video.isConnected){video.pause();video.currentTime=end}
  })
  const body=$('#contrast',d)
  async function render(){
    if(!d.open)return
    video.pause()
    const result=bracket(start,end,replies)
    const retry=()=>{replies.pop();render()}
    const change=()=>{d.close()}
    if(['unknown','move','earlier'].includes(result.state)){
      const msg={unknown:'This view may not show what matters. Try another angle or describe what your hand felt or your ear heard.',
        move:'The chosen frame is still too early. Go back to the video and pick the first frame where you would act.',
        earlier:'Both moments are ready. Move the playhead farther back and mark an earlier contrast.'}
      body.innerHTML=`<p class="note">${msg[result.state]}</p><div class="actions">${btn('Return to video','change','primary')}${btn('Undo answer','undo','plain')}</div>`
      bind({change,undo:retry},body)
      return
    }
    body.innerHTML=`<p role="status">Finding the frame…</p>${panelError}`
    const frameAt=async t=>{
      await seek(video,t,ctrl.signal)
      if(ctrl.signal.aborted||!d.open)throw Error('Closed')
      return still(video)
    }
    try{
      if(result.state==='complete'){
        const yes=await frameAt(result.ready),no=await frameAt(result.early)
        body.innerHTML=`<p>These are the closest two moments you separated. The recording stays private.</p>
          <div class="frames">
          <figure><img alt="Maker chose to wait" src="${esc(no)}"><figcaption>Too soon · ${stamp(result.early)}</figcaption></figure>
          <figure><img alt="Maker chose to act" src="${esc(yes)}"><figcaption>Ready · ${stamp(result.ready)}</figcaption></figure></div>
          <label>The move you would make<select id="move"><option>Stop here.</option><option>Slow down.</option><option>Move on to the next step.</option><option value="">I’ll name it myself.</option></select></label>
          <label class="check"><input type="checkbox" id="agreePair">I have permission to keep these two pictures.</label>
          ${panelError}<div class="actions">${btn('Use this pair','use','primary')}${btn('Undo answer','undo','link')}</div>`
        bind({undo:retry,use:()=>{
          if(!$('#agreePair',body).checked)return errorAt($('.error',body),'Check permission before keeping pictures, or close this window to keep words only.')
          const action=$('#move',body).value
          d.close()
          accept({early:result.early,ready:result.ready,stills:[yes,no],action:action??''})
        }},body)
        return
      }
      const img=await frameAt(result.at)
      body.innerHTML=`<p>Choose one change, like slowing or stopping. Check a few frames with the maker. Use this only for one continuous change.</p>
        <div class="frames"><figure><img src="${esc(img)}" alt="Recording at ${stamp(result.at)}"><figcaption>${stamp(result.at)}</figcaption></figure></div>
        <h3 tabindex="-1">Would you make that change yet?</h3><div class="actions">${btn('Not yet','no','secondary')}${btn('Yes, here','yes','primary')}${btn('Can’t tell','skip','link')}</div>
        ${replies.length?btn('Undo answer','undo','plain'):''}`
      const answer=y=>{replies.push(y);render()}
      bind({no:()=>answer(false),yes:()=>answer(true),skip:()=>answer(null),undo:retry},body)
      $('h3',body).focus({preventScroll:true})
    }catch{
      if(!ctrl.signal.aborted&&d.open)body.innerHTML='<p role="alert">The frame was unavailable. Close this window to try a different point or keep a written cue.</p>'
    }
  }
  render()
}
