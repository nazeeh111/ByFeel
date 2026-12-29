import {$,btn,bind,esc,field,errorAt,panelError} from './ui.mjs'
import {callFrames} from './calls.mjs'
import {checkedWindowProof,closeEvidence,nextInside,openingGap} from './closer.mjs'
import {frame} from './book.mjs'
import {windowNext,challengeWindow,windowFits} from './window.mjs'

const timeReply=v=>v===-1?'Too early':v===0?'Right now':v===1?'Too late':v===null?'Can’t tell':'Unasked'
const viewStill=(src,alt)=>`<span class="callPhoto"><img src="${esc(src)}" alt="${esc(alt)}"></span>`
function judgeButtons(){
  return `<div class="whenButtons">${btn('Too early','beforeWindow')}${btn('Right now','inWindow')}${btn('Too late','afterWindow')}</div>`
}
function wireJudgments(root,answer,undo){
  bind({beforeWindow:()=>answer(-1),inWindow:()=>answer(0),afterWindow:()=>answer(1),passWindow:()=>answer(null),undoWindow:undo},root)
}
const windowAdvice={
  conflict:'These choices go back and forth. Try one shorter passage or keep the individual observations.',
  repeats:'The sign returns. Look at one turn of the movement at a time.',
  unknown:'Pictures alone may miss a sound, a smell or resistance in the hand. Ask for that sign.',
  missed:'No good picture was marked. The moment may fall between pictures or outside the clip. Try a closer replay.',
  observed:'These choices apply to this take. A different spoon, ingredient or pace can change the timing.'
}
function windowStrip(r,answers,map) {
  return `<div class="callSequence">${map.map((j,i)=>{
    const word=timeReply(answers.find(([a])=>a===i)?.[1])
    return `<figure><img src="${esc(r.images[j])}" alt="Picture ${j+1}"><figcaption>${j+1} · ${word}</figcaption></figure>`
  }).join('')}</div>`
}
function showCloser(closer=[],gap,map){
  if(!closer.length||!gap)return ''
  return `<p class="small">Between pictures ${map[gap.high]} and ${map[gap.high]+1} · in time order</p>
    <div class="whenExamples">${closer.map(({quarter,reply,photo},i)=>({quarter,reply,photo,i})).sort((a,b)=>a.quarter-b.quarter)
      .map(({photo,reply,i})=>`<figure>${viewStill(photo,'Closer view '+(i+1))}
      <figcaption>Closer view ${i+1}</figcaption><strong>${timeReply(reply)}</strong></figure>`).join('')}</div>`
}
export function windowRecord(r,attempt=null,paper=false){
  const {move,sets}=r.calls,set=sets[0],map=callFrames(r.images)
  const {status,rows,examples}=closeEvidence(r,map)
  const own=slot=>attempt?.find(([j])=>slot.at===j)?.[1]
  const differences=attempt?examples.filter(slot=>own(slot)!==slot.reply):[]
  const title=!attempt?'When would you act?':!differences.length?'You chose the same moments':'Look at the difference'
  const gap=openingGap(map.length,set.answers)
  const extras=showCloser(set.closer,gap,map)
  return `<div class="stack">
    <h2>${title}</h2><p class="callMove">${esc(move)}</p>
    <div class="whenExamples">${examples.map(slot=>`<figure>${viewStill(slot.image,slot.label+' · '+timeReply(slot.reply))}
      <figcaption>${slot.label}</figcaption><strong>${timeReply(slot.reply)}</strong>
      ${attempt?`<p class="small">You chose “${timeReply(own(slot))}”</p>`:''}</figure>`).join('')}</div>
    ${set.sign?`<blockquote>${esc(set.sign)}</blockquote>`:''}
    <p class="note">${windowAdvice[status]}</p>
    ${paper?`<p>${rows.map(row=>row.label+' · '+timeReply(row.reply)).join(' / ')}</p>${extras}`:
    `<details><summary>Review every choice</summary>
      <p class="small">The pictures are back in time order. An unasked picture carries no verdict.</p>
      ${windowStrip(r,set.answers,map)}${extras}</details>`}
  </div>`
}

