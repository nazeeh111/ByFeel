import {$,$$,esc,btn,stamp,field,bind,errorAt,panelError,frames,speak,attribution,caution} from './ui.mjs'
import {examples,recipe,readings,cueNames,responseNames,observations} from './book.mjs'
import {widthPair,planPortion,accepted} from './model.mjs'
import {glassPractice} from './glass-practice.mjs'
import {glassRecord} from './glass-view.mjs'
import {adaptPour} from './glass-adapt.mjs'
import {audible} from './ear.mjs'
import {replayBlock,wireReplays,compareReplay} from './replay.mjs'
import {measure} from './gauge.mjs'
import {situation} from './rules.mjs'
import {showPalette,tryColor} from './color.mjs'
import {movePreview} from './trace.mjs'
import {rehearseScoop} from './next-scoop.mjs'
import {canCoachPass} from './approach.mjs'
import {passRecord,passQuiz} from './pass-view.mjs'
import {placeRecord,tryLine} from './place-view.mjs'
import {testPass} from './rewind.mjs'
import {decisionPage} from './decision.mjs'
import {compareSigns} from './contrast.mjs'

export function momentView(m,i,illustration=false) {
  return `<article class="sheet stack">
    <div class="row"><h2>Moment ${i+1} · ${cueNames[m.sense]}</h2>
    ${m.at!==null?`<span class="small">${stamp(m.at)} · ${observations[m.reason]}</span>`:''}</div>
    ${m.place?placeRecord(m.place)+btn('Check my line','tryLine'+i,'primary noPrint','edit'):''}
    ${m.approach?passRecord(m.approach,illustration===true)+(canCoachPass(m.approach)?btn('Check my direction','testPass'+i,'secondary noPrint','film'):''):''}
    ${m.replay?replayBlock(m.replay,m.cue):''}
    ${m.replay&&m.stills.length?`<details><summary>Compare stills</summary>${frames(m)}</details>`:frames(m)}
    ${audible(m)}
    ${m.glass?glassRecord(m.glass)+(!m.glass.confirmed?'':btn('Try another glass','adaptGlass'+i,'primary')):''}
    ${showPalette(m)}
    ${m.moves?`<div class="actions">${m.moves.map(movePreview).join('')}<span class="small">Solid dot to open circle</span></div>`:''}
    ${m.sense==='show'&&!m.stills.length&&!m.replay&&!m.approach?'<p class="note">The maker chose a visual comparison, but the pictures were left out of this copy. Ask for a demonstration.</p>':''}
    <blockquote class="preserve">${esc(m.cue)}</blockquote>
    <dl>
      <dt>When you notice it</dt><dd class="preserve">${esc(m.action)}</dd>
      ${m.second?`<dt>Second sign</dt><dd>${esc(m.second)}</dd>`:''}
      ${m.rise!==undefined?`<dt>Estimated share of the observed water rise</dt><dd>About ${m.rise}% · based on pitch, for replay only</dd>`:''}
      ${m.early?`<dt>Too soon</dt><dd>${esc(m.early)}</dd>`:''}
      ${m.late?`<dt>Too far</dt><dd>${esc(m.late)}</dd>`:''}
      ${m.change==='unknown'||m.glass?
        (m.adapt?`<dt>When the setting changes</dt><dd>${esc(m.adapt)}</dd>`:''):
        `<dt>If the time is up but the sign is missing</dt><dd>${responseNames[m.change]}${m.adapt?' · '+esc(m.adapt):''}</dd>`}
    </dl>
    ${m.replies?.length?`<details><summary>What the maker would do</summary>
      ${m.replies.map(r=>`<p>${situation(m,r.mask)} <strong>${r.doIt?'Act now':'Wait'}</strong></p>`).join('')}</details>`:''}
    <div class="actions noPrint">${btn('What if it changes?','signs'+i,'secondary')}${m.replay?btn('Line up my video','sync'+i,'secondary','film'):''}</div>
  </article>`
}
export function portionText(p){
  const g=`${p.dose} g`
  return ({
    ask:['Ask the maker first','There is no clear accepted spoonful. Ask for another demonstration and check whether the plate, ingredients or cue changed.'],
    start:['Try your yogurt as it is','Weigh out 25 g of cold plain yogurt. Add no water. Stir gently ten times, then take a spoonful for the test.'],
    probe:[`Try ${g} of water`,`In a fresh 25 g portion, add ${g} of water in total. Stir gently ten times. Test again before changing the bowl.`],
    interpolate:[`Try ${g} in between`,`Your tests at ${p.lo} g and ${p.hi} g fall on opposite sides. Use ${g} of water in a fresh 25 g portion. Stir ten times and check this guess.`],
    check:[`Check the maker’s sign at ${g}`,`This test was close in spread. Lift a spoonful. If the texture looks different, pause. Width alone cannot settle it. If both match, keep the tested ratio of ${g} of water per 25 g of yogurt and check again as you scale up.`],
    reverse:['The samples disagree','More water gave a smaller spread, or two trials at the same dose disagree. Check the plate, temperature, amount and stirring. Start fresh before making a change.'],
    repeat:[`Repeat with ${g} of water`,'The drop was near the target but the widths are too uncertain. Repeat on a level plate with another 25 g portion.'],
    thin:['Already spreading too far','Water cannot move you back toward this texture. Reserve this portion and try a thicker plain yogurt.'],
    limit:['Pause here','The target is beyond the tested amounts. Compare the yogurt and plate with the maker’s before continuing.'],
    flat:['Water had little visible effect','More water has not produced a clear change. Check the scale and plate or ask the maker to show another sign.'],
    between:['The target falls between trials',`The difference between ${p.lo} g and ${p.hi} g is too fine for this test. Compare both spoonfuls with the maker’s cue. Avoid guessing a dose for the whole bowl.`],
    pause:['Set the spoon test aside','Five trials did not settle it. Ask what else the maker notices before changing the recipe.']
  })[p.status]
}

