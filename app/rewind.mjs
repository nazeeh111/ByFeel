import {$,$$,esc,stamp,field,btn,bind,modal,errorAt,panelError} from './ui.mjs'
import {openReel} from './film.mjs'
import {canReadMovie,readMovie} from './software.mjs'
import {seek} from './signals.mjs'
import {picture} from './encode.mjs'
import {luminance} from './follow.mjs'
import {roi} from './replay.mjs'
import {passLength,tapRadius,passDirection,comparePasses,matchApproach,approachCue} from './approach.mjs'
import {passTimeline} from './other-pass.mjs'
import {earlierQuestion} from './pass-search.mjs'
import {suggestLead,suggestReturn,questionTimes,possibleLandings} from './assist-pass.mjs'
import {askOnAttempt} from './pair-check.mjs'
import {focusMarks} from './pass-focus.mjs'
import {viewCheck} from './view-angle.mjs'
import {edgeHint} from './straight-edge.mjs'
import {drawLine,lineControls,edgeStep,referenceOf,withLine,checkLineInput,linedMark} from './edge-view.mjs'
import {passWord,passLegend,passRow,angleWarning} from './pass-view.mjs'

function markPass(canvas,w,h,put,label){
  canvas.width=w;canvas.height=h;canvas.tabIndex=0
  canvas.style.setProperty('--shape',String(w/h))
  canvas.setAttribute('aria-label',label)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let cursor=null,marks={},pixels=null
  const point=(x,y)=>[x,y].map((v,k)=>Math.max(0,Math.min((k?h:w)-1,Math.round(v))))
  function paint(){
    if(!pixels)return
    ctx.putImageData(pixels,0,0)
    const r=Math.max(3,Math.max(w,h)*.027)
    ctx.strokeStyle='#112c28';ctx.lineWidth=r*.32
    if(marks.end)drawLine(ctx,marks,r)
    else if(marks.base){
      const [x,y]=marks.base
      ctx.fillStyle='white';ctx.fillRect(x-r,y-r,2*r,2*r);ctx.strokeRect(x-r,y-r,2*r,2*r)
    }
    if(marks.tip){
      ctx.fillStyle='#ffd04a'
      ctx.beginPath();ctx.arc(...marks.tip,r,0,2*Math.PI);ctx.fill();ctx.stroke()
    }
    if(cursor){
      ctx.beginPath();ctx.arc(...cursor,r*1.35,0,2*Math.PI)
      ctx.strokeStyle='black';ctx.lineWidth=r*.45;ctx.stroke()
      ctx.strokeStyle='white';ctx.lineWidth=r*.18;ctx.stroke()
    }
  }
  function confirm(xy){
    if(pixels){cursor=null;put(xy)}
  }
  canvas.onclick=e=>{
    const box=canvas.getBoundingClientRect()
    if(box.width&&box.height)confirm(point((e.clientX-box.left)*w/box.width,(e.clientY-box.top)*h/box.height))
  }
  canvas.onkeydown=e=>{
    if(!pixels)return
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
    if(!Object.hasOwn(delta,e.key)&&e.key!=='Enter'&&e.key!==' ')return
    e.preventDefault()
    if(!cursor)cursor=point(w/2,h/2)
    if(e.key==='Enter'||e.key===' ')return confirm(cursor)
    cursor=point(...delta[e.key].map((v,k)=>cursor[k]+v*(e.shiftKey?1:Math.max(2,Math.round(Math.max(w,h)/42)))))
    canvas.setAttribute('aria-label',label+'. Cursor '+Math.round(100*cursor[0]/w)+'% across, '+Math.round(100*cursor[1]/h)+'% down.')
    paint()
  }
  return (data,positions)=>{pixels=data;marks=positions;cursor=null;paint()}
}
function passScreen(d,body,actions={}){
  const root=$('.passEditor',d)
  root.innerHTML=body+panelError
  bind(actions,root)
  const title=$('h3',root)
  if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
  d.scrollTop=0
  return root
}
function passFailure(d,err){
  if(d.open&&err?.name!=='AbortError')errorAt($('.error',d),err?.message||'Try a shorter, clearer clip.')
}
const seekHint='Tap the picture, or move with arrow keys and press Enter. Shift moves one pixel.'
export function teachPass(video,onKeep){
  const ctrl=new AbortController(),original=video.currentTime
  const d=modal('Two passes','<div class="passEditor stack tight"></div>',()=>{
    ctrl.abort()
    if(video.isConnected){video.pause();video.currentTime=original}
  })
  passEditor(d,video,ctrl.signal,{onKeep})
}
export function testPass(moment,onPause){
  const ctrl=new AbortController()
  let video,url=''
  const d=modal('Check my direction','<div class="passEditor stack tight"></div>',()=>{
    ctrl.abort()
    if(video){video.pause();video.removeAttribute('src');video.load()}
    if(url)URL.revokeObjectURL(url)
  })
  const root=passScreen(d,`<h3>Film one attempt</h3><p>${esc(moment.action)}</p>
    ${passLegend(moment.approach)}
    <p>Keep the camera steady. A different size or a mirror image is fine. ${moment.approach.v===1?'Keep the same two points visible and use a similar angle.':'Film above the edge, or mark a second parallel edge if the camera is tilted. The tool must stay in the same plane as the edges.'} Avoid zooming.</p>
    ${onPause?`<label class="check"><input type="checkbox" id="withMaker">Test the rule together. I’ll show the maker two passes from my clip before revealing the prediction.</label>`:''}
    <label class="check"><input type="checkbox" id="passConsent">I have permission to use this clip here.</label>
    <label>My recording<input id="passFile" type="file" accept="video/*,.byfeelclip" disabled></label>
    <p class="small">Your attempt stays in this window. No recording, marks or score are added to the lesson.</p>
    <p class="small" id="openingPass" role="status"></p>`)
  const file=$('#passFile',d),check=$('#passConsent',d),message=$('#openingPass',d)
  check.onchange=()=>{file.value='';file.disabled=!check.checked}
  file.onchange=async()=>{
    const f=file.files[0]
    if(!f||!check.checked)return
    const withMaker=$('#withMaker',d),together=withMaker?.checked?onPause:null
    if(withMaker)withMaker.disabled=true
    check.disabled=file.disabled=true
    $('.error',root).hidden=true
    const signal=ctrl.signal
    message.textContent='Opening your recording on this device…'
    try{
      if(!f.size||f.size>1024*1024*1024)throw Error('Choose a video up to 1 GB.')
      if(f.name.toLowerCase().endsWith('.byfeelclip')){
        if(f.size>10000000)throw Error('Choose a smaller frame file.')
        let reel
        try{reel=JSON.parse(await f.text())}catch{throw Error('This frame file can’t be read.')}
        video=await openReel(reel)
      }else{
        video=document.createElement('video')
        video.muted=true;video.playsInline=true;video.preload='auto'
        try{
          await new Promise((resolve,reject)=>{
            const fail=()=>done(Error('Choose a video your browser can play, such as an H.264 MP4.'))
            const timeout=setTimeout(fail,12000)
            const done=err=>{
              clearTimeout(timeout);video.onloadeddata=video.onerror=null
              signal.removeEventListener('abort',fail)
              err?reject(err):resolve()
            }
            signal.addEventListener('abort',fail,{once:true})
            video.onloadeddata=()=>done();video.onerror=fail
            video.src=url=URL.createObjectURL(f);video.load()
          })
        }catch(e){
          if(!d.open||!canReadMovie(f))throw e
          video.removeAttribute('src');video.load()
          message.textContent='Opening the first 20 seconds with the local reader…'
          video=await openReel(await readMovie(f,0,signal,()=>{}))
        }
      }
      if(!d.open)return
      if(!Number.isFinite(video.duration)||video.duration<.5||video.duration>=86400)
        throw Error('Choose a clip at least half a second long and under a day.')
      passEditor(d,video,signal,{moment,together})
    }catch(err){
      if(url)URL.revokeObjectURL(url)
      url=''
      message.textContent=''
      if(withMaker)withMaker.disabled=false
      file.value='';check.disabled=file.disabled=false
      passFailure(d,err)
    }
  }
}

