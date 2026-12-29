import {distanceMove,spiral} from './move.mjs'
import {pickDetail,showDetailExample,readDetail,spokenDetail,detailValue} from './detail.mjs'
import {checkedLesson} from './book.mjs'
import {sketch,surface,strokeView,playMove,onPad,movePreview} from './trace.mjs'
import {$,btn,bind,field,errorAt,esc,panelError} from './ui.mjs'
import {filmAttempt,motionEditor} from './rehearsal.mjs'

const turnLabels=['First way','Second way']

// Retain no authors, other moments, media or identifiers from the notebooks.
// The action and any wording accompanying the two moves are newly written.
export function twoWays(sets,title,instruction,clues,example=false){
  return checkedLesson({title,kind:'open',instruction,by:'',samples:[],example,twoWays:true,
    moments:sets.map((moves,i)=>({sense:'sight',reason:'manual',at:null,near:null,change:'unknown',
      action:instruction,cue:clues[i]||'Watch the '+(i?'second':'first')+' version of the move.',
      early:'',late:'',adapt:'',stills:[],moves}))})
}

export function swirlPair(){
  const sets=[0,1].map(reverse=>[-.06,0,.06].map(e=>{
    const p=spiral(),exponent=2+e
    p.points=p.points.map(([x,y,t])=>[x,y,+((reverse?t**exponent:1-(1-t)**exponent).toFixed(4))])
    return p
  }))
  return twoWays(sets,'One line, two rhythms','Draw the spoon from the rim to the middle in a spiral.',
    ['Take your time at the rim. Let the last turn run in.','Sweep in quickly, then linger in the center.'],true)
}

export function detailAnswer(sets,f,attempt){
  if(!f.offered)return {state:'unclear'}
  const sample=readDetail(f,attempt)
  if(sample.v===null)return {state:'untimed'}
  const d=sets.map(g=>g.reduce((s,v)=>s+distanceMove(v,attempt).loss,0)/g.length)
  const whole=Math.abs(d[0]-d[1])<1e-8?null:d[0]<d[1]?0:1
  const side=sample.where==='first'?0:sample.where==='second'?1:null
  if(side===null)return {state:sample.where}
  if(side!==whole)return {state:'conflict'}
  if(Math.min(...d)>.42)return {state:'view'}
  return {state:'match',side}
}

function detailPicture(m,feature){
  if(!feature.offered)return surface(strokeView(m),'One recorded example')
  const at=feature.at
  const pace=feature.axis===2
  const path=m.points.slice(at-6,at+7).map(p=>onPad(p).join(',')).join(' ')
  const [x,y]=onPad(m.points[at])
  const mark=pace?
    `<polyline points="${path}" stroke-linecap="round" stroke-linejoin="round" stroke-width="9" fill="none" stroke="#ab4825" />`:
    `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke-width="4" stroke="#ab4825"/>`
  const what=pace?'Thick line on the part to compare.':'Ring at the position to compare.'
  return surface(strokeView(m)+mark,what+' Start at the solid dot.')
}

function dimensionText(f,which){
  const p=which===0?f.left:f.right
  const axis=f.axis
  const percent=x=>Math.round((x+(axis===2?0:.5))*100)
  const lo=percent(p.low),hi=percent(p.high)
  const phrase=axis===2?'of the time on this stretch':axis===0?'across the square':'down the square'
  return (lo===hi?lo:lo+'–'+hi)+'% '+phrase
}

export function detailSummary(sets){
  const f=pickDetail(...sets)
  if(!f.repeated)return 'Only one example of a version. Repeat each way at least twice before looking for a lasting difference.'
  if(!f.offered)return 'No single clear difference held up across these examples. Compare the effect on the material and how the tool felt.'
  const a=spokenDetail(f,0),b=spokenDetail(f,1)
  return `${a.stage} · ${a.detail} in the first version. ${b.detail} in the second. Check the real effect of this difference before teaching it.`
}

