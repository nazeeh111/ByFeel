import {$,btn,bind,esc,field,confirmAction,caution,errorAt,panelError} from './ui.mjs'
import {measure} from './gauge.mjs'
import {widthPair} from './model.mjs'
import {examples} from './book.mjs'
import {eligibleSpoons,pairFit,switchScore,earlierRound} from './switch.mjs'
import {portionCoach,momentView} from './practice.mjs'
import {testPass} from './rewind.mjs'
import {wireReplays,compareReplay} from './replay.mjs'
import {compareSigns} from './contrast.mjs'
import {adaptPour} from './glass-adapt.mjs'

const resultPhrases={
  target:'Close only to the requested spread',other:'Closer only to the other spread',
  both:'Close to both',neither:'Apart from both',uncertain:'Too close to call',missed:'No measurement'
}
const pairReasons={
  same:'Choose two different lessons.',
  samples:'Each version needs a spoonful its maker accepts, with no contradictory judgments.',
  instructions:'The written instructions differ. Use two independent lessons from the same sentence.',
  mixed:'Use two examples or two personal lessons. Keep them separate.',
  overlap:'These examples are too close or uncertain to distinguish reliably. Keep the two versions and compare another sign.',
  ready:'Same written instruction. Work on a fresh portion each time. Both results will stay hidden until the end.'
}
function formatWidths(values){
  return values===null?'Skipped':widthPair(...values).x+' mm'
}
function priorDate(round){
  return new Date(round.ended).toLocaleString()
}
function resultTitle(row){
  const info=switchScore(row)
  if(info.both)return 'Both spreads matched'
  if(info.reverse)return 'The two spreads crossed over'
  if(info.unsure)return 'The widths leave a question'
  return 'Compare the two finishes'
}
function timeAgo(ms){
  const n=Math.floor(ms/86400000)
  return n>0?n+(n===1?' day':' days'):'less than a day'
}
function person(l){
  return l.by||l.title
}
function nameAt(pair,i){
  const nm=person(pair[i])
  return person(pair[1-i])===nm?nm+(i?' · B':' · A'):nm
}
function roundSummary(row){
  return `<p class="small">${row.mode==='guided'?'With help':'From memory'} · ${row.changed?'Changed setting reported':'No change reported'}</p>`
}
export function kitchenRound(root,book,actions){
  const sources=[...book.lessons.filter(eligibleSpoons),...examples]
  const list=sources.map((l,i)=>`<option value="${i}">${esc(person(l))}${l.example?' · Example':' · Saved '+(i+1)}</option>`).join('')
  const rounds=book.rounds??[]
  const initial=sources.flatMap((a,i)=>sources.slice(i+1).map((b,k)=>({i,j:i+k+1,ok:pairFit(a,b)==='ready'}))).find(v=>v.ok)
  let selected=[initial.i,initial.j],pair,round,order,index,remembered,labels,help
  function layout(title,body,events={},tag=''){
    root.innerHTML=`<div class="stack switchRound">
      ${tag?`<p class="kicker">${esc(tag)}</p>`:''}
      <h1 tabindex="-1">${esc(title)}</h1>${body}</div>`
    bind(events,root)
    $('h1',root).focus({preventScroll:true});window.scrollTo(0,0)
  }
  function choose(){
    layout('Can you switch cooks?',`
      <p>One written instruction. Make a version for each cook. Compare two fresh spoonfuls only after you’ve finished both.</p>
      <div class="sheet stack">
        <div class="pair collapse">
          <label>Cook A<select id="cookA">${list}</select></label>
          <label>Cook B<select id="cookB">${list}</select></label>
        </div>
        <p id="pairFit" role="status"></p>
        <p class="small" id="pairType"></p>
      </div>
      <p>For the first round, open the hints as needed. Come back another day with different yogurt or a different kitchen. Use a level 5 mL teaspoon, a flat plate and a ruler for both rounds.</p>
      <label class="check"><input type="checkbox" id="otherPlace">I’m using unfamiliar yogurt, equipment or a new kitchen.</label>
      <div class="actions">${btn('Try with hints','helpRound','primary','practice')}${btn('Try from memory','coldRound')}</div>
      <p class="small">${caution} Use pasteurized plain yogurt and clean utensils. There’s no need to taste it.</p>
      <details><summary>Use your own versions</summary>
        <p>In Capture, make two yogurt sauce lessons from identical instructions. Keep the maker’s own words and measure a spoonful they like. Save each lesson on this device. Use short, distinct nicknames that give no hints. If a drop is too uneven, repeat it.</p>
      </details>
      ${rounds.length?`<details id="switchLog"><summary>Private rounds · ${rounds.length}</summary>
        <div class="stack">${rounds.slice().reverse().map((r,j)=>`<div class="stack tight">
          <h3>${esc(priorDate(r))}</h3>${roundSummary(r)}
          ${r.entries.map((e,i)=>`<p>${esc(person(sources.find(l=>l.id===e.id)||book.lessons.find(l=>l.id===e.id)))} · ${formatWidths(e.widths)} · ${resultPhrases[switchScore(r).calls[i]]}</p>`).join('')}
          ${btn('Delete this round','deleteRound'+(rounds.length-j-1),'link','trash')}</div>`).join('')}</div>
        <p class="small">Dates come from this device. Results use the original spoon measurements, even if you edited the lesson later.</p></details>`:''}
      ${panelError}${btn('Back to practice','cancelRound','link','back')}`,{
      cancelRound:actions.leave,
      helpRound:()=>begin(true),coldRound:()=>begin(false),
      ...Object.fromEntries(rounds.map((r,j)=>['deleteRound'+j,()=>confirmAction('Remove this round?','This deletes the two practice measurements from this browser. The lessons stay.','Remove round',()=>{
        try{actions.remove(j)}catch(err){errorAt($('.error',root),err.message)}
      })]))
    },'Yogurt sauce · Two kitchens')
    const menus=[$('#cookA',root),$('#cookB',root)]
    function update(){
      selected=menus.map(el=>Number(el.value))
      pair=selected.map(j=>sources[j]);labels=pair.map((_,i)=>nameAt(pair,i))
      const status=pairFit(...pair)
      $('#pairFit',root).textContent=pairReasons[status]
      $('#pairType',root).textContent=pair.some(l=>l.example)?'Fictional cooks and example measurements. You supply your own two attempts.':'Uses your saved examples. Memory mode hides the recipe and both target widths.'
      for(const key of ['helpRound','coldRound'])$('[data-act='+key+']',root).disabled=status!=='ready'
    }
    menus.forEach((q,i)=>{q.value=String(selected[i]);q.onchange=update})
    update()
  }
  function begin(supported){
    if(pairFit(...pair)!=='ready')return
    const bit=crypto.getRandomValues(new Uint8Array(1))[0]&1
    order=[bit,1-bit];index=0;help=supported
    remembered=['','']
    round={mode:help?'guided':'recall',began:Date.now(),changed:$('#otherPlace',root).checked,
      entries:pair.map(l=>({id:l.id,targets:structuredClone(l.samples),widths:null}))}
    actions.guard(true)
    task()
  }
  function quit(){
    confirmAction('Leave this round?','Both practice records, including any words you entered, will be released.','Leave round',()=>{actions.guard(false);choose()})
  }
  function task(){
    const k=order[index],l=pair[k],name=labels[k]
    const tip=help?`<blockquote>${esc(l.instruction)}</blockquote>
      <div class="actions">${btn('Check the signs','showSigns','secondary','book')}${btn('Adapt a spoonful','portion','link')}</div>`:
      '<p>Put the screen aside. Use only your memory. When this fresh portion is finished, come back before checking the lesson.</p>'
    layout('Make it for '+name,`
      ${tip}
      <p class="small">${index?'Use a new portion. The first result is still hidden.':'You’ll do the other version next.'} Stop if you’re unsure.</p>
      ${btn('I finished this version','finishedWay','primary','check')}
      <div class="actions">${help?'':btn('I need a hint','requestHint','secondary')}${btn('End round','endRound','link')}</div>`,{
        finishedWay:take,requestHint:()=>{
          help=true;round.mode='guided';task()
        },endRound:quit,showSigns:()=>signs(l),portion:()=>{
          root.innerHTML='<h1 tabindex="-1">Check a spoonful</h1><div id="session"></div>'
          portionCoach($('#session',root),l,task)
          $('h1',root).focus({preventScroll:true});window.scrollTo(0,0)
        }
      },'Version '+(index+1)+' of 2 · '+(help?'With hints':'From memory'))
  }
  function signs(l){
    layout('What the maker noticed',`<div class="actions">${btn('Back to the counter','backToWay','primary','back')}</div>
      ${l.moments.map(momentView).join('')}${btn('Back to the counter','backToWay','secondary')}`,{backToWay:task})
    wireReplays(root,l.moments)
    l.moments.forEach((m,i)=>bind({['testPass'+i]:()=>testPass(m),['signs'+i]:()=>compareSigns(m),['sync'+i]:()=>compareReplay(m),['adaptGlass'+i]:()=>adaptPour(m.glass)},root))
  }
  function take(){
    const k=order[index]
    function commit(widths){
      remembered[k]=$('[name=noticedHere]',root).value.trim()
      round.entries[k].widths=widths
      if(++index===1)return task()
      round.ended=Date.now()
      if(help)return showResult()
      layout('Before you look back',`<p>Did you use an example, written instructions, or help from anyone during either attempt?</p>
        <div class="actions">${btn('No help','ownRound','primary')}${btn('I used help','gotHelp')}</div>
        ${btn('End round','endRound','link')}`,{endRound:quit,ownRound:()=>showResult(),gotHelp:()=>{round.mode='guided';showResult()}})
    }
    layout('What told you to stop?',`
      <p>You made this one for ${esc(labels[k])}. Note the cue before you see the result.</p>
      ${field('noticedHere','What did you feel, see or hear? (optional)',remembered[k],'Your words stay on this screen until you leave the round.',320,true)}
      <p>Use the same level spoon and plate for both attempts. Measure this version now, or leave it unmeasured.</p>
      ${btn('Measure this spoonful','measureWay','primary')}
      <div class="actions">${btn('Skip measurement','noWidth','link')}${btn('End round','endRound','link')}</div>`,
      {measureWay:()=>measure('Your finished portion',false,({a,b})=>commit([a,b])),noWidth:()=>commit(null),endRound:quit},'Version '+(index+1)+' of 2')
  }
  function showResult(){
    const outcome=switchScore(round)
    const past=earlierRound(round,rounds)
    layout(resultTitle(round),`
      ${roundSummary(round)}
      ${past?`<p class="note">${timeAgo(round.began-past.ended)} since the last measured round with these reference samples. The clock and the report of help come from this device.</p>`:''}
      ${pair[0].example?'<p class="small">Both targets are illustrations. The two test widths are your entries.</p>':''}
      ${order.map((k,i)=>{
        const t=round.entries[k]
        return `<section class="sheet stack tight">
          <p class="kicker">Version ${i+1} · ${esc(labels[k])}</p><h2>${resultPhrases[outcome.calls[k]]}</h2>
          <div class="row"><span>Your spread</span><strong>${formatWidths(t.widths)}</strong></div>
          <div class="row"><span>Accepted examples</span><strong>${t.targets.filter(s=>s.y===0).map(s=>formatWidths([s.a,s.b])).join(', ')}</strong></div>
          ${remembered[k]?`<p class="preserve">You noticed “${esc(remembered[k])}”</p>`:''}
          <p>The maker’s sign</p><blockquote>${esc(pair[k].moments.at(-1).cue)}</blockquote></section>`
      }).join('')}
      <p>The widths check spread. Compare the fold, feel and movement yourself. A close pair can still taste or handle differently.</p>
      <details><summary>How each result is decided</summary>
        <p>We allow 4 mm around each accepted drop, including a margin on both measurements. Each margin is 1 mm plus half the difference between the two widths. A clear match has to fit its own example even at the margins, fall outside the other cook’s examples and avoid the requested cook’s rejected samples. This is a practice rule. It cannot verify technique, learning or food safety.</p>
      </details>
      <p>Try again another day, from memory, with a change of kitchen or yogurt.</p>
      <div class="actions">${btn('Keep private measurements','keepRound','primary','check')}${btn('Finish without saving','dropRound','link')}</div>
      <p class="small">Optional saving keeps the date, both sets of measurements, lesson references and whether conditions changed or you used help. Your words here are discarded. The round stays out of shared lessons.</p>
      ${panelError}`,{
        dropRound:()=>{actions.guard(false);actions.leave()},
        keepRound:()=>{try{actions.keep(round)}catch(err){errorAt($('.error',root),err.message)}}
      },'Both attempts finished')
  }
  choose()
}