function passEditor(d,video,signal,{onKeep,moment,together}){
  const goal=moment?.approach,learner=!!goal
  const scale=Math.min(1,288/Math.max(video.videoWidth,video.videoHeight))
  const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale)
  const scratch=document.createElement('canvas')
  scratch.width=w;scratch.height=h
  const ctx=scratch.getContext('2d',{willReadFrequently:true})
  const bad=err=>passFailure(d,err)
  let mode=goal?.v||1
  let at=learner?Math.min(video.duration/2,4):video.currentTime
  let zoom=1,x=.5,y=.5,slow=false,batch,photos=[],first=null,picks=[],second=null,fields={}
  const cut=()=>roi(video.videoWidth,video.videoHeight,zoom,x,y)
  const slice=()=>{
    const c=cut()
    ctx.drawImage(video,c.left,c.top,c.w,c.h,0,0,w,h)
    return ctx.getImageData(0,0,w,h)
  }
  const position=i=>batch.times[i]
  const duration=(start,index)=>Math.round(1000*(position(index)-position(start)))
  function begin(){
    first=second=null;picks=[];batch=null;photos=[]
    const root=passScreen(d,`<p class="kicker">${learner?'Your recording':'One decision'}</p>
      ${lineControls(learner,mode)}
      <h3 id="tapPrompt" aria-live="polite"></h3>
      <canvas class="trackFrame passPreview" id="passFrame"></canvas>
      <label for="passAt"><span>At the decision · <span id="passStamp"></span></span>
        <input id="passAt" type="range" value="${at}" min="0" max="${video.duration-.03}" step="0.005"></label>
      <p class="small" id="markPrompt" role="status"></p>
      <div class="actions">${btn('Undo mark','untap','plain')}${btn('Clear marks','clearPass','link')}</div>
      <details><summary>Crop, timing & keyboard</summary><div class="stack tight">
        <label>Zoom<input id="passZoom" type="range" min="1" max="4" step=".05" value="${zoom}"></label>
        <div class="pair"><label>Across<input id="passX" type="range" value="${100*x}"></label><label>Down<input id="passY" type="range" value="${100*y}"></label></div>
        ${video.framePeriod?'':'<label class="check"><input type="checkbox" id="passSlow" '+(slow?'checked':'')+'>Use a longer stretch for slower movements</label>'}
        <p class="small">${seekHint}</p></div></details>
      <p class="small">${learner?'Choose the instant you made your move.':'Keep just the work in the crop. You’ll review all four pictures.'} Use a steady view with no zoom or turn. Keep both points in the same plane.</p>`,{untap:()=>{taps.pop();paint()},clearPass:()=>{taps=[];paint()}})
    if(Math.min(w,h)<32||!Number.isInteger(w+h))return bad(Error('Try a larger, clearer clip.'))
    let taps=[],still=null,version=0
    const view=markPass($('#passFrame',d),w,h,place,'Mark the moving part and a fixed point')
    const when=$('#passAt',d),err=$('.error',root)
    const selector=$('#passKind',d)
    if(selector)selector.onchange=()=>{
      mode=Number(selector.value);taps=[];err.hidden=true;paint()
    }
    function paint(){
      const tip=taps[0]
      $('#tapPrompt',d).textContent=tip?(learner?'Tap '+goal.landmark:'Tap a fixed point nearby'):(learner?'Tap '+goal.part:'Tap the moving part')
      $('#markPrompt',d).textContent=tip?'The square will stay on this reference, like a point on the rim.':'Pick a clear detail or a distinctive color, away from the edge.'
      $('[data-act=untap]',d).hidden=!tip
      $('[data-act=clearPass]',d).hidden=taps.length<2
      if(mode>1){
        const step=edgeStep(taps,goal,mode)
        $('#tapPrompt',d).textContent=step[0];$('#markPrompt',d).textContent=step[1]
      }
      view(still,linedMark(taps))
    }
    function place(xy){
      if(!still||!d.open)return
      err.hidden=true
      const complete=[0,2,3,5][mode]
      if(taps.length+1<complete){
        if(taps.length===2&&Math.hypot(xy[0]-taps[1][0],xy[1]-taps[1][1])<=12*tapRadius(w,h))
          return errorAt(err,'Choose points farther apart along the same straight edge.')
        taps.push(xy);return paint()
      }
      const mark=linedMark([...taps,xy])
      if(mode>1){
        const warning=checkLineInput(mark,tapRadius(w,h))
        if(warning)return errorAt(err,warning)
      }
      if(passLength(mark)<2*tapRadius(w,h))return errorAt(err,'Choose a reference a little farther from the moving part.')
      const timeline=passTimeline(video.duration,at,video.framePeriod,slow)
      if(timeline.index===0)return errorAt(err,'Choose a moment with at least one picture before it. Move the slider a little later.')
      collect(timeline,mark).catch(bad)
    }
    function crop(){
      zoom=+$('#passZoom',d).value;x=+$('#passX',d).value/100;y=+$('#passY',d).value/100
      if(!still)return
      taps=[];still=slice();paint()
    }
    async function render(){
      const token=++version
      still=null;taps=[];paint()
      $('#passStamp',d).textContent=stamp(at)
      err.hidden=true
      await seek(video,at,signal)
      if(d.open&&token===version&&when.isConnected){still=slice();paint()}
    }
    when.oninput=()=>{at=+when.value;render().catch(bad)}
    for(const el of $$('#passZoom,#passX,#passY',d))el.oninput=crop
    const more=$('#passSlow',d)
    if(more)more.onchange=()=>{slow=more.checked}
    render().catch(bad)
  }
  async function collect({times,index},mark){
    const root=passScreen(d,`<h3>Looking just before the move</h3>
      <p class="small" role="status">Reading a few seconds on this device…</p>
      <progress max="${times.length}" value="0" aria-label="Reading nearby frames"></progress>`)
    const frames=[]
    for(const t of times){
      await seek(video,t,signal)
      if(!d.open)return
      const img=slice()
      photos.push(img);frames.push(luminance(img.data))
      $('progress',root).value=frames.length
    }
    if(!d.open)return
    batch={frames,times,w,h,edge:withLine(mark)}
    const lead=suggestLead(batch,photos,index,mark)
    edit(lead||manual(index,mark),false,!!lead)
  }
  const manual=(index,now)=>({index,now,start:earlierQuestion(batch,index),before:referenceOf(now)})
  function edit(pass,other,automatic){
    let p=structuredClone(pass),active='tip'
    const root=passScreen(d,`<p class="kicker">${other?'Other pass':learner?'Your pass':'Chosen pass'}</p>
      <h3 id="markTitle"></h3>
      <p class="small" id="markSource"></p>
      <div class="passGrid">
        <figure><canvas id="earlier" class="trackFrame"></canvas><figcaption id="beforeTime"></figcaption></figure>
        <figure><canvas id="landing" class="trackFrame"></canvas><figcaption id="nowTime"></figcaption></figure>
      </div>
      <p class="small" id="passReport" role="status"></p>
      <details class="compareEarlier" id="otherInstants" ${!p.before.tip&&p.now.tip?'open':''}>
        <summary>Choose a clearer picture</summary>
        <p class="small">Tap the moving part in any earlier picture. Pick one close enough to see the same stroke.</p>
        <div id="timeChoices" class="earlierChoices"></div>
      </details>
      <details class="passInspect" id="seePass" hidden>
        <summary>Check for a turn in between</summary>
        <div class="stack tight">
          <canvas id="insidePass" width="${w}" height="${h}" aria-label="An intervening picture, without tracking marks"></canvas>
          <label><span>Inside this pass · <span id="insideStamp"></span></span><input id="betweenPass" type="range" step="1"></label>
          <div class="actions">${btn('Play slowly','inspectPass','secondary','play')}${btn('Use as earlier picture','selectBefore','plain')}</div>
          <p class="small">Look for any change of direction or a hidden tool. Only the two marked pictures are kept. A quick turn can still fall between samples.</p>
        </div>
      </details>
      <div id="viewHint" class="small" hidden></div>
      <div id="newCrop" class="stack tight" hidden>
        <p class="small">There’s more detail in the original. A closer view may settle the direction. You’ll mark the two points again.</p>
        ${btn('Use a closer view','refocusPass','secondary')}</div>
      <div class="passChoice">${btn('Move dot','fixTip')}${mode===1?btn('Move square','fixBase'):btn('Change edge','editEdge')}</div>
      ${!other&&!learner&&mode===1?`<div hidden id="edgeRescue"><p class="small">Do you judge the gap to an edge, like the side of a board? Mark the whole edge if that’s what you use.</p>${btn('Try a straight edge','useEdge','secondary')}</div>`:''}
      <div class="stack tight">
      ${other?'<label>Choose another pass<input id="landingTime" type="range" min="1" max="'+(batch.times.length-1)+'" value="'+p.index+'"></label>':''}
      <label>Adjust the earlier picture<input id="leadTime" type="range" step="1"></label></div>
      ${btn(other?(together?'Review for the maker':learner?'Check this pass':'Ask the maker'):learner&&!together?'Check my marks':'Find the other pass','verifyPass','primary','check')}
      <p class="small">Continue only if the dot stays on the same part and ${mode===1?'the square on the same reference':mode===2?'the line stays on the edge in an overhead view':'both lines stay on parallel edges of the same surface'}. Check for a turn between pictures. ${seekHint}</p>
      <div class="actions">${other&&picks.length>1?btn('Next suggestion','morePass','secondary'):''}
      ${btn(other?'Back to my pass':'Start over','restartPass','link','back')}</div>`)
    const left=markPass($('#earlier',d),w,h,xy=>revise('before',xy),'Earlier picture')
    const right=markPass($('#landing',d),w,h,xy=>revise('now',xy),'Picture at the decision')
    const lead=$('#leadTime',d),final=$('#landingTime',d)
    const proof=$('[data-act=verifyPass]',d)
    const preview=$('#seePass',d),slider=$('#betweenPass',d),previewButton=$('[data-act=inspectPass]',d)
    const pictureCtx=$('#insidePass',d).getContext('2d')
    let timer=null
    function stopPreview(){
      clearTimeout(timer);timer=null;previewButton.textContent='Play slowly'
    }
    function samplePreview(i){
      slider.value=String(i)
      pictureCtx.putImageData(photos[i],0,0)
      $('#insideStamp',d).textContent=stamp(position(i))
      $('[data-act=selectBefore]',d).disabled=i===p.index
    }
    function playPreview(){
      if(timer!==null)return stopPreview()
      previewButton.textContent='Pause'
      let i=p.start
      function step(){
        if(!d.open||!preview.isConnected||!preview.open)return stopPreview()
        samplePreview(i)
        if(i===p.index)return stopPreview()
        i++
        timer=setTimeout(step,300)
      }
      step()
    }
    preview.ontoggle=()=>{stopPreview();if(preview.open&&preview.isConnected)samplePreview(p.start)}
    slider.oninput=()=>{stopPreview();samplePreview(+slider.value)}
    bind({inspectPass:playPreview,selectBefore:()=>{
      const i=+slider.value
      if(i>=p.index)return
      stopPreview();preview.open=false
      lead.value=i;lead.oninput();$('#earlier',d).focus({preventScroll:true})
    }},root)
    let focus=null,manualTime=false,choiceIndex=-1
    const otherInstants=$('#otherInstants',d)
    function options(){
      otherInstants.hidden=!p.now.tip||p.index<2
      if(otherInstants.hidden||choiceIndex===p.index)return
      choiceIndex=p.index
      const times=questionTimes(batch,p.index)
      const menu=$('#timeChoices',d)
      menu.innerHTML=times.map(j=>`<figure><canvas class="trackFrame"></canvas><figcaption>${(duration(j,p.index)/1000).toFixed(2)} s earlier</figcaption></figure>`).join('')
      $$('canvas',menu).forEach((canvas,k)=>{
        const index=times[k]
        const place=xy=>{
          p.start=index;p.before={...referenceOf(p.now),tip:xy}
          automatic=false;manualTime=true;active='tip'
          otherInstants.open=false;draw()
          $('#earlier',d).focus({preventScroll:true})
        }
        const paint=markPass(canvas,w,h,place,'Mark the part '+duration(index,p.index)+' milliseconds earlier')
        paint(photos[index],mode===1?{}:referenceOf(p.now))
      })
    }
    function draw(){
      options()
      stopPreview()
      preview.hidden=p.index-p.start<2
      slider.min=p.start;slider.max=p.index
      if(preview.open&&!preview.hidden)samplePreview(p.start)
      if(preview.hidden)preview.open=false
      const landing=p.now.tip,prior=p.before.tip
      const complete=landing&&prior
      const valid=complete&&[p.before,p.now].every(t=>passLength(t)>=2*tapRadius(w,h))
      const verdict=valid&&passDirection(p,w,h)
      const distinct=other&&Math.abs(position(first.index)-position(p.index))>=.28
      const pair=other&&valid?comparePasses(first,p,w,h):null
      $('#markTitle',d).textContent=!landing?'Tap the moving part in the right picture':!prior?'Where was it a moment earlier?':'Check both marks'
      $('#markSource',d).textContent=automatic?
        (p.via==='patch'?'I found a similar color nearby. Check that both dots mark the same part.':p.via==='color'?'I followed a patch of color. Check both marks in case a similar color took its place.':p.via==='shape'?'I found the same detail in a wider view. Check both marks before continuing.':p.steady?'Suggested from the clip. Tap either picture to correct a mark.':'The reference may have moved. Check the squares carefully.'):
        !landing?'Choose a pass in the slider, then mark the same part.':!prior?'Tap that part on the left. If it turned or went out of view, adjust the earlier time.':'Tap either picture to correct a mark.'
      $('#beforeTime',d).textContent='Before · '+stamp(position(p.start))
      $('#nowTime',d).textContent='Now · '+stamp(position(p.index))
      $('[data-act=fixTip]',d).setAttribute('aria-pressed',String(active==='tip'))
      $('[data-act=fixBase]',d)?.setAttribute('aria-pressed',String(active==='base'))
      left(photos[p.start],p.before);right(photos[p.index],p.now)
      lead.max=p.index-1
      let min=p.index-1
      while(min>0&&duration(min-1,p.index)<=1500)min--
      lead.min=min;lead.value=p.start;lead.disabled=min===p.index-1
      const ref=mode===1?'square':'solid line'
      $('#passReport',d).textContent=!complete?'The dot tracks the moving part. Check the '+ref+'.':
        mode>1&&!verdict?edgeHint(p,tapRadius(w,h)):
        !valid?'The marks overlap. Choose a different picture or reference.':
        !verdict?'The distance barely changes. Choose a clearer view or go back a little farther.':
        other&&!distinct?'Pick a separate pass, at least 0.28 seconds away.':
        pair==='same'?'Same direction as the first. Seek a pass going the other way.':
        pair==='distant'?(mode===1?'The ending spots are too far apart. Find a closer crossing.':'Choose a similar gap on the same side of the line.'):
        learner?'Check the marks before seeing the direction.':'The dot came '+passWord(p,w,h).toLowerCase()+(verdict>0?' to':' from')+' the '+ref+'.'
      const hint=$('#viewHint',d)
      hint.hidden=!verdict||viewCheck(p,tapRadius(w,h)).state==='stable'
      hint.innerHTML=hint.hidden?'':`<p>This view is too uncertain to coach a direction. Try a clearer earlier picture, or keep the example as it is.</p>${angleWarning(p,w,h)}`
      const rescue=$('#edgeRescue',d)
      if(rescue)rescue.hidden=!complete||(!!verdict&&hint.hidden)
      focus=valid&&!other&&mode===1&&(!hint.hidden||!verdict)?
        focusMarks(p,{w,h,width:video.videoWidth,height:video.videoHeight,zoom,x,y}):null
      $('#newCrop',d).hidden=!focus
      proof.disabled=!verdict||!!(other&&(!distinct||pair!=='opposite'))
    }
    function revise(side,xy){
      p[side][active]=xy
      automatic=false
      if(side==='now'&&active==='tip'&&!p.before.tip&&!manualTime){
        const lead=suggestLead(batch,photos,p.index,p.now)
        if(lead){p=lead;automatic=true}
        else otherInstants.open=true
      }
      draw()
    }
    lead.oninput=()=>{
      p.start=+lead.value;p.before=referenceOf(p.now);active='tip';automatic=false;manualTime=true;draw()
    }
    if(final)final.oninput=()=>{
      p=manual(+final.value,referenceOf(first.now));active='tip';automatic=false;manualTime=false
      otherInstants.open=false;draw()
    }
    bind({useEdge:()=>{at=position(p.index);mode=2;begin()},
      editEdge:()=>{at=position(other?first.index:p.index);begin()},refocusPass:()=>{
        if(!focus)return
        zoom=focus.zoom;x=focus.x;y=focus.y;at=position(p.index);begin()
      },fixTip:()=>{active='tip';draw()},fixBase:()=>{active='base';draw()},
      restartPass:()=>other?edit(first,false,false):begin(),
      morePass:()=>edit(picks[(picks.findIndex(q=>q.index===p.index)+1)%picks.length],true,true),
      verifyPass:()=>{
        if(proof.disabled)return
        if(other){
          second=p
          if(together){
            try{return askOnAttempt(d,moment,[pack(first),pack(second)],w,h,together,()=>edit(second,true,false))}
            catch(err){return bad(err)}
          }
          return learner?feedback(p,true):question()
        }
        first=p
        if(learner&&!together)return feedback(first,false)
        findOther()
      }},root)
    draw()
  }
  function findOther(){
    const root=passScreen(d,`<h3>Looking for the other pass</h3><p role="status">Checking nearby pictures in both directions…</p>
      <progress aria-label="Checking passes" value="0" max="${batch.frames.length}"></progress>`)
    const stream=suggestReturn(batch,photos,first)
    setTimeout(function step(){
      if(!d.open||!root.isConnected)return
      try{
        const started=performance.now()
        for(;;){
          const item=stream.next()
          if(item.done){picks=item.value;break}
          const progress=$('progress',root)
          if(!progress.hasAttribute('value')||item.value<progress.value)progress.removeAttribute('value')
          else progress.value=item.value
          if(performance.now()-started>=35){setTimeout(step,0);return}
        }
        if(picks.length)return edit(picks[0],true,true)
        const choices=possibleLandings(batch,first).sort((a,b)=>a-b)
        passScreen(d,`<h3>I couldn’t confirm another pass</h3>
          <p>Look for the same part coming back through this spot. If it only comes through once, keep a single moment instead.</p>
          ${choices.length?`<p class="small">Check these moments or use the slider. Tap the moving part again.</p>
            <div class="earlierChoices" id="otherChoices">${choices.map(j=>`<figure><canvas class="trackFrame"></canvas><figcaption>${stamp(position(j))}</figcaption></figure>`).join('')}</div>`:''}
          ${choices.length?`<div class="actions">${btn('Look just before','checkArrival','secondary','back')}</div>
            <p class="small" role="status" id="arrivalStatus">Tap a picture above, or choose by hand.</p>`:''}
          ${btn('Find it by hand','byHand','primary')}
          ${btn('Change my marks','correct','plain')}
          ${btn('Close without keeping','abandon','link')}`,
          {byHand:()=>{
            const index=first.index>batch.times.length/2?1:batch.times.length-1
            edit(manual(index,referenceOf(first.now)),true,false)
          },correct:()=>edit(first,false,false),abandon:()=>d.close()})
        let earlier=false
        const previews=$$('#otherChoices canvas',d).map((canvas,k)=>{
          const index=choices[k]
          const paint=markPass(canvas,w,h,xy=>{
            if(earlier){toggle();return}
            const now={tip:xy,...referenceOf(first.now)}
            const prior=suggestLead(batch,photos,index,now)
            edit(prior||manual(index,now),true,!!prior)
          },'Mark the moving part at '+stamp(position(index)))
          paint(photos[index],mode===1?{}:referenceOf(first.now))
          return paint
        })
        function toggle(){
          earlier=!earlier
          $('[data-act=checkArrival]',d).textContent=earlier?'See the landing':'Look just before'
          $('#arrivalStatus',d).textContent=earlier?'A little earlier. Return to the landing to mark a point.':'Tap a picture above, or choose by hand.'
          $$('#otherChoices canvas',d).forEach((c,k)=>{
            const j=choices[k]
            const t=earlier?Math.max(0,j-2):j
            c.nextElementSibling.textContent=stamp(position(t))
            c.setAttribute('aria-label',earlier?'Earlier view. Return to the landing.':'Mark the moving part at '+stamp(position(j)))
            previews[k](photos[t],mode===1?{}:referenceOf(first.now))
          })
        }
        bind({checkArrival:toggle},root)
      }catch(err){bad(err)}
    })
  }
  function pack(p){
    const images=[p.start,p.index].map(i=>{ctx.putImageData(photos[i],0,0);return picture(scratch,.78)})
    if(images[0]===images[1])throw Error('These pictures repeat. Choose two different moments.')
    return {before:p.before,now:p.now,gap:duration(p.start,p.index),images}
  }
  function question(){
    let pair
    try{pair=[pack(first),pack(second)]}catch(err){return bad(err)}
    const root=passScreen(d,`<h3>What changes on the way back?</h3>
      <p>Pick one move you’d make on the first pass. Would you make it on the other pass too?</p>
      ${passRow(pair[0],w,h,'Your pass')}${passRow(pair[1],w,h,'Other pass')}
      <form id="passForm" class="stack tight">
        ${field('move','What move? Leave out which way.',fields.move,'Start to lift the scoop.',240,false,true)}
        <div class="pair collapse">${field('part','Moving part · dot',fields.part,'the spoon',60,false,true)}
        ${field('landmark',mode===1?'Reference · square':'Target edge · solid line',fields.landmark,mode===1?'the far rim':'the front of the board',60,false,true)}</div>
        <fieldset class="stack tight"><legend>On the other pass…</legend>
          ${[['direction','No. I use the direction to decide.'],['context','No. Something else matters here.'],['either','Yes. Either pass works.']].map(([value,text])=>`<label class="check"><input type="radio" name="rule" value="${value}" ${fields.rule===value?'checked':''} required>${text}</label>`).join('')}
        </fieldset>
        ${field('reason','What else should I check? (optional)',fields.reason,'Is there corn on the spoon?',360,true)}
        <p class="small">Your words and a written cue about these passes travel with the lesson. Keep personal details out.</p>
        <label class="check"><input id="passAgree" type="checkbox" required>I checked all four pictures and marks. I have permission to keep them with this answer.</label>
        <button class="primary">Keep the comparison</button>
      </form>
      ${btn('Change the other pass','changeSecond','link','back')}`,
      {changeSecond:()=>{fields=Object.fromEntries(new FormData(form));edit(second,true,false)}})
    const form=$('#passForm',root)
    form.onsubmit=e=>{
      e.preventDefault()
      const values=Object.fromEntries(new FormData(form))
      const {rule}=values
      const [part,landmark,action,adapt]=['part','landmark','move','reason'].map(k=>values[k].trim())
      if(!part||!landmark||!action||!rule||!$('#passAgree',root).checked)return bad(Error('Name both points and the move, choose an answer and check permission.'))
      if(part.toLowerCase()===landmark.toLowerCase())return bad(Error('Give the moving part and its reference different names.'))
      const approach={v:mode,w,h,part,landmark,rule,passes:pair}
      try{
        onKeep({at:position(first.index),near:null,reason:'manual',sense:'sight',
          action,adapt,cue:approachCue(approach),early:'',late:'',change:'unknown',stills:[],approach})
        d.close()
      }catch(e){bad(e)}
    }
  }
  function feedback(p,other){
    try{
      const match=matchApproach(goal,p,w,h)
      const label=match==='view'?'Try a clearer angle':match==='matches'?'The direction matches':match==='opposite'?'The direction is reversed':'Leave this one open'
      const why=match==='view'?'The apparent direction could reverse. Try an earlier picture from the same movement, or film from directly above.':match==='matches'?'That is one part of the move. Check the other signs before deciding when to act.':
        match==='opposite'?'Try the return pass. Check the tool and the material before acting.':'These marks do not settle this decision.'
      passScreen(d,`<h3>${label}</h3>
        ${passLegend({...goal,passes:[p]})}
        ${passRow(pack(p),w,h,other?'Another pass in your clip':'Your pass')}
        ${goal.v!==mode?passLegend(goal):''}
        ${passRow(goal.passes[0],goal.w,goal.h,'Maker’s choice')}
        <p>${why}</p><p>${esc(moment.adapt||moment.cue)}</p>
        <p class="small">This compares a change in the visible gap. It can’t check depth, force or timing. A change of camera angle or zoom can reverse the result.</p>
        <details><summary>How the view is checked</summary><p class="small">${mode===3?'A change in the ratio of the two gaps can survive a tilted view. We allow for small shifts in every mark. This needs a steady camera and real parallel lines in the same plane as the tool.':mode===2?'We compare distance to the line and check whether small shifts in the marks change the direction. Use an overhead view or add an opposite parallel edge.':'We test whether a gap could switch order if the view shortened one axis by up to a fifth. Each mark can also move about 1% of the picture’s long side. This assumes both points stay in one plane with a steady camera. It can’t check those assumptions for you.'}</p></details>
        ${match==='opposite'&&!other?btn('Find the return in my clip','findReturn','primary'):''}
        ${btn('Check the marks','revise','secondary')}${btn('Try another moment','again','plain')}
        ${btn('Done','done','link')}`,
        {revise:()=>edit(p,other,false),findReturn:findOther,again:begin,done:()=>d.close()})
    }catch(e){bad(e)}
  }
  begin()
}
