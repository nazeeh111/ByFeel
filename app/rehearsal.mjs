import {$,$$,btn,bind,esc,field,errorAt,modal,panelError} from './ui.mjs'
import {compareMove,spiral} from './move.mjs'
import {sketch,sketchModal,videoMove,surface,strokeView,playMove,onPad,movePreview} from './trace.mjs'
import {checkedLesson} from './book.mjs'

export function moveShelf(){
  return `<section class="motionBox">
    ${movePreview(spiral())}
    <div><h2>Which way did the spoon go?</h2>
    <p class="small">The same swirl can start at the rim or in the middle. Try one with your finger.</p></div>
    <div class="actions">${btn('Try the swirl','swirl','secondary','practice')}${btn('Teach a move','newMove','link')}${btn('Compare moves','pairMove','link')}</div>
  </section>`
}

export function motionEditor(root,m,getClip,onChange=()=>{}){
  function refresh(){
    const n=m.moves?.length||0
    root.innerHTML=`<div class="stack tight">
      <h3>${n?'Your movement':'Can you show the movement?'}</h3>
      ${!n?`<p class="small">Draw the path of the tool. ${getClip?.()?.start!=null?'Or follow a visible point between your two video markers. No footage is attached to the path.':'Start at the same angle and keep the direction of the move.'}</p>`:
      `<p class="small">${n<3?'Repeat the same move to show how much varies. ':''}These paths keep relative size and rhythm. Camera angle matters.</p>
      ${m.moves.map((v,i)=>`<div class="row">${movePreview(v)}<span class="small">${v.kind==='point'?'Marked points':v.kind==='film'?'Video path':'Hand drawn'}${v.seconds?' · '+v.seconds+' s':''}</span>
      ${btn('Remove','removeMove'+i,'plain','trash')}</div>`).join('')}`}
      ${n<3?`<div class="actions">${btn(n?'Repeat the move':'Draw it','sketch','secondary','edit')}
      ${getClip?.()?.start!=null?btn('Follow a point in the video','follow','link'):''}</div>`:''}
    </div>`
    const add=move=>{m.moves??=[];m.moves.push(move);onChange();refresh()}
    const actions={
      sketch:()=>sketchModal(add),
      follow:()=>{const {video,start,end}=getClip();videoMove(video,start,end,add)}
    }
    m.moves?.forEach((_,i)=>actions['removeMove'+i]=()=>{
      m.moves.splice(i,1)
      if(!m.moves.length)delete m.moves
      onChange();refresh()
    })
    bind(actions,root)
  }
  refresh()
}

export function createMove(root,finish,guard,initial=null){
  const m={sense:'sight',reason:'manual',at:null,near:null,action:'',cue:'',early:'',late:'',change:'unknown',adapt:'',stills:[]}
  root.innerHTML=`<div class="heading"><div><h1>Teach a move</h1>
    <p>Trace the path of a spoon, a brush or a tool as you remember it. Leave out names and signatures.</p></div></div>
    <div class="grid work"><section class="six sheet stack" id="sketchNow"></section>
    <section class="six stack">
      <form id="nameMove" class="stack">${field('title','What shall we call it?','','e.g. The last fold',90,false,true)}
      ${field('by','Whose way? (optional)','','Nickname',60)}
      ${field('action','What does the hand do?','','e.g. Sweep under the mixture and lift.',480,true,true)}
      ${field('cue','What tells you to finish? (optional)','','e.g. The last pale streak has gone.',480,true)}
      <p class="small">Only the paths, timing and words are kept. A drawn path is a rehearsal. Check the real result as you work.</p>
      ${panelError}<button class="primary" disabled id="keepMove">Finish lesson</button></form>
    </section></div>`
  const form=$('#nameMove',root),sketchRoot=$('#sketchNow',root)
  form.oninput=()=>guard(true)
  function state(){
    $('#keepMove').disabled=!m.moves?.length
    guard(true)
  }
  function haveMove(move){
    m.moves=[move];state()
    motionEditor(sketchRoot,m,null,state)
  }
  if(initial)haveMove(initial)
  else sketch(sketchRoot,null,haveMove)
  form.onsubmit=e=>{
    e.preventDefault()
    try{
      if(!m.moves?.length)throw Error('Show one move in the circle first.')
      const read=k=>form.elements[k].value.trim()
      if(!read('title')||!read('action'))throw Error('Give the move a name and a short instruction.')
      m.action=read('action');m.cue=read('cue')||'Watch where the movement begins and ends.'
      finish(checkedLesson({title:read('title'),instruction:read('action'),by:read('by'),kind:'open',moments:[m],samples:[],example:false}))
    }catch(err){errorAt($('.error',form),err.message)}
  }
}