export const windowStyle=`
.whenButtons,.whenExamples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.whenButtons button{padding:12px 8px;color:var(--deep);border-color:var(--deep)}
.whenExamples figure{min-width:0;align-self:start}
.whenExamples figure:only-child{grid-column:1/-1;max-width:300px}
.whenExamples strong{display:block;color:#10574f;margin:4px 0}
.whenExamples .callPhoto img{width:100%;height:auto;max-height:none}
@media(max-width:500px){.whenButtons,.whenExamples{gap:7px}.whenButtons button{font-size:.92rem;padding:10px 5px}
  .whenExamples figcaption,.whenExamples .small{font-size:.85rem}.whenExamples strong{font-size:.93rem}}
@media print{.whenExamples .callPhoto img{max-height:42mm;object-fit:contain}}
`

export function windowInterview(root,r,task,{probe=null,onExit,onKeep,style}){
  const map=callFrames(r.images),n=map.length,answers=[],closer=[]
  let sign='',shape=''
  function render(title,tag,html,events){
    root.innerHTML=`<style>${style}</style><div class="stack decision">
      <p class="kicker">${tag}</p><h1 tabindex="-1">${esc(title)}</h1><p class="callMove">${esc(task)}</p>${html}
      ${btn('Discard and return','leaveWindow','link','back')}</div>`
    bind({leaveWindow:onExit,...events},root)
    $('h1',root).focus({preventScroll:true});window.scrollTo(0,0)
  }
  function ask(check=false){
    const i=check?challengeWindow(n,answers):windowNext(n,answers)
    if(i===null)return review()
    render('Is this the moment?',check?'One extra check':'Picture choice '+(answers.length+1)+' of up to 5',`
      ${viewStill(r.images[map[i]],'A moment from your recording')}
      <p>Would you make the move at this exact moment? The pictures arrive out of order.</p>
      ${judgeButtons()}
      <div class="actions">${btn('Can’t tell','passWindow','plain')}${answers.length?btn('Undo','undoWindow','link'):''}</div>`)
    wireJudgments(root,v=>{answers.push([i,v]);if(check)review();else ask()},()=>{if(!check){answers.pop();ask()}else review()})
  }
  async function inside(request){
    const stop=new AbortController()
    render('One closer look','From the original clip','<p role="status" id="waitingForFrame">Finding the picture…</p>',{
      leaveWindow:()=>{stop.abort();onExit()}
    })
    const waiting=$('#waitingForFrame',root)
    try{
      const photo=frame(await probe(map,request,stop.signal))
      if(!waiting.isConnected||stop.signal.aborted)return
      if(r.images.includes(photo)||closer.some(p=>p.photo===photo))return review('This is a repeat of a picture you already have. A shorter clip with more frames may help.')
      render('What about this moment?','Closer view '+(closer.length+1)+' of up to 2',`
        ${viewStill(photo,'Another moment from the original recording')}
        <p>Check the crop again. Only keep this picture if you have permission.</p>
        ${judgeButtons()}
        <div class="actions">${btn('Skip this picture','passWindow','plain')}</div>`)
      wireJudgments(root,v=>{
        if(v===null)return review('Skipped. This extra picture will stay out of the lesson.')
        closer.push({quarter:request.quarter,reply:v,photo})
        review()
      })
    }catch{
      if(waiting.isConnected&&!stop.signal.aborted)review('This frame could not be read. You can keep your earlier pictures.')
    }
  }
  function review(stopReason=''){
    const challenge=closer.length?null:challengeWindow(n,answers)
    const gap=openingGap(n,answers)
    const request=probe&&!stopReason&&nextInside(n,answers,closer)
    const exact=windowFits(n,answers).exact
    const unknown=answers.some(([,v])=>v===null)
    const found=answers.some(([,v])=>v===0)||closer.some(v=>v.reply===0)
    const missing=answers.every(([,v])=>v===-1)?'The last picture was still too early. Look later in the recording.':
      answers.every(([,v])=>v===1)?'The first picture was already too late. Look earlier in the recording.':
      request?'You went straight from too early to too late. There may be a useful picture in between.':windowAdvice.missed
    const msg=!exact.length?windowAdvice.conflict:unknown?windowAdvice.unknown:
      !found?missing:'Do your choices mark one stretch of time? Check the unasked pictures too. The camera can miss what you felt.'
    render('Check the whole sequence','In time order',`
      <p class="note">${msg}</p>${windowStrip(r,answers,map)}
      ${showCloser(closer,gap,map)}
      ${stopReason?`<p role="status">${esc(stopReason)}</p>`:''}
      ${request?`<div class="stack tight">${btn(closer.length?'Look once more':'Look between them','insideWindow','primary','film')}
        <p class="small">Read one more picture from the original clip between pictures ${map[gap.high]} and ${map[gap.high]+1}. The crop stays the same.</p></div>`:''}
      ${closer.length?btn('Remove closer views','removeCloser','link'):''}
      ${challenge===null?'':`<div class="stack tight">${btn('Test one more picture','probeWindow','secondary','film')}
        <p class="small">Optional. This picture can test whether one mistaken answer changed the story.</p></div>`}
      <fieldset class="stack tight">
        <legend>Was there one good stretch in this take?</legend>
        ${[['once','Yes, only once'],['again','The sign came and went'],['unsure','I’m not sure']].map(([v,label])=>`<label class="check">
          <input name="windowShape" type="radio" value="${v}" ${shape===v?'checked':''}>${label}</label>`).join('')}
      </fieldset>
      ${field('windowSign','What changes at the edge? (optional)',sign,unknown?'A sound, a smell, a little resistance…':'What gives it away?',240)}
      <label class="check"><input type="checkbox" id="keepWindow">I agree to keep my choices and these words with the replay.${closer.length?' I checked the crop and have permission to keep '+closer.length+' extra '+(closer.length===1?'picture.':'pictures.'):''}</label>
      ${panelError}
      <div class="actions">${btn('Keep the choices','approveWindow','primary','check')}${btn('Redo','redoWindow','link')}</div>`,
      {insideWindow:()=>{notes();inside(request)},
       removeCloser:()=>{notes();closer.length=0;review()},
       redoWindow:()=>{answers.length=0;closer.length=0;shape='';sign='';ask()},
       probeWindow:()=>{notes();ask(true)},
       approveWindow:()=>{
         notes()
         if(!shape)return errorAt($('.error',root),'Choose once, repeating or unsure.')
         if(!$('#keepWindow',root).checked)return errorAt($('.error',root),'Check permission before keeping the answers.')
         try{onKeep(checkedWindowProof(r.images,n,{v:2,move:task,sets:[{answers,sign,shape,...(closer.length?{closer}:{})}]},frame))}
         catch(err){errorAt($('.error',root),err.message)}
       }})
    function notes(){
      sign=$('[name=windowSign]',root).value.trim()
      shape=$('[name=windowShape]:checked',root)?.value||''
    }
  }
  ask()
}