export function portionCoach(root,lesson,exit){
  const trials=[]
  const samples=readings(lesson)
  function update(){
    const plan=planPortion(samples,trials)
    const [title,text]=portionText(plan)
    const m=lesson.moments.at(-1)
    const canTest=['start','probe','repeat','interpolate'].includes(plan.status)
    root.innerHTML=`<div class="stack">
      <div class="row">${root.id==='session'?'<h2>Adapt a spoonful</h2>':'<h1>Adapt a spoonful</h1>'}${btn('Back to lesson','exit','link')}</div>
      <p>Use separate 25 g portions, a gram scale, a level teaspoon, a ruler and a flat plate. A different yogurt can need a different amount of water.</p>
      ${lesson.example?'<p class="note">This target is an illustration. Your own test values are separate.</p>':''}
      ${plan.target?`<div class="row"><span>${attribution(lesson)} · example spread</span><span class="number">${plan.target} mm</span></div>`:''}
      ${trials.length?`<table><thead><tr><th>Water per 25 g</th><th>Spread</th><th>To target</th></tr></thead><tbody>
      ${trials.map(t=>`<tr><td>${t.dose} g</td><td>${t.x} mm</td><td>${Math.abs(t.x-plan.target)} mm ${t.x===plan.target?'away':t.x>plan.target?'over':'under'}</td></tr>`).join('')}</tbody></table>`:''}
      <section class="sheet stack" aria-live="polite"><h3 class="call">${esc(title)}</h3><p>${esc(text)}</p>
        ${canTest?btn('Measure this portion','measure','primary'):`<div class="paper stack tight"><h3>The sign to compare</h3><p>${esc(m.cue)}</p>${frames(m)}</div>`}
      </section>
      <div class="actions">${trials.length?btn('Undo last test','undo')+btn('Start fresh','reset','link'):''}${btn('Done','exit','secondary','check')}</div>
      <p class="small">${caution} These trials clear when you leave.</p>
      <details><summary>How close is close?</summary><p>We compare with one actual accepted spread, favoring the middle one. The allowance is 4 mm, including a margin for each drop of 1 mm plus half the difference between its two widths. This working rule has not been validated for food quality. Check temperature, plate, flavor and the maker’s other signs separately.</p></details>
    </div>`
    bind({exit,reset:()=>{trials.length=0;update()},undo:()=>{trials.pop();update()},
      measure:()=>measure('Check your portion',false,({a,b})=>{
        trials.push({dose:plan.dose,...widthPair(a,b)})
        update()
      })},root)
  }
  update()
}