export function filmAttempt(accept){
  let url=''
  const d=modal('Compare your video',`<div class="stack">
    <p>Film one move from the same angle. Keep the camera still. Pick a clear stretch of up to six seconds. This attempt won’t be stored.</p>
    <label class="check"><input type="checkbox" id="yesVideo">I have permission to use this video.</label>
    <label>Practice video<input type="file" accept="video/*" id="motionClip" disabled></label>
    <video id="trialVideo" aria-label="Your attempt" controls muted playsinline hidden></video>
    <div class="stack tight" id="clipTimes" hidden>
      <div class="row">${btn('Set start','startMark','secondary')}${btn('Set end','endMark','secondary')}</div>
      <p id="bounds" role="status"></p>${btn('Follow a point','track','primary')}</div>
    ${panelError}</div>`,()=>{if(url)URL.revokeObjectURL(url)})
  const player=$('#trialVideo'),input=$('#motionClip'),consent=$('#yesVideo')
  let a=0,b=0
  function show(){
    $('#bounds').textContent=`${a.toFixed(2)} to ${b.toFixed(2)} seconds`
    $('[data-act=track]',d).disabled=b-a<.25||b-a>6.01
  }
  const clear=()=>{
    player.pause();player.removeAttribute('src');player.load()
    if(url)URL.revokeObjectURL(url)
    url='';player.hidden=true;$('#clipTimes',d).hidden=true
  }
  consent.onchange=()=>{
    input.disabled=!consent.checked
    if(input.disabled){input.value='';clear()}
  }
  input.onchange=()=>{
    clear()
    if(!input.files[0]||!consent.checked)return
    $('.error',d).hidden=true
    player.onloadedmetadata=()=>{
      if(!Number.isFinite(player.duration)||player.duration<.25)return errorAt($('.error',d),'Choose a clip at least a quarter second long.')
      a=0;b=Math.min(6,player.duration)
      player.hidden=false;$('#clipTimes',d).hidden=false;show()
    }
    player.onerror=()=>{if(url)errorAt($('.error',d),'This browser could not open the recording.')}
    player.src=url=URL.createObjectURL(input.files[0])
  }
  bind({startMark:()=>{player.pause();a=player.currentTime;show()},endMark:()=>{player.pause();b=player.currentTime;show()},
    track:()=>{
      // Keep this local decoder alive while replacing the first dialog.
      const handle=url;url=''
      d.addEventListener('close',()=>{
        videoMove(player,a,b,accept)
        $('#dialog').addEventListener('close',()=>{
          player.pause();player.removeAttribute('src');player.load()
          if(handle)URL.revokeObjectURL(handle)
        },{once:true})
      },{once:true})
      d.close()
    }},d)
}

