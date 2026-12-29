import {linePicker,wireLevel} from './glass-controls.mjs'
import {$,esc,btn,bind,field,errorAt,modal,panelError,icon} from './ui.mjs'
import {pourGoals,limeGlass,checkedPour,fittingGoals,examineMark,lineTolerance} from './glass.mjs'
import {checkRule} from './surprise.mjs'
import {planQuestions,nextFromPlan} from './questions.mjs'
import {cm,glassSummary,twoGlasses,glassRecord,whyGlass,ruleText} from './glass-view.mjs'
import {glassFields,readGlass,frameMarkers} from './glass-input.mjs'

export const pourInstruction='Add cool water to the lime cordial until it looks right.'
function pourWords(data){
  const {source,confirmed}=data
  return {cue:'The liquid reaches '+cm(source.stop)+' from the bottom of the original glass.',
    action:confirmed?ruleText(confirmed)+'.':'Pause at this line in the original glass.',
    adapt:confirmed?pourGoals[confirmed][1]:'The reason for this level is still open. Check with the maker before changing glasses.'}
}

const pourHeading=(title,part)=>part?`<h3 tabindex="-1">${title}</h3>`:`<h1 tabindex="-1">${title}</h1>`
function focusPour(root){
  const h=$('h1,h3',root)
  if(h)h.focus({preventScroll:true})
  const d=root.closest('dialog')
  if(d)d.scrollTop=0
  else window.scrollTo(0,0)
}
export function teachPour(root,finish,exit,guard,{take=null,inside=false}={}){
  let plan=null,a={...limeGlass},demo=!inside,answers=[],latest=null,hadInput=false,setup=null
  const cancel=new AbortController()
  const touch=()=>{hadInput=true;guard(true)}
  const paint=html=>{
    root.innerHTML=`<section class="glassQuestion stack">${html}</section>`
    focusPour(root)
  }
  const returnHome=()=>{
    if(!hadInput||inside)return exit()
    const d=modal('Leave this pour?','<p>Your unsaved answers will be lost.</p><div class="actions">'+btn('Keep working','cancel')+btn('Leave','leave','danger')+'</div>')
    bind({cancel:()=>d.close(),leave:()=>{d.close();guard(false);exit()}},d)
  }
  function source(){
    paint(`${pourHeading('Show the first pour',inside)}
      <form class="glassForm" id="sourceGlass">${glassFields(true,take)}
      <div class="actions"><button class="primary">Try a different glass ${icon('arrow')}</button>
        ${btn(demo?'Back to example':'Back','return','link')}</div></form>`)
    const f=$('#sourceGlass',root)
    if(!demo&&setup)for(const [k,v] of Object.entries(setup)){
      const el=f.elements.namedItem(k)
      if(el&&el.type!=='file')el.value=v
    }
    const marks=frameMarkers(f,true,take,cancel.signal)
    f.oninput=touch
    f.onsubmit=e=>{
      e.preventDefault()
      try{
        a=readGlass(f,true)
        setup=Object.fromEntries([...f.elements].filter(el=>el.name&&el.type!=='file').map(el=>[el.name,el.value]))
        marks.reset();demo=false;plan=null;answers=[];touch();ask()
      }catch(err){errorAt($(':scope > .error',f),err.message)}
    }
    bind({return:()=>{marks.reset();if(inside&&!setup)exit();else if(!demo&&!setup)returnHome();else ask()}},root)
  }
  function ask(){
    plan??=planQuestions(a)
    const q=nextFromPlan(plan,answers)
    if(!q)return conclude()
    const n=answers.length
    const prompt=n?'Try it once more':'Where would you stop?'
    const direction=n?'This glass was chosen to check your first answer. Show where you would stop this time.':
      demo?'A little lime cordial, then cool water “until it looks right.” Tap the new glass where you’d stop pouring.':'Picture the same pour in this new glass. Tap where you would stop.'
    paint(`${pourHeading(prompt,inside)}
      <p>${direction}</p>
      ${linePicker(q)}
      <p class="glassInfo caption">${a.start?'Gold shows how much is already in each glass.':'Both glasses start empty.'} Use the slider or tap to move the line.</p>
      <div class="actions">${btn('I’d stop here','stop','primary','check')}${btn('It depends','depends','link')}</div>
      <details><summary>See the measurements</summary>
        <p>Original glass. ${glassSummary(a)}</p><p>New glass. ${glassSummary(q)}</p>
        <p class="small">These are drawings at the same scale. The dark line marks the final level. Gold marks the starting level even when the liquids mix.</p>
      </details>
      <div class="actions">${n?btn('Change first answer','undo','plain','back'):btn(demo?'Use my own glass':'Edit first pour','own','secondary')}
        ${btn('Exit','exit','plain')}</div>
      ${demo?'<p class="small">Illustrative recipe. The next glass is chosen here on your device.</p>':''}`)
    const selected=wireLevel(root,a,q,false,touch)
    bind({stop:()=>{
      const level=selected()
      if(level===null)return
      answers.push({...q,stop:level});touch()
      if(answers.length<2&&fittingGoals(a,answers,plan.band).length)ask()
      else conclude()
    },depends:()=>conclude(true),undo:()=>{answers.pop();ask()},own:source,exit:returnHome},root)
  }
  let previousScreen
  function conclude(depends=false,proposed=null,ownMark=null){
    const data={source:a,answers,band:plan.band}
    const live=proposed?[proposed]:fittingGoals(a,answers,plan.band),q=answers.at(-1)
    const trial=!depends&&answers.length&&live.length===1?checkRule(a,answers,live[0]):null
    function save(rule){
      previousScreen=()=>conclude(depends,proposed,ownMark)
      if(ownMark)data.check={rule:live[0],answer:ownMark}
      latest=checkedPour({...data,...(rule?{confirmed:rule,preview:trial.g}:{unresolved:true})})
      touch();finishWords()
    }
    const undo=()=>{answers.pop();ask()}
    if(trial&&!ownMark){
      paint(`${pourHeading('One last glass',inside)}
        <p>Choose your line before you see the prediction. This glass changes something the earlier ones barely tested.</p>
        ${linePicker(trial.g)}
        <p class="small">${glassSummary(trial.g)} ${a.start?'Gold shows the starting liquid.':''}</p>
        <div class="actions">${btn('Check my line','stop','primary','check')}${btn('I’m not sure','uncertain','secondary')}</div>
        <div class="actions">${proposed?btn('See other rules','others','plain'):''}${btn('Change last answer','undo','plain','back')}</div>
        <p class="small">Skip this picture to keep your earlier choices without suggesting a rule.</p>`)
      const selected=wireLevel(root,a,trial.g,false,touch)
      bind({stop:()=>{
        const stop=selected()
        if(stop!==null)conclude(false,proposed,{...trial.g,stop})
      },uncertain:()=>save(null),others:()=>conclude(),undo},root)
      return
    }
    if(trial){
      const rule=live[0],result=examineMark(a,rule,ownMark)
      const title=result.fits?'Does this sound right?':'The prediction missed'
      paint(`${pourHeading(title,inside)}
        <p>${result.fits?'Your last mark was close to this prediction. Does the reason match too?':
          'The explanation that fit the earlier marks missed this one. Keep the difference so someone else can try it.'}</p>
        <div id="prediction" class="glassVisual">${twoGlasses(a,trial.g,ownMark.stop,[trial.y],true)}
          <div class="glassLabels"><span>Original · ${cm(a.stop)}</span><span>You · ${cm(ownMark.stop)}</span></div></div>
        <p>Your line is solid. The dashed prediction was ${cm(trial.y)}.${Math.abs(ownMark.stop-trial.y)<1?' The marks overlap.':''} ${result.fits?'':'We’ll leave the rule open.'}</p>
        <div class="glassChoice"><h3>${result.fits?'':'Tested idea · '}${ruleText(rule)}</h3>
        ${result.fits?`<p>${pourGoals[rule][1]}</p>`:''}</div>
        <div class="actions">
          ${result.fits?btn('Yes, that’s it','choose_'+rule,'primary','check')+btn('No, something else','uncertain','secondary'):
             btn('Keep the difference','uncertain','primary','check')}
        </div>
        <details><summary>How close is close?</summary><p>We allow 4% of the new height or 3 mm, whichever is larger.
          Here that’s about ${cm(lineTolerance(trial.g))}. This drawing can’t check flavor or prove a rule works in the kitchen.</p></details>
        ${whyGlass(a,ownMark,4)}
        <div class="actions">${proposed?btn('See other rules','others','plain'):''}${btn('Go back one glass','undo','plain','back')}</div>`)
      bind({['choose_'+rule]:()=>{if(result.fits)save(rule)},uncertain:()=>save(null),others:()=>conclude(),undo},root)
      return
    }
    const choose=!depends&&live.length>1&&answers.length
    const title=!live.length?'The lines tell a different story':depends?'What else matters?':
      choose?'More than one answer fits':'Keep the first pour'
    const message=!live.length?'None of the simple rules matches these lines. A sign the drawing can’t show or a small difference in where you tapped may matter.':
      depends?'Maybe it’s the color, the strength or how much ice will go in later. Keep a cue in your own words.':
      choose?'You can choose one explanation to test or keep the question open.':
      'There isn’t enough room for a new check. Keep the actual marks and describe what matters.'
    paint(`${pourHeading(title,inside)}<p>${message}</p>
      ${q?`<div class="glassVisual">${twoGlasses(a,q,q.stop)}<div class="glassLabels"><span>Original · ${cm(a.stop)}</span><span>Your call · ${cm(q.stop)}</span></div></div>`:''}
      ${choose?live.map(k=>`<div class="glassChoice"><h3>${ruleText(k)}</h3><p>${pourGoals[k][1]}</p>
        ${btn('Test this rule','choose_'+k,'secondary','check')}</div>`).join(''):''}
      <div class="actions">${btn(!live.length||depends?'Describe it instead':'Keep it open','uncertain','secondary')}
      ${proposed?btn('See other rules','others','plain'):''}
      ${answers.length?btn('Change last answer','undo','plain','back'):btn('Try again','retry','plain')}</div>
      ${q?whyGlass(a,q,plan.band):''}`)
    bind({...Object.fromEntries(live.map(k=>['choose_'+k,()=>conclude(false,k)])),others:()=>conclude(),undo,
      retry:()=>{if(!demo&&!answers.length&&!plan.first)source();else ask()},uncertain:()=>save(null)},root)
  }
  function finishWords(){
    const wording=pourWords(latest)
    if(inside){finish(latest,wording);return}
    paint(`${pourHeading('Pass on this pour',false)}
      <p>${latest.confirmed?'You chose “'+esc(ruleText(latest.confirmed))+'.” Edit the words before you keep them.':'Keep the original line and say what else you rely on. No rule has been confirmed.'}</p>
      <form class="stack" id="keepGlass">
        ${field('title','What are you making?',demo?'Lime cordial':'','A summer drink',90,false,true)}
        ${field('instruction','What do the instructions say?',demo?pourInstruction:'','Top up with water until it looks right.',900,true,true)}
        ${field('cue','What do you notice?',wording.cue,'',480,true,true)}
        ${field('action','What do you do?',wording.action,'',480,true,true)}
        ${field('adapt','What else matters?',wording.adapt,'',480,true,true)}
        ${panelError}<div class="actions"><button class="primary">Make the lesson ${icon('arrow')}</button>${btn('Back','back','plain')}</div>
      </form>`)
    const f=$('#keepGlass',root)
    f.onsubmit=e=>{
      e.preventDefault()
      const {title,instruction,cue,action,adapt}=f.elements
      const v=el=>el.value.trim()
      if([title,instruction,cue,action,adapt].some(el=>!v(el)))return errorAt($(':scope > .error',f),'Fill out each part of the lesson first.')
      const lesson={by:'',kind:'open',title:v(title),instruction:v(instruction),example:demo,samples:[],
        moments:[{at:null,near:null,reason:'manual',sense:'sight',cue:v(cue),action:v(action),early:'',late:'',change:'other',adapt:v(adapt),stills:[],glass:latest}]}
      finish(lesson)
    }
    bind({back:previousScreen},root)
  }
  if(inside)source();else ask()
  return ()=>cancel.abort()
}

export function glassEditor(host,m,take,update){
  function draw(){
    host.innerHTML=`<div class="stack tight">${m.glass?glassRecord(m.glass)+btn('Remove glass comparison','unsetGlass','plain'):
      `<p class="small">Is the level important? Show the original pour, then try up to two changes and a final check. Keep just the measurements and your choices.</p>${btn('Show a pour','setGlass','secondary')}`}</div>`
    bind({setGlass:()=>{
      let dispose
      const d=modal('What stays the same?',`<div id="teachLine"></div>`,()=>dispose?.())
      dispose=teachPour($('#teachLine',d),(data,text)=>{m.glass=data;draw();update?.(text);d.close()},
        ()=>d.close(),()=>{},{inside:true,take:take?.()??null})
    },unsetGlass:()=>{delete m.glass;draw();update?.(null)}},host)
  }
  draw()
}