export function differenceLab(root,open) {
  let who=0,texture=0,dose=3
  const bowls=[{label:'Thick yogurt',base:25,slope:3.5},{label:'Soft yogurt',base:34,slope:5},{label:'Very loose yogurt',base:49,slope:4}]
  root.innerHTML=`<div class="heading"><div><h1>Same words, different sauces</h1><p>${recipe}</p></div></div>
    <div class="grid work">
      <section class="six stack">
        <h2>Whose finish?</h2>
        <div class="tabs">${examples.map((l,i)=>btn(l.by,'who'+i,'secondary')).join('')}</div>
        <blockquote id="demoCue"></blockquote>
        <label>Change the yogurt<select id="scenario">${bowls.map((b,i)=>`<option value="${i}">${b.label}</option>`).join('')}</select></label>
        <label for="dose">Water added to 25 g of yogurt <output id="doseValue"></output><input type="range" min="0" max="10" step="1" id="dose" value="3"></label>
        <div class="actions">${btn('Open this lesson','open','primary','arrow')}${btn('Reset','reset','link')}</div>
      </section>
      <section class="six sheet stack">
        <p class="kicker">Illustration · simulated spreads</p>
        <div id="demoDiagram"></div>
        <div id="demoMeaning" class="stack tight" aria-live="polite"></div>
      </section>
    </div>
    <p class="small" style="margin-top:24px">These two fictional cooks illustrate the idea. A simple line sets each simulated spread. The real spoon test asks you to measure your own portions.</p>`
  function draw(){
    const l=examples[who],b=bowls[texture],target=accepted(readings(l))[0].x,now=b.base+b.slope*dose
    $$('.tabs button',root).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===who)))
    $('#demoCue').textContent=l.moments[0].cue
    $('#doseValue').textContent=dose+' g'
    $('#dose').setAttribute('aria-valuetext',dose+' grams')
    $('#demoDiagram').innerHTML=`<svg class="spread" viewBox="0 0 304 212" role="img" aria-label="A target of ${target} mm compared with a simulated spread of ${now} mm.">
      <circle cx="152" cy="106" r="102" fill="#fffefa" stroke="#c9ccc4"/>
      <circle cx="152" cy="106" r="${now*1.06}" fill="#95c7b5"/>
      <circle cx="152" cy="106" r="${target*1.06}" fill="none" stroke="#184b43" stroke-width="2.5" stroke-dasharray="4 4"/>
      <path d="M${152-now*1.06} 106h${now*2.12}" stroke="#184b43" stroke-width="1.5"/></svg>`
    const message=now<target-2?'Your drop holds tighter.':now>target+2?'Your drop spreads farther.':'The widths are close. Check the ribbon too.'
    $('#demoMeaning').innerHTML=`<div class="row"><span>${l.by}’s target · dotted line</span><strong>${target} mm</strong></div>
      <div class="row"><span>Your drop · filled circle</span><strong>${now} mm</strong></div>
      <p>${message} ${b.base>target+2?'Even the starting yogurt is too loose.':Math.abs(now-target)>2?'Move the slider or try a different yogurt.':''}</p>`
  }
  bind({who0:()=>{who=0;draw()},who1:()=>{who=1;draw()},open:()=>open(examples[who]),
    reset:()=>{who=0;texture=0;dose=3;$('#scenario').value='0';$('#dose').value='3';draw()}},root)
  $('#scenario').onchange=e=>{texture=+e.target.value;draw()}
  $('#dose').oninput=e=>{dose=+e.target.value;draw()}
  draw()
}

