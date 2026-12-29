import {prepareReturn} from './return-view.mjs'
import {windowRecord,windowStyle,windowInterview,windowPractice} from './window-view.mjs'
import {callAnchor,callFrames,nextCall,compareCalls,checkCalls,callBounds} from './calls.mjs'
import {$,esc,btn,bind,field,panelError,errorAt} from './ui.mjs'

const callLabel=y=>y===true?'By now':y===false?'Not yet':y===null?'Can’t tell':'Not asked'
const shapeText={once:'One change',again:'The sign comes and goes',unsure:'Unsure from pictures'}
const callName=(i,n)=>n===1?'Maker':i?'Second cook':'First cook'
function markedCall(src,alt,spot){
  return `<span class="callPhoto"><img src="${esc(src)}" alt="${esc(alt)}">${spot?
    `<span aria-hidden="true" class="lookHere" style="left:${spot[0]/10}%;top:${spot[1]/10}%"></span>`:''}</span>`
}
function cueCards(r,sets) {
  const indexes=callFrames(r.images)
  return `<div class="callCues">${sets.map((s,k)=>{
    const i=callAnchor(s.answers)
    const where=s.spot?' · Marked '+Math.round(s.spot[0]/10)+'% across, '+Math.round(s.spot[1]/10)+'% down':''
    const caption=i===null?'No clear picture':'Picture '+(indexes[i]+1)+' · '+callLabel(s.answers.find(([j])=>i===j)[1])
    return `<section class="stack tight"><h3>${callName(k,sets.length)}</h3>
      ${i===null?'':`<figure>${markedCall(r.images[indexes[i]],caption+where,s.spot)}<figcaption>${caption}${s.spot?' · Their mark':''}</figcaption></figure>`}
      ${s.sign?`<p class="preserve">“${esc(s.sign)}”</p>`:''}
      <p class="small">${shapeText[s.shape]}</p></section>`
  }).join('')}</div>`
}
function callProof(r,sets,viewer) {
  const indexes=callFrames(r.images)
  const labels=sets.map((s,i)=>callName(i,sets.length))
  const rows=sets.map(s=>s.answers)
  if(viewer){rows.push(viewer);labels.push('You')}
  const positions=indexes.map((_,i)=>i).filter(i=>rows.some(s=>s.some(([j])=>i===j)))
  return `<table class="callTable"><thead><tr><th scope="col">Picture</th>${labels.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead>
    <tbody>${positions.map(i=>`<tr><th scope="row">${indexes[i]+1}</th>${rows.map(s=>`<td>${callLabel(s.find(([j])=>i===j)?.[1])}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}

// The first two sets are maker records. A practice response never enters a
// lesson, file or notebook. Every statement about a picture is a direct mark.
export function callRecord(r,viewer=null,paper=false) {
  if(r.calls.v===2)return windowRecord(r,viewer,paper)
  const {move,sets}=r.calls
  const map=callFrames(r.images),n=map.length
  const own=sets[0].answers,other=sets[1]?.answers||viewer
  const result=other?compareCalls(n,own,other):null
  const index=result?.focus?.i
  const later=sets.length===2?'the second cook':'you'
  const first=sets.length===2?'the first cook':'the maker'
  let title=sets.length===2?'Two calls on one picture':'The maker’s call'
  let copy=''
  if(result){
    const {earlier,skipped,reversal,focus,common,atPicture}=result
    title=focus?'Here’s where the answers split':common.length?'No split in the shared answers':'No clear picture in common'
    const unstable=sets.some(s=>s.shape!=='once')
    if(reversal||unstable||skipped)copy=reversal?'At least one set goes from “by now” back to “not yet.” Try a shorter clip of one change.':unstable?'A person flagged a repeating or unclear change. Ask what happened just before this picture.':'A picture left someone unsure. Check what the hand felt or the ear heard.'
    else if(earlier)copy=`If this is one continuous change, ${earlier===1?first:later} would act earlier in this clip even allowing one mistaken tap each. ${atPicture?'The difference holds at this picture too.':'The order holds. The exact picture could change.'}`
    else if(focus)copy='These are different answers. A single slip each could change the order. Try a second take.'
    else copy='A difference may fall between pictures. Try another take with a change of tool or ingredient.'
  }
  const marks=sets.map((s,i)=>[callName(i,sets.length),s.answers])
  if(viewer)marks.push(['You',viewer])
  return `<div class="stack callResult">
    <h2>${title}</h2><p class="callMove">${esc(move)}</p>
    ${index!==undefined?`<figure>${markedCall(r.images[map[index]],'Picture '+(map[index]+1))}
      <figcaption>Picture ${map[index]+1} of ${r.images.length} · Same view, same move</figcaption></figure>
      <div class="callMarks">${marks.map(([who,a])=>`<div><span>${who}</span><strong>${callLabel(a.find(([i])=>i===index)?.[1])}</strong></div>`).join('')}</div>`:''}
    ${copy?`<p class="note">${copy}</p>`:''}
    ${cueCards(r,sets)}
    ${paper?callProof(r,sets,viewer):`<details><summary>Review every choice</summary>
      <p class="small">Picture numbers follow the replay. The questions came in a different order. Only an actual answer counts.</p>
      ${callProof(r,sets,viewer)}
      <p class="small">To compare order, we try every place where “not yet” could become “by now.” We keep every possibility within one tap of each person’s answers. If they overlap, the order is open. The result applies only to this take.</p></details>`}
    </div>`
}
export const callCss=`${windowStyle}
.callPhoto{position:relative;display:block;overflow:hidden;border-radius:14px;background:#e6e8de}
.callPhoto img{display:block;width:100%;height:auto}
.lookHere{position:absolute;width:17%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  border:3px solid #fff8da;box-shadow:0 0 0 2px #78420f,inset 0 0 0 1px #78420f;pointer-events:none}
.callMarks,.callCues{display:flex;gap:12px;flex-wrap:wrap}
.callCues{gap:24px}
.callCues section{flex:1 1 180px;min-width:0}
.callMarks>div{flex:1 1 80px;display:grid;gap:4px;padding:12px;background:#e8efe8;border-radius:14px;color:#1f473d;font-size:.94rem}
.callMarks strong{font-size:1.15rem}
.callMove{font-size:1.15rem;font-weight:550}
.callTable{width:100%;table-layout:fixed;border-collapse:collapse;margin:12px 0}
.callTable td,.callTable th{font-size:.9rem;vertical-align:top;text-align:left;padding:8px 3px;border-bottom:1px solid #d0d6cc;overflow-wrap:anywhere}
@media(max-width:410px){.callTable td,.callTable th{font-size:.805rem}.callMarks{gap:6px}.callMarks>div{padding:10px}}
@media print{.callPhoto{max-width:82mm}.callResult,.callTable{break-inside:auto}.callCues section{break-inside:avoid}}
`

// Two makers can answer independently at one table. A learner who opens a
// saved set sees the question before the cue, positions, or recorded answers.
export function decisionPage(root,r,{example=false,move='',probe=null,checking=false,onExit,onKeep,onWorking=()=>{},afterPractice=null}){
  const map=callFrames(r.images),n=map.length
  const existing=r.calls
  const fiction=example?'<p class="small">Real corn footage · Illustrative answers. The person in the recording did not supply these choices.</p>':''
  let sets=[],answers=[],task=move,mode='record'
  function draw(title,body,actions={},tag=''){
    root.innerHTML=`<style>${callCss}</style><div class="stack decision">
      ${tag?`<p class="kicker">${esc(tag)}</p>`:''}<h1 tabindex="-1">${esc(title)}</h1>${body}
      <div class="actions">${btn(mode==='record'&&(answers.length||sets.length)?'Discard and return':'Back','leave','link','back')}</div></div>`
    bind({leave:onExit,...actions},root)
    $('h1',root).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function start() {
    if(!n)return draw('Try another replay','<p>Choose at least four different pictures in order, without an exact repeat later. Look for one steady change.</p>')
    if(!existing)return setup()
    mode='practice'
    if(existing.v===2)return windowPractice(root,r,{draw,fiction,afterPractice,onExit,setup})
    if(afterPractice){sets=existing.sets;task=existing.move;answers=[];return ask()}
    draw('When would you make the move?',`
      <p class="callMove">${esc(existing.move)}</p>
      ${markedCall(r.images[map[0]],'The start of this replay')}
      <p>Make your own call on a few pictures before you see ${existing.sets.length===2?'how two people chose':'the maker’s answers'}. Each picture is a moment in the same take. There’s no clock.</p>
      ${fiction}
      ${btn('Make my call','myCall','primary','practice')}
      <div class="actions">${btn('See the answers','answers','plain')}${btn('Record new choices','record','plain')}</div>
      <p class="small">Your practice choices disappear when you leave. This is a visual exercise. For any safety decision, rely on qualified guidance.</p>`,
      {myCall:()=>{sets=existing.sets;task=existing.move;answers=[];ask()},answers:()=>review(existing),record:setup},'One decision')
  }
  function setup(){
    mode='record';answers=[];sets=[]
    draw('One clip, two ways',`
      ${markedCall(r.images[map[0]],'The first picture of this replay')}
      <p>Choose one move. You can show when to start it or when the opportunity passes.</p>
      <form class="stack" id="setMove">
      <label>What do you want to capture?<select id="questionType">
        <option value="start">When to start · one or two cooks</option>
        <option value="window" ${existing?.v===2?'selected':''}>When it’s just right · one cook</option>
        ${probe?`<option value="return" ${checking?'selected':''}>Check my timing · my own attempt</option>`:''}
      </select></label>
      <p class="small" id="questionHelp"></p>
      ${field('callMove','What move are you deciding about?',existing?.move||task,'e.g. Tip the spoonful back into the bowl.',140,false,true)}
      <p class="small">Name just the move. Keep names and private details out of this line. It travels with the lesson or the picture question.</p>
      ${existing?'<p class="note">A new set replaces these picture answers only after you keep the change and save the lesson.</p>':''}
      ${panelError}<button class="primary">Start the first turn</button></form>`)
    const type=$('#questionType',root)
    type.onchange=()=>{
      if(type.value==='return'){
        $('#questionHelp',root).textContent='Pick a picture in your attempt. The maker gets the same pictures without your choice. Use neutral wording that won’t give away your decision.'
        $('#setMove button.primary',root).textContent='Choose my moment'
        return
      }
      const w=type.value==='window'
      $('#questionHelp',root).textContent=w?'Pick a single stretch. Mark pictures as too early, right now or too late. You can check one more picture if needed.':'Each person answers alone. After the first turn, keep one set or pass the phone. Both people can see the answers when the second turn ends.'
      $('#setMove button.primary',root).textContent=w?'Find the right moment':'Start the first turn'
    }
    type.onchange()
    $('#setMove',root).onsubmit=e=>{
      e.preventDefault()
      task=$('[name=callMove]',root).value.trim()
      if(!task)return errorAt($('.error',root),'Name one move first.')
      onWorking()
      if(probe&&type.value==='return'){
        try{prepareReturn(root,r.images,task,example,{onExit,style:callCss,onWorking})}
        catch(err){errorAt($('.error',root),err.message)}
        return
      }
      if(type.value==='window')return windowInterview(root,r,task,{probe,onExit,onKeep,style:callCss})
      ask()
    }
  }
  function ask(){
    let i=nextCall(n,answers)
    const practice=mode==='practice'
    let extra=false
    if(i===null&&practice&&sets.length===2){
      const at=compareCalls(n,sets[0].answers,sets[1].answers).focus?.i
      if(at!==undefined&&!answers.some(([j])=>j===at)&&answers.filter(([,y])=>y===null).length<2){i=at;extra=true}
    }
    if(i===null)return practice?review(existing,answers):reflect()
    const answer=y=>{answers.push([i,y]);ask()}
    draw('By this point?',`<p class="callMove">${esc(task)}</p>
      ${markedCall(r.images[map[i]],'This moment in the silent replay')}
      <p>Would you already have made this move? Each picture stands on its own.</p>
      <div class="callButtons">${btn('Not yet','waitCall')}${btn('By now','actCall')}</div>
      <div class="actions">${btn('Can’t tell','skipCall','plain')}${answers.length?btn('Undo','undoCall','link'):''}</div>
      ${practice?'':'<p class="small">Choose what you would do. The other person’s answers stay hidden until both turns are over.</p>'}`,
      {waitCall:()=>answer(false),actCall:()=>answer(true),skipCall:()=>answer(null),undoCall:()=>{answers.pop();ask()}},
      (practice?'Your call':sets.length?'Second cook':'First cook')+' · '+(extra?'One last picture':'Choice '+(answers.length+1)+' of up to '+Math.min(n,5)))
  }
  function reflect(){
    const i=callAnchor(answers)
    const reversal=!callBounds(n,answers).exact.length
    const sequence=map.map((j,k)=>`<figure><img src="${esc(r.images[j])}" alt="Picture ${j+1}"><figcaption>${j+1} · ${callLabel(answers.find(([v])=>v===k)?.[1])}</figcaption></figure>`).join('')
    draw('What caught your eye?',`<p class="callMove">${esc(task)}</p>
      ${i===null?'':`<div class="stack tight">
        <p>${answers.find(([j])=>j===i)[1]?'Your first “by now” in time order.':'Your last “not yet” in time order.'} Tap what mattered, or use the arrow keys. This is optional.</p>
        <button type="button" class="pointCall" aria-label="Mark a spot with a tap or arrow keys">${markedCall(r.images[map[i]],'Picture '+(map[i]+1))}</button>
        <div class="actions"><span id="markPosition" class="small" role="status"></span>${btn('Clear mark','unspot','plain')}</div></div>`}
      ${field('callSign','What did you notice? (optional)','','A sign, a sound, or what you felt.',240)}
      <h2>Check in time order</h2><div class="callSequence">${sequence}</div>
      ${reversal?'<p class="note">A “not yet” follows a “by now.” We can show your answers but leave the order open.</p>':''}
      <fieldset class="stack tight"><legend>Does this show one change from waiting to acting?</legend>
        ${[['once','Yes, just once'],['again','It comes and goes'],['unsure','I can’t tell from these pictures']].map(([v,t])=>`<label class="check"><input type="radio" name="callShape" value="${v}">${t}</label>`).join('')}</fieldset>
      ${panelError}
      <div class="actions">${sets.length?'':btn('Pass the phone','passCall','primary','arrow')}${btn(sets.length?'Compare the answers':'Keep one turn','showCalls',sets.length?'primary':'secondary')}
      ${btn('Redo this turn','redoCall','link')}</div>`,{},sets.length?'Second cook':'First cook')
    let spot
    const pin=$('.pointCall',root)
    function place(coords){
      spot=coords
      pin.innerHTML=markedCall(r.images[map[i]],'Picture '+(map[i]+1),spot)
      $('#markPosition',root).textContent=spot?Math.round(spot[0]/10)+'% across, '+Math.round(spot[1]/10)+'% down':'No mark'
    }
    if(pin){
      const clamp=x=>Math.max(0,Math.min(1000,Math.round(x)))
      pin.onclick=e=>{
        if(!e.detail)return place(spot||[500,500])
        const b=pin.getBoundingClientRect()
        place([clamp((e.clientX-b.left)*1000/b.width),clamp((e.clientY-b.top)*1000/b.height)])
      }
      pin.onkeydown=e=>{
        const delta={ArrowUp:[0,-25],ArrowDown:[0,25],ArrowLeft:[-25,0],ArrowRight:[25,0]}[e.key]
        if(!Array.isArray(delta))return
        e.preventDefault();place(delta.map((v,k)=>clamp((spot?.[k]??500)+v)))
      }
    }
    const finish=pass=>{
      const shape=$('[name=callShape]:checked',root)?.value
      if(!shape)return errorAt($('.error',root),'Tell us whether this sign happens just once. You can choose “I can’t tell.”')
      const response={shape,answers,sign:$('[name=callSign]',root).value.trim(),...(spot?{spot}:{})}
      try{
        const checked=checkCalls(r.images,{v:1,move:task,sets:[...sets,response]})
        sets=checked.sets;answers=[]
        if(!pass)return review(checked,null,true)
        draw('Pass the phone',`<p>The first turn is hidden. Give the next cook a moment alone with the same decision. You can both look together afterwards.</p>
          ${btn('Start the second turn','secondCall','primary')}`,{secondCall:ask})
      }catch(err){errorAt($('.error',root),err.message)}
    }
    bind({passCall:()=>finish(true),showCalls:()=>finish(false),unspot:()=>place(),redoCall:()=>{answers=[];ask()}},root)
  }
  function review(calls,viewer=null,fresh=false){
    const summary=callRecord({...r,calls},viewer)
    draw(viewer?'Compare your call':'Look together',`
      ${!fresh?fiction:''}${summary}
      ${fresh?`<label class="check"><input type="checkbox" id="keepPermission">Everyone who answered agrees to keep their choices, words and marks with this replay.</label>
        ${panelError}${btn('Keep with this lesson','keepCalls','primary','check')}`:
        `<p class="small">Try again with your own materials. Recognizing a picture is one part of learning the move.</p>
          <div class="actions">${btn(afterPractice?'Continue the lesson':'See the lesson','seeCallLesson','primary')}${btn('Try again','repeatCall','secondary')}</div>`}`,
      {keepCalls:()=>{
        if(!$('#keepPermission',root).checked)return errorAt($('.error',root),'Check permission first or discard the answers.')
        onKeep(calls)
      },seeCallLesson:afterPractice||onExit,repeatCall:()=>{sets=existing.sets;answers=[];mode='practice';task=existing.move;ask()}})
  }
  start()
}
