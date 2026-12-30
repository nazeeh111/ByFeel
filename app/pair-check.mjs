import {checkedLesson} from './book.mjs'
import {canCoachPass,comparePasses,matchApproach,approachCue} from './approach.mjs'
import {passQuiz,passRow,passLegend} from './pass-view.mjs'
import {esc,$,btn,field,bind,panelError,errorAt} from './ui.mjs'

// Only after the two *new* histories are fixed, predict a choice. Nothing
// from the attempt is accepted as input to the persistent revision below.
export function predictPair(a,pair,w,h){
  if(!canCoachPass(a)||pair.length!==2||comparePasses(...pair,w,h)!=='opposite')return null
  const result=pair.map(p=>matchApproach(a,p,w,h))
  return result.includes('opposite')&&result.includes('matches')?result.indexOf('matches'):null
}
export function pauseDirection(lesson,index,words){
  const {id,...copy}=structuredClone(lesson)
  const m=copy.moments[index]
  if(!m?.approach||!canCoachPass(m.approach))throw Error('There is no active direction check on this moment.')
  copy.title=(copy.title.slice(0,78).trim()+' · Revised')
  m.approach.rule='paused'
  m.cue=approachCue(m.approach)
  if(words.trim())m.adapt=words.trim()
  delete m.replies;delete m.second
  return checkedLesson(copy)
}

// The browser keeps the rest of the page inert while the dialog is open.
// Passing the device is for cooperation, not isolation from a hostile reader.
export function askOnAttempt(d,m,pair,w,h,onPause,back){
  const a=m.approach,guess=predictPair(a,pair,w,h)
  const root=$('.passEditor',d)
  function show(body,actions={}){
    root.innerHTML=body+panelError
    bind(actions,root)
    const title=$('h3',root)
    if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
    d.scrollTop=0
  }
  if(guess===null)return show(`<h3>One of these views could mislead us</h3>
    <p>Choose a clearer earlier picture or try a steadier view. A change in angle could flip this result.</p>
    ${btn('Change the marks','changePair','secondary')}`,{changePair:back})
  // Put the matching approach first only inside the private evaluation.
  // The next screen shuffles the two, with no indication of the original pick.
  const ordered=[pair[guess],pair[1-guess]]
  const exercise={action:m.action,approach:{...a,w,h,passes:ordered}}
  show(`<h3>Before you pass the phone</h3>
    <p>You chose these two moments. Check that both pictures in each pass show the same part and reference.</p>
    ${passLegend(exercise.approach)}${passRow(pair[0],w,h,'Your pass')}${passRow(pair[1],w,h,'Other pass')}
    <p class="small">The maker sees four pictures, the move and the two labels. The order is shuffled. Keep your choice to yourself.</p>
    <label class="check"><input type="checkbox" id="showPair">I have permission to show all four pictures to the maker here.</label>
    ${btn('Hide my choice','hideMyPass','primary','lock')}
    ${btn('Change the marks','changePair','link')}`,{
    changePair:back,
    hideMyPass:()=>{
      if(!$('#showPair',d).checked)return errorAt($('.error',d),'Check permission before passing the phone.')
      d.classList.add('passPrivate')
      d.addEventListener('close',()=>d.classList.remove('passPrivate'),{once:true})
      $('#dialogTitle',d).textContent='A new pair'
      show(`<h3>Pass the phone to the maker</h3>
        <p>Choose what you would do in this attempt. The earlier lesson stays out of view until you answer.</p>
        <p class="small">Stay in this window. Closing it returns to the original lesson.</p>
        ${btn('I’m ready to choose','makerReady','primary')}`,{makerReady:()=>{
          passQuiz(root,exercise,verdict,false,true)
          d.scrollTop=0
          $('h2',root).focus({preventScroll:true})
        }})
    }
  })
  function verdict(matched,predicted,answer){
    const decided=matched!==undefined
    const changed=matched===false
    show(`<h3>${!decided?'Leave this one open':changed?'The old rule missed this one':'The rule held here'}</h3>
      <p>${esc(m.action)}</p>
      <dl><dt>The recorded direction predicted</dt><dd>${esc(predicted)}</dd>
      <dt>The maker chose here</dt><dd>${esc(answer)}</dd></dl>
      <p>${!decided?'Try a clearer example together. The original is unchanged.':changed?
        'Check the marks first. If both passes look right, what mattered besides direction? Consider what was on the tool or what happened just before.':
        'One agreement is useful. Another material or angle could change the decision.'}</p>
      <details><summary>Check the two passes</summary>
        ${passLegend(exercise.approach)}${passRow(ordered[0],w,h,predicted)}${passRow(ordered[1],w,h,predicted==='Pass A'?'Pass B':'Pass A')}</details>
      ${changed?`<div class="stack tight">
        <p>Make a revised lesson that keeps the original pictures and stops automatic direction checks. You can return to the original during review. A previously saved lesson stays as it was.</p>
        ${field('changeCue','What else should a learner check? (optional)',m.adapt||'','The edge of the fold stays open.',480,true)}
        <label class="check"><input id="pauseAgree" type="checkbox">The maker agrees to pause this rule and keep these words. The words travel in every copy.</label>
        ${btn('Review a revised lesson','pauseRule','primary')}</div>`:''}
      <p class="small">The new recording, marks and choice disappear when this window closes.</p>
      ${btn(changed?'Leave lesson unchanged':'Done','pairDone','secondary')}`,
      {pairDone:()=>d.close(),pauseRule:()=>{
        if(!$('#pauseAgree',root).checked)return errorAt($('.error',d),'Check with the maker before revising the lesson.')
        try{onPause($('[name=changeCue]',root).value);d.close()}
        catch(err){errorAt($('.error',d),err.message)}
      }})
  }
}