export function practice(root,lesson,mode,exit,log,revise=null,more=null){
  const test=(m,i)=>testPass(m,revise?words=>revise(i,words):null)
  const recall=mode==='recall'
  let index=0,own=''
  const header=`<div class="heading"><div><h1>${esc(lesson.title)}</h1><p>${lesson.by?attribution(lesson)+' · ':''}${recall?'From memory':'Guided practice'}${lesson.credit?' · Illustrative cues':lesson.example?' · Example':''}</p></div>
     ${btn('Leave practice','exit','plain','close')}</div>`
  function paint(body){
    root.innerHTML=header+`<div class="stack" id="session">${body}</div>`
    bind({exit},root)
    const focus=$('#session');focus.tabIndex=-1;focus.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function next(){
    if(index>=lesson.moments.length)return outcome()
    const m=lesson.moments[index]
    if(m.place){
      paint(`<section class="sheet stack">
        <h2>Where would the line go?</h2>
        <p>${esc(m.action)} Start at ${esc(m.place.edge)}.</p>
        <p>Try it from memory before you look. You can check a photo of your work or simply picture the line.</p>
        ${btn('Try on my photo','privateLine','primary','edit')}${btn('Show the cue','seeLine','secondary')}</section>`)
      bind({privateLine:()=>tryLine(m),seeLine:()=>reveal()},root)
      return
    }
    if(m.approach?.rule==='paused'){
      paint(`<section class="sheet stack">
        <h2>This move has an exception</h2>
        <p class="preserve">${esc(m.action)}</p>
        <p>The direction was misleading in a later attempt. What else would you check?</p>
        ${btn('Review the exception','reviewException','primary')}</section>`)
      bind({reviewException:()=>reveal()},root)
      return
    }
    if(m.approach){
      paint('')
      return passQuiz($('#session'),m,reveal,!!lesson.credit)
    }
    if(m.replay?.calls){
      return decisionPage(root,m.replay,{example:!!lesson.credit,onExit:exit,afterPractice:()=>reveal()})
    }
    if(m.glass?.confirmed||m.glass?.check){
      paint('')
      return glassPractice($('#session'),m.glass,()=>reveal())
    }
    const contrast=Boolean(m.early || (m.judged && m.stills.length===2))
    const early=contrast && Math.random()<.5
    const text=early?m.early:m.cue
    const image=early?(m.judged?m.stills[1]:null):m.stills[0]
    const byPicture=m.judged&&m.stills.length===2
    paint(`<p class="steps">Moment ${index+1} of ${lesson.moments.length} · ${cueNames[m.sense]}</p>
      <section class="sheet stack">
        <h2>${contrast?'Is this the moment?':'What would you do next?'}</h2>
        ${image?`<div class="frames"><figure><img src="${esc(image)}" alt="${esc(text||'A point in the demonstration')}"></figure></div>`:''}
        ${text&&!byPicture?`<blockquote>${esc(text)}</blockquote>`:''}
        ${contrast?`<div class="actions">${btn('Too soon','early')}${btn('This is it','now')}</div>`:
        `<p>Decide what to do before you check.</p>${btn('Show the response','reveal','primary')}`}
      </section>
      <div class="actions">${btn('Read aloud','speak','plain','speaker')}${btn('See the whole cue','reveal','link')}</div>
      ${lesson.kind==='yogurt'&&accepted(lesson.samples).length?btn('Adapt a spoonful','test','secondary'):''}`)
    bind({early:()=>reveal(early),now:()=>reveal(!early),reveal:()=>reveal(),
      speak:()=>speak(text||'Compare the picture with the moment you remember.'),
      test:()=>portionCoach($('#session'),lesson,next)},root)
  }
  function reveal(right,answer=''){
    const m=lesson.moments[index]
    const response=lesson.credit?'The example uses a different pass. ':'The maker chose differently. '
    paint(`${answer?`<p class="note" role="status">${right===true?'That matches. ':right===false?response:''}${lesson.credit?'Illustrative choice':'Recorded choice'} · <strong>${esc(answer)}</strong></p>`:right!==undefined?`<p class="note">${right?'That matches the maker’s choice.':'The maker chose differently. Compare the two signs.'}</p>`:''}
      ${more&&m.approach?`<div class="stack tight"><p>${esc(m.cue)} Watch what happens if the view flips.</p>${btn('Try a later scoop','anotherScoop','primary','practice')}</div>`:''}
      ${momentView(m,index,!!lesson.credit)}
      <div class="actions">${btn('Read aloud','speak','plain','speaker')}
      ${m.shade?btn('Compare a photo','color'):''}
      ${lesson.kind==='yogurt'&&accepted(lesson.samples).length?btn('Adapt a spoonful','test'):''}</div>
      <p>Try this with your own materials. If the sign is missing, follow the maker’s check or pause.</p>
      ${btn(index+1<lesson.moments.length?'Next moment':'Compare my attempt','next','primary','arrow')}`)
    wireReplays(root,[m])
    bind({anotherScoop:()=>{
      paint('')
      rehearseScoop($('#session',root),m,more,()=>reveal(right,answer))
    },['tryLine'+index]:()=>tryLine(m),['testPass'+index]:()=>test(m,index),['adaptGlass'+index]:()=>adaptPour(m.glass),['sync'+index]:()=>compareReplay(m),color:()=>tryColor(m),['signs'+index]:()=>compareSigns(m),speak:()=>speak([m.cue,m.action,m.adapt].join('. ')),test:()=>portionCoach($('#session'),lesson,()=>reveal(right)),
      next:()=>{index++;next()}},root)
  }
  function outcome(){
    paint(`${recall?`<h2>Compare with the maker</h2>${own?`<p class="note">You noticed “${esc(own)}”</p>`:''}
      ${lesson.moments.map((m,i)=>momentView(m,i,!!lesson.credit)).join('')}`:''}
      <form id="reflection" class="stack">
        <fieldset><legend>How close was your attempt?</legend>
          ${[['close','Close to the maker’s result'],['different','Something was different'],['unsure','I’m not sure yet']].map(([v,s])=>`<label class="check"><input type="radio" name="result" required value="${v}">${s}</label>`).join('')}
        </fieldset>
        ${field('note','What will you try next time? (private, optional)',own,'',360,true)}
        <p class="small">This is your own impression. It does not verify skill or mastery. Practice notes stay in this browser and never travel with the lesson.</p>
        ${panelError}
        <div class="actions"><button class="primary">Save practice note</button>${btn('Finish without saving','exit','link')}</div>
      </form>`)
    if(recall)wireReplays(root,lesson.moments)
    lesson.moments.forEach((m,i)=>bind({['tryLine'+i]:()=>tryLine(m),['testPass'+i]:()=>test(m,i),['adaptGlass'+i]:()=>adaptPour(m.glass),['sync'+i]:()=>compareReplay(m),['signs'+i]:()=>compareSigns(m)},root))
    $('#reflection').onsubmit=e=>{
      e.preventDefault()
      const form=new FormData(e.target)
      try{
        log({id:lesson.id,date:Date.now(),mode,result:form.get('result'),note:form.get('note').trim()})
        paint(`<h2>Practice note saved</h2><p>${recall?'Try again another day with a different bowl, tool or ingredient.':'Let some time pass. Try the same decision tomorrow with the screen put away.'}</p>${btn('Done','exit','primary')}`)
      }catch(err){errorAt($('.error',root),err.message)}
    }
  }
  if(recall){
    paint(`<div class="sheet stack"><h2>Put the screen away</h2><p>Use your own memory of the method. Try it somewhere new, with safe materials. Stop if you’re unsure. Come back when your attempt is over.</p>
      ${btn('I finished my attempt','return','primary')}</div>`)
    bind({return:()=>{
      paint(`<h2>Before you look back</h2>${field('noticed','What told you to act? (optional)','','',360,true)}
      ${btn('Reveal the lesson','reveal','primary')}`)
      bind({reveal:()=>{own=$('[name=noticed]',root).value.trim();outcome()}},root)
    }},root)
  }else if(lesson.example&&lesson.moments.length===1&&lesson.moments[0].approach){
    next()
  }else{
    paint(`<div class="sheet stack"><h2>The written instruction</h2><blockquote>${esc(lesson.instruction)}</blockquote>
      <p>Make your own call before you reveal the maker’s response. Compare the result in your kitchen.</p>
      ${btn('Try the first decision','start','primary','arrow')}</div>
      <p class="small">${lesson.kind==='yogurt'?caution:'Use only familiar, safe materials. Check any safety steps separately.'}</p>`)
    bind({start:next},root)
  }
}