export function windowPractice(root,r,{draw,fiction,afterPractice,onExit,setup}){
  const {move}=r.calls
  const map=callFrames(r.images)
  const pack=closeEvidence(r,map).examples
  let deck=[],answers=[]
  function summary(){
    draw('The maker’s choices',`${fiction}${windowRecord(r,answers.length?answers:null)}
      <div class="actions">${btn(afterPractice?'Continue the lesson':'See the lesson','finishWindow','primary')}
        ${pack.length?btn('Try the pictures','againWindow','secondary'):''}</div>
      <p class="small">These are the original pictures. Try the same decision on a new attempt before calling it learned.</p>`,
      {finishWindow:afterPractice||onExit,againWindow:start})
  }
  function ask(){
    const i=deck[answers.length]
    if(i===undefined)return summary()
    draw('Would you act here?',`<p class="callMove">${esc(move)}</p>
      ${viewStill(i.image,'A moment in the recorded sequence')}
      <p>Make your own choice for this picture. The maker’s answers will stay hidden until you finish.</p>
      ${judgeButtons()}<div class="actions">${btn('Can’t tell','passWindow','plain')}${answers.length?btn('Undo','undoWindow','link'):''}</div>`,
      {},'Your call · '+(answers.length+1)+' of '+deck.length)
    wireJudgments(root,v=>{answers.push([i.at,v]);ask()},()=>{answers.pop();ask()})
  }
  function start(){
    answers=[]
    deck=pack.slice()
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[deck[i],deck[j]]=[deck[j],deck[i]]
    }
    ask()
  }
  if(afterPractice)return start()
  draw('Catch the moment',`<p class="callMove">${esc(move)}</p>
    ${viewStill(r.images[map[0]],'The beginning of this passage')}
    <p>There can be a time to wait, a time to act and a point when the moment has passed. Compare your judgment with the pictures the maker chose.</p>
    ${fiction}
    ${pack.length?btn('Try the pictures','practiceWindow','primary','practice'):''}
    <div class="actions">${btn('See the choices','showWindow','secondary')}${btn('Record new choices','editWindow','link')}</div>`,
    {practiceWindow:start,showWindow:summary,editWindow:setup},'One short passage')
}