export function rehearse(root,refs,exit,{demo=false,title='Rehearse the move',hide=false,save=null}={}){
  let moves=refs,attempt=null,stop=()=>{},trial=0,clearGuide=hide
  function body(){
    stop()
    const ref=moves[0]
    root.innerHTML=`<div class="heading"><div><h1>${esc(title)}</h1><p>${demo?'Both swirls leave the same line. Watch where the spoon starts and how the pace changes.':'Use the same view. Size and overall speed can change. The order of the movement matters.'}</p></div>${btn('Back','exit','plain','back')}</div>
      <div class="grid work">
        <section class="six sheet" id="attempt"></section>
        <section class="six stack" id="guide"></section>
      </div>`
    const guide=$('#guide',root)
    if(!attempt){
      guide.innerHTML=`${demo?`<div class="tabs">
        ${btn('Start at the rim','in','secondary')}${btn('Start at the center','out','secondary')}</div>`:''}
        <div class="stack tight"><h2>${clearGuide?'Work from memory':'Try it your way'}</h2>
        <p>${clearGuide?'The path is hidden until you finish.':'Watch the dot once. Trace the move, then check one difference at a time.'}</p>
        <p>Prefer the real tool? Film one short attempt and follow the moving point. No video leaves this device.</p></div>
        <div class="actions">${btn('Compare a video','film','secondary','film')}${clearGuide?'':btn('Try without guide','blind','link')}</div>
        <p class="small">${demo?'These two paths are drawn examples. ':''}The comparison can’t see force, depth or the final texture.</p>`
      if(demo){
        const inside=ref.points[0][1]<-.35
        for(const [i,b] of $$('.tabs button',root).entries())b.setAttribute('aria-pressed',String(inside===(i===0)))
      }
      sketch($('#attempt',root),clearGuide?null:ref,v=>{attempt=v;trial++;body()},{label:'Compare my move'})
    }else{
      const advice=compareMove(moves,attempt)
      const x=advice.at
      const [gx,gy]=onPad(advice.ref.points[x]),[tx,ty]=onPad(attempt.points[x])
      const extra=advice.kind==='shape'||advice.kind==='direction'?`<line x1="${gx}" y1="${gy}" x2="${tx}" y2="${ty}" stroke="#1d302d" stroke-width="2"/>
         <circle cx="${tx}" cy="${ty}" r="6" fill="#a14624" stroke="white"/>
         <circle cx="${gx}" cy="${gy}" r="6" fill="#10574f" stroke="white"/>`:''
      const content=strokeView(advice.ref)+strokeView(attempt,'trialPath',false)+extra
      $('#attempt',root).innerHTML=`<div class="stack tight"><div class="padWrap">${surface(content,'Solid path for the maker, dashed path for your attempt.')}</div>
        <div class="row small"><span>Solid · maker</span><span>Dashed · yours</span></div>
        <div class="actions">${btn('Play together','playBoth','secondary','play')}${btn('Stop','stop','plain')}</div></div>`
      guide.innerHTML=`<p class="kicker">Attempt ${trial}${clearGuide?' · Without a guide':''}</p>
        <h2 class="call">${esc(advice.title)}</h2>
        <p>${esc(advice.detail)}</p>
        ${!advice.timed?'<p class="small">This comparison leaves out timing.</p>':''}
        <div class="actions">${btn('Try again','again','primary','practice')}${btn('From memory','blind')}</div>
        ${save?btn('Keep my version as a new move','save','link'):''}
        <p class="small">Two paths can look alike and still produce different results. Compare what happened to the material before changing your technique.</p>`
    }
    bind({exit:()=>{stop();exit()},in:()=>{moves=[spiral(false)];clearGuide=false;body()},out:()=>{moves=[spiral(true)];clearGuide=false;body()},
      again:()=>{clearGuide=false;attempt=null;body()},blind:()=>{clearGuide=true;attempt=null;body()},
      film:()=>filmAttempt(m=>{attempt=m;trial++;body()}),
      playBoth:()=>{
        stop()
        const svg=$('#attempt .motionPad')
        const a=playMove(svg,{...compareMove(moves,attempt).ref,seconds:3})
        const b=playMove(svg,{...attempt,seconds:3})
        const tips=$$('.movingTip',svg)
        tips[0].classList.add('teacherTip')
        stop=()=>{a();b()}
      },stop:()=>stop(),save:()=>save?.(attempt)
    },root)
  }
  body()
  return ()=>stop()
}
