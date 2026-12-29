import {$,$$,btn,bind,esc,errorAt,download,panelError} from './ui.mjs'
import {newQuestion,returnNext} from './return.mjs'
import {remainingPicture,messageNumber,messageRecord,feedbackAt,visibleDifference} from './complete.mjs'
import {creditBlock} from './example.mjs'
import {canLock} from './private.mjs'

const hereWord=v=>v===-1?'Too early':v===0?'Right now':v===1?'Too late':v===null?'Can’t tell':'Not asked'
const whyHere={
  conflict:'The answers went back and forth. This may be a repeating movement. Compare the individual pictures.',
  refused:'Some pictures were hard to judge. A sound or the feel of the tool might help.',
  repeats:'The sign came and went. For a closer comparison, film one pass through the movement.',
  unsure:'The maker wasn’t sure about the sequence. Try a different view or another sign.',
  once:'The maker saw one opportunity here. Other materials, tools and speeds may change it.'
}
const responseStyle=`
.backGrid button{display:grid;gap:4px;min-width:0;padding:4px;border:2px solid transparent;border-radius:12px;background:#f4f2e9;color:#21403a;font-size:.94rem}
.backGrid button[aria-pressed="true"]{border-color:var(--deep);color:white;background:var(--deep)}
.backGrid img{width:100%;display:block}
.onePicture{max-width:415px;width:100%;margin:0 auto}
.replyDigits{font-size:clamp(1.3rem,6vw,2.2rem);letter-spacing:.04em;line-height:1.35;font-variant-numeric:tabular-nums;color:var(--deep);user-select:all}
.sideChoices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.sideChoices figure{min-width:0}
.sideChoices figcaption{margin-top:6px}
`