export function practicePair(root,lesson,exit,fromMemory=false){
  const sets=lesson.moments.map(m=>m.moves)
  const ref=sets.map(showDetailExample)
  const f=pickDetail(...sets)
  const rhythm=f.axis===2
  let stop=()=>{},target=0
  function show(title,body,actions,tag=''){
    stop();stop=()=>{}
    root.innerHTML=`<div class="heading"><div>${tag?`<p class="kicker">${esc(tag)}</p>`:''}
      <h1 tabindex="-1">${esc(title)}</h1></div>${btn('View lesson','exitPair','plain','book')}</div>
      ${body}`
    bind({exitPair:exit,...actions},root)
    $('h1',root).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function play(){
    stop()
    const running=Array.from(root.querySelectorAll('.twinPads svg')).map((svg,i)=>playMove(svg,{...ref[i],seconds:3.6}))
    stop=()=>running.forEach(fn=>fn())
  }
  function compare(){
    const info=spokenDetail(f,0)
    const title=f.offered?rhythm?'Watch the pace':info.stage:'See both versions'
    show(title,`<div class="stack">
      <p>${esc(lesson.instruction)}</p>
      <div class="twinPads">
        ${ref.map((m,i)=>`<section class="stack tight">
          <h2>${turnLabels[i]}</h2>${detailPicture(m,f)}
          ${f.offered?`<strong>${spokenDetail(f,i).detail}</strong><p class="small">${dimensionText(f,i)}</p>`:''}
        </section>`).join('')}
      </div>
      ${f.offered?`<p class="small">${rhythm?'The thick line covers a quarter of the path. Both dots take the same total time.':'The ring marks the same point along each path. Position is relative to a square fitted around each whole move.'}</p>`:''}
      <div class="actions">${btn('Play together','bothWays','primary','play')}${btn('Stop','pauseWays','plain')}</div>
      <div class="note">${f.offered?'This detail separates the examples so far. Check whether the maker thinks it matters.':detailSummary(sets)}</div>
      <div class="stack tight"><h2>Which will you try?</h2><div class="actions">
        ${btn('First way','firstWay','secondary','practice')}${btn('Second way','secondWay','secondary','practice')}
        ${btn('From memory','memoryPair','link')}</div></div>
      <details><summary>How this comparison works</summary>
        <p>Each drawing shows a real path from the set. Movement size and overall time can differ. We look for one place where the versions differ more than the repeats within each. Timing needs a continuous stroke. The whole path is checked separately when you try it.</p>
        <p>Use a similar viewpoint and the same tool tip. This view leaves out force, depth, absolute size and the result on the material. Nothing in a practice attempt is saved.</p>
      </details></div>`,
      {bothWays:play,pauseWays:()=>stop(),firstWay:()=>tryWay(0),secondWay:()=>tryWay(1),memoryPair:memory},
      lesson.example?'Illustration · Two rhythms':lesson.title)
  }
  function memory(){
    show('Choose from memory',`<div class="stack">
      <p>Try one version from memory. The original stays hidden until you finish.</p>
      <div class="actions">${btn('First way','firstWay','primary')}${btn('Second way','secondWay','primary')}</div>
      ${btn('Show the comparison','compareWays','plain')}</div>`,
      {firstWay:()=>tryWay(0,true),secondWay:()=>tryWay(1,true),compareWays:compare})
  }
  function tryWay(i,hidden=false){
    target=i
    const word=spokenDetail(f,i)
    show(turnLabels[i],`<div class="grid work">
        <section class="six sheet" id="twoAttempt"></section><section class="six stack">
        ${hidden?'<h2>Work from memory</h2><p>There is no guide until you finish. Try the move away from the screen as well.</p>':
          `<blockquote>${esc(lesson.moments[i].cue)}</blockquote>${f.offered?`<p>${word.stage} · ${word.instruction}</p>`:''}`}
        <p>Trace one continuous move or use a short video from the same angle. Your attempts disappear when you leave.</p>
        <div class="actions">${btn('Use my video','filmWay','secondary','film')}${btn('Back to both','compareWays','link')}</div>
      </section></div>`,{compareWays:compare,filmWay:()=>filmAttempt(check)})
    sketch($('#twoAttempt',root),hidden?null:ref[i],check,{label:'Check this move'})
  }
  function check(attempt){
    const answer=detailAnswer(sets,f,attempt)
    const matched=answer.state==='match'
    const cue=spokenDetail(f,target)
    const label=matched?(answer.side===target?'That detail matched':'Closer to the other version'):'Take another look'
    const explanations={
      untimed:'Your taps show a path. To compare timing, draw one continuous stroke or use a recording.',
      unclear:detailSummary(sets),both:'The allowances overlap here. Compare the actual result.',
      between:'This detail falls between the two groups of examples.',
      outside:'This detail falls outside both sets of examples. Check the view, then try again.',
      view:'The path is far from both versions. Check the view, direction and starting point first.',
      conflict:'The highlighted detail and the full movement tell different stories. Compare both before you change your technique.'
    }
    const info=matched?(answer.side===target?'The selected detail and the whole path both favor the version you chose.':'The detail and the whole path both favor the other version. Try just the marked part again.'):explanations[answer.state]
    const v=detailValue(attempt,f)
    const marker=v!==null&&f.offered
    const reading=(m,i)=>`<section class="stack tight"><h2>${i===0?'Guide':'Yours'}</h2>${detailPicture(m,marker?f:{offered:false})}
      ${marker?`<p class="small">${i===0?dimensionText(f,target):dimensionText({...f,left:{low:v,high:v}},0)}</p>`:''}</section>`
    show(label,`<div class="stack"><p>${esc(info)}</p>
      <div class="twinPads">${reading(ref[target],0)}${reading(attempt,1)}</div>
      ${marker?`<p class="callMove">${cue.stage} · ${cue.detail} in the ${target?'second':'first'} version.</p>`:''}
      <div class="actions">${btn('Try again','againWay','primary','practice')}${btn('Switch versions','switchWay')}
        ${btn('From memory','tryHidden','link')}${btn('Back to both','compareWays','link')}</div>
      <p class="small">Only the movement is compared. Check the effect on your materials.</p></div>`,
      {againWay:()=>tryWay(target),switchWay:()=>tryWay(1-target),tryHidden:()=>tryWay(target,true),compareWays:compare},turnLabels[target])
  }
  if(fromMemory)memory();else compare()
  return ()=>stop()
}

export function buildPair(root,lessons,keep,example,dirty){
  const choices=lessons.flatMap(l=>l.moments.flatMap((m,j)=>m.moves?[{moves:m.moves,label:l.title+' · '+(l.by||'No name')+' · '+(j+1)}]:[]))
  const items=[{},{}]
  root.innerHTML=`<div class="heading"><div><h1>Two ways to do it</h1>
    <p>Start with the same instruction. Show two ways of moving the same tool. Use the same view for both.</p></div></div>
    <form class="stack" id="buildPair">
      <section class="looks"><div><h2>One line, two rhythms</h2>
        <p class="small">Watch two identical spirals made with different rhythms.</p></div>
        ${btn('Try two rhythms','pairExample','primary','play')}</section>
      ${field('title','What is the move?','','e.g. The last swirl',90,false,true)}
      ${field('instruction','The instruction both versions follow','','e.g. Bring the spoon from the rim to the center.',900,true,true)}
      <div class="grid work">${items.map((_,i)=>`<section class="sheet six stack"><h2>${turnLabels[i]}</h2>
        ${choices.length?`<label>Use a saved move<select id="source${i}"><option value="">Choose or draw below</option>
          ${choices.map((v,k)=>`<option value="${k}">${esc(v.label)}</option>`).join('')}</select></label>`:''}
        <div id="pairMotion${i}"></div>
        ${field('clue'+i,'What should someone notice? (optional)','','Their own words or a detail to try.',360,true)}
      </section>`).join('')}</div>
      <p id="pairAdvice" class="note" role="status">Draw each way at least twice if you can. Three examples help separate a habit from a fluke. A saved move can include a path tracked from video.</p>
      <label class="check"><input id="agreePairMotion" type="checkbox" required>Both makers agree to keep the paths and these words. Leave out names and signatures.</label>
      <p class="small">This creates a new lesson using only the two sets of paths, timing and the words above. Original lessons stay separate.</p>
      ${panelError}<button class="primary">Review both ways</button>
    </form>`
  const form=$('#buildPair',root)
  form.oninput=()=>dirty(true)
  function update(){
    dirty(true)
    $('#agreePairMotion',root).checked=false
    $('#pairAdvice',root).textContent=items.every(m=>m.moves?.length)?detailSummary(items.map(m=>m.moves)):
      'Add a path for each way. Draw the movement twice or three times to check for a consistent difference.'
  }
  items.forEach((m,i)=>{
    const panel=$('#pairMotion'+i,root),src=$('#source'+i,root)
    function show(){
      motionEditor(panel,m,null,()=>{if(src)src.value='';update()})
    }
    if(src)src.onchange=()=>{
      if(src.value==='')delete m.moves
      else m.moves=structuredClone(choices[+src.value].moves)
      show();update()
    }
    show()
  })
  bind({pairExample:example},root)
  form.onsubmit=e=>{
    e.preventDefault()
    const read=s=>form.elements[s].value.trim()
    try{
      if(!items.every(m=>m.moves?.length))throw Error('Draw or select one movement for each way.')
      if(!$('#agreePairMotion',root).checked)throw Error('Check permission first.')
      if(!read('title')||!read('instruction'))throw Error('Name the move and write the shared instruction.')
      keep(twoWays(items.map(m=>m.moves),read('title'),read('instruction'),[read('clue0'),read('clue1')]))
    }catch(err){errorAt($('.error',form),err.message)}
  }
}