// The sender supplies a clean object only. No raw clip or previous lesson
// can be serialized by this view. Choice is kept in this closure.
export function returnView(root,q,{onExit,style='',receiver=false,onWorking=()=>{}}){
  const {images,move}=q,n=images.length
  let choice=null,answers=[],extra=[],shape='',records=[],local=false
  const note=q.credit?'<p class="small">Sample food footage. These practice choices come from the people using the app.</p>':''
  const photo=(j,alt)=>`<span class="callPhoto"><img src="${esc(images[j])}" alt="${esc(alt)}"></span>`
  const picture=(j,label)=>`<figure>${photo(j,'Picture '+(j+1)+' · '+label)}<figcaption>${esc(label)} · ${j+1}</figcaption></figure>`
  function show(title,tag,body,actions={},exit='Leave this check'){
    root.innerHTML=`<style>${style}${responseStyle}</style><div class="stack decision">
      <p class="kicker">${esc(tag)}</p><h1 tabindex="-1">${esc(title)}</h1>
      <p class="callMove">${esc(move)}</p>${body}${panelError}
      ${exit?btn(exit,'leaveReturn','link','back'):''}
      ${q.credit?creditBlock():''}</div>`
    bind({leaveReturn:onExit,...actions},root)
    $('h1',root).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function warn(msg){errorAt($('.error',root),msg)}
  function sequence(r){
    const all=[...r.answers,...r.extra]
    return `<div class="callSequence">${images.map((src,i)=>`<figure><img src="${esc(src)}" alt="Picture ${i+1}">
       <figcaption>${i+1} · ${hereWord(all.find(([at])=>at===i)?.[1])}</figcaption></figure>`).join('')}</div>`
  }
  function pick(){
    local=false
    show('When would you do it?','Your attempt',`
      <p>Pick the picture closest to your decision. Think of the sign you used. The maker will see the pictures without your choice.</p>
      <div class="callSequence backGrid" role="group" aria-label="Choose your moment">${images.map((src,i)=>`
        <button type="button" data-position="${i}" aria-pressed="${choice===i}" aria-label="Picture ${i+1}"><img src="${esc(src)}" alt="">${i+1}</button>`).join('')}</div>
      <div id="chosenMoment" class="stack tight" role="status"></div>
      ${btn('Keep my choice here','setChoice','primary','check')}${note}`,{setChoice:prepare},'Back')
    const tiles=$$('[data-position]',root)
    function mark(){
      $('[data-act=setChoice]',root).disabled=choice===null
      tiles.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===choice)))
      $('#chosenMoment',root).innerHTML=choice===null?'':`<div class="onePicture">${picture(choice,'Your choice')}</div>`
    }
    tiles.forEach((b,i)=>b.onclick=()=>{choice=i;mark()})
    mark()
  }
  function prepare(){
    if(!Number.isInteger(choice))return
    onWorking()
    show('Keep this number to yourself','Picture '+(choice+1)+' of '+n,`
      <div class="onePicture">${picture(choice,'Your private choice')}</div>
      <p>Remember <strong>picture ${choice+1}</strong> or write it down. The question file leaves out your choice. To resume another day, keep both the file and your private number.</p>
      ${btn('Pass this device','handOver','primary','practice')}
      <p class="small">The next screen hides your choice. Anyone holding this device may still be able to see the rest of the notebook.</p>
      ${canLock()?`<section class="sheet stack tight"><h2>In another kitchen</h2>
        <p>Keep a copy and give the same question file to the maker. They open it in BY FEEL and tell you a short number. You’ll need your private picture number if you return later.</p>
        <details><summary>Inspect the question</summary><p>${esc(move)}</p>
          <div class="stripGrid">${images.map((s,i)=>`<img src="${esc(s)}" alt="Picture ${i+1}">`).join('')}</div></details>
        <label class="check"><input type="checkbox" id="permissionReturn">I have permission to share these ${n} pictures and the action above. They contain no private details I want to withhold.</label>
        ${btn('Save the question','sendReturn','secondary','share')}
        <p class="small">Plain JSON. Anyone with it can read the words and see the pictures. A visible action or the way you framed this clip could give your decision away. There is no sound, marked time or chosen picture number.</p>
        ${btn('Enter a reply','typeReturn','plain')}</section>`:'<p>Use a browser with Web Crypto to exchange a question file.</p>'}
      ${btn('Change my choice','chooseAgain','link')}`,{
      chooseAgain:pick,handOver:()=>{local=true;handoff()},
      sendReturn:()=>{
        if(!$('#permissionReturn',root).checked)return warn('Review the pictures and confirm permission first.')
        $('.error',root).hidden=true
        download('BY FEEL question.json',JSON.stringify(q))
      },
      typeReturn:enter
    })
  }
  function handoff(){
    show('A question for the maker','Your turn',`
      <p>When would you make this move? The pictures will come out of order. You won’t see the learner’s choice. You can skip a picture you can’t judge.</p>
      <p class="small">Up to seven choices, then a chance to check the whole sequence. Your answers are for the learner. Only judge a familiar, low-risk task.</p>
      ${btn('Make my calls','beginReturn','primary','film')}
      ${local?'':btn('I have a reply','typeReturn','secondary')}
      ${note}`,{beginReturn:()=>{onWorking();answers=[];extra=[];shape='';ask()},typeReturn:enter},local?'':'Close question')
  }
  function ask(more=false){
    const rows=more?extra:answers
    const next=more?remainingPicture(n,[...answers,...extra]):returnNext(n,answers)
    if(next===null)return review()
    const tag=more?'Every picture · '+(answers.length+extra.length+1)+' of '+n:'Your call · '+(answers.length+1)+' of up to 7'
    function put(v){rows.push([next,v]);ask(more)}
    show('Is this the moment?',tag,`
      <div class="onePicture">${photo(next,'A moment in this attempt')}</div>
      <p>Would you make the move in this picture?</p>
      <div class="whenButtons">${btn('Too early','replyWait')}${btn('Right now','replyYes')}${btn('Too late','replyPast')}</div>
      <div class="actions">${btn('Can’t tell','replySkip','plain')}${rows.length?btn('Undo','replyUndo','link'):''}
        ${more?btn('Skip extra questions','replyShort','link'):''}</div>`,{
      replyWait:()=>put(-1),replyYes:()=>put(0),replyPast:()=>put(1),replySkip:()=>put(null),
      replyUndo:()=>{rows.pop();ask(more)},replyShort:()=>{extra=[];review()}
    },local?'End without comparing':'Leave this check')
  }
  function review(){
    const unasked=n-answers.length-extra.length
    show('Check your answers','In time order',`
      ${sequence({answers,extra})}
      ${unasked?`<p>${unasked} ${unasked===1?'picture still has':'pictures still have'} no answer. The learner may have chosen one of them.</p>
        ${btn('Judge the rest','replyMore','secondary')}`:'<p>You saw every picture. A “can’t tell” is still useful.</p>'}
      <fieldset class="stack tight"><legend>Did you see one good stretch?</legend>
        ${[['once','Yes, once'],['again','It came and went'],['unsure','I’m not sure']].map(([k,v])=>`<label class="check">
          <input type="radio" name="replyShape" value="${k}" ${shape===k?'checked':''}>${v}</label>`).join('')}</fieldset>
      <label class="check"><input id="replyConsent" type="checkbox">I agree to pass these answers to the learner.</label>
      <div class="actions">${btn(local?'Hand back the device':'Get my reply number','replyFinish','primary','check')}
        ${btn('Start over','replyRedo','link')}</div>`,{
      replyMore:()=>{shape=$('[name=replyShape]:checked',root)?.value||'';ask(true)},
      replyRedo:()=>{answers=[];extra=[];shape='';ask()},
      replyFinish:async b=>{
        shape=$('[name=replyShape]:checked',root)?.value
        if(!shape||!$('#replyConsent',root).checked)return warn('Choose one answer about the sequence and confirm permission.')
        const r={answers,shape,extra}
        if(local){
          records.push(r)
          return backToLearner()
        }
        b.disabled=true
        try{
          const value=await messageNumber(q,r)
          if(!b.isConnected)return
          show('Your reply','For the learner',`
            <div class="sheet stack tight"><p class="replyDigits" id="answerNumber">${value}</p>
              <p>Read out every digit, including zeros. Only the original question file will give the intended comparison.</p></div>
            <p>These digits carry your picture judgments and whether the sign came and went. They contain no pictures. Anyone with the question and number can read your answers.</p>
            <details><summary>What the learner will see</summary>${sequence(r)}</details>`,{},'Close question')
        }catch(err){if(b.isConnected){b.disabled=false;warn(err.message)}}
      }
    },'End without comparing')
  }
  function backToLearner(){
    show('Pass it back','Answers ready',`
      <p>Let the learner choose whether to ask another person before looking at the result.</p>
      ${btn('See my comparison','viewReturn','primary','check')}
      ${records.length===1?btn('Ask a second maker','againReturn','secondary'):''}`,{
      viewReturn:results,againReturn:handoff
    },'End without comparing')
  }
  function enter(){
    const first=records.length===0
    show('Check a reply',first?'Your attempt':'Second maker',`
      <p>Use the same question file you shared. The number includes a check for mistakes. It can’t confirm who answered.</p>
      <form class="stack" id="readReply">
        ${choice===null?`<label>Your private picture number<input name="picture" type="number" min="1" max="${n}" step="1" required inputmode="numeric"></label>`:
          `<p class="note">Your choice · picture ${choice+1}</p>`}
        <label>Their reply<input name="number" type="text" autocomplete="off" inputmode="numeric" maxlength="24" required></label>
        <p class="small">Nine digits, or fourteen if they chose to judge the remaining pictures.</p>
        <button class="primary" type="submit">See the comparison</button></form>`,
      {},'Close question')
    const form=$('#readReply',root)
    form.onsubmit=async e=>{
      e.preventDefault()
      const b=$('button',form)
      if(b.disabled)return
      const at=choice??(+form.elements.picture.value-1)
      b.disabled=true
      try{
        const r=await messageRecord(q,form.elements.number.value)
        if(!form.isConnected)return
        choice=at;records.push(r);results()
      }catch(err){if(form.isConnected){b.disabled=false;warn(err.message)}}
    }
  }
  function resultRow(record,k){
    const result=feedbackAt(n,choice,record),best=result.accepted[0]
    const label=result.direct===undefined?'They didn’t judge your picture':result.direct===null?'They couldn’t tell':hereWord(result.direct)
    const target=best===choice?result.accepted[1]:best
    const alternate=Number.isInteger(target)
    const hint=result.direct===undefined&&result.robust!==undefined?`<details><summary>What the sequence suggests</summary>
      <p>Possibly “${hereWord(result.robust)}.” This estimate assumes one continuous opportunity and at most one mistaken tap. If a sign returns it can be wrong. The maker didn’t judge this picture.</p></details>`:''
    const nearby=!alternate?best===choice?'This is a moment they marked “Right now.”':'They didn’t mark any picture “Right now.” Try a shorter passage or ask for a different sign.':
      best===choice?'They also accepted another moment. What do these two pictures have in common?':'Look for what changed between your choice and a moment they accepted.'
    return `<section class="stack tight sheet"><p class="kicker">${records.length===2?(k?'Second reply':'First reply'):'Their reply'}</p>
      <h2>${label}</h2>
      <div class="${alternate?'sideChoices':'onePicture'}">${picture(choice,'Your choice')}${alternate?picture(target,'They’d act'):''}</div>
      <p>${nearby}</p><p class="small">${whyHere[result.reason]}</p>${hint}
      <details><summary>Every direct answer</summary>${sequence(record)}</details></section>`
  }
  function results(){
    const witness=records.length===2&&visibleDifference(n,...records,choice)
    const contrast=records.length!==2?'':witness?`<section class="note stack tight"><h2>Where they differed</h2>
        <div class="onePicture">${picture(witness[0],witness[0]===choice?'Both judged your choice':'Both judged this picture')}</div>
        <p>First reply · ${hereWord(witness[1])}<br>Second reply · ${hereWord(witness[2])}</p>
        <p>This difference belongs to this take. Try each way in another attempt.</p></section>`:
        '<p class="note">No shared picture has two different definite answers. This doesn’t establish that the two people would always agree.</p>'
    show('Your moment, their eyes','Picture '+(choice+1)+' of '+n,`
      ${contrast}${records.map(resultRow).join('')}
      ${!local&&records.length===1?btn('Check a second reply','anotherReply','secondary'):''}
      <p>Try again without the screen. Tell yourself what to watch for before looking back. Agreement here does not establish a match in the finished result.</p>
      ${btn('Finish','closeReturn','primary','check')}${note}`,{closeReturn:onExit,anotherReply:enter},'')
  }
  if(receiver)handoff()
  else pick()
}

export function prepareReturn(root,images,move,example,options){
  returnView(root,newQuestion(images,move,example),options)
}
