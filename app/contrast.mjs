import {$,$$,esc,btn,bind,field,modal} from './ui.mjs'
import {nextQuestion,advice,situation} from './rules.mjs'

export function signLines(m) {
  return `<dl><dt>Main sign</dt><dd>${esc(m.cue)}</dd>${m.second?`<dt>Second sign</dt><dd>${esc(m.second)}</dd>`:''}
  <dt>The move</dt><dd>${esc(m.action)}</dd></dl>`
}
export function interview(m,changed) {
  const draft=structuredClone(m)
  draft.replies??=[]
  const d=modal('When signs disagree','<div id="interview" class="stack"></div>')
  const panel=$('#interview',d)
  let askingForSecond=false
  function draw(){
    const q=nextQuestion(draft)
    const message={
      covered:'Those answers distinguish the remaining possibilities. Try a different setting to check them.',
      conflict:'These answers do not fit a simple readiness rule. Another sign or the order may matter. Keep the uncertainty or undo the last answer.',
      another:'What else matters? Add a second sign if the maker relies on one.',
      pause:'Three answers are enough for now. If a situation is still unclear, ask for a second demonstration.'
    }[q.status]
    panel.innerHTML=`<p>Ask about this specific move. Stop whenever the maker is unsure.</p>
      ${signLines(draft)}
      ${askingForSecond?`<div class="stack tight">${field('second','Another sign of readiness','','e.g. The spoon also leaves a clean edge.',240)}
        <p class="small">Changing this sign resets the answers below.</p>
        <div class="actions">${btn('Use this sign','apply','primary')}${btn('Cancel','back','plain')}</div></div>`:
      `<div class="sheet stack tight" role="status">
         ${q.status==='question'?`<h3>${situation(draft,q.mask)}</h3><p>Would you make the move now?</p>
           <div class="actions">${btn('Yes, now','yes','primary')}${btn('I’d wait','no')}</div>`:`<p>${message}</p>`}
       </div>
       ${draft.replies.map(r=>`<p class="small">${situation(draft,r.mask)} <strong>${r.doIt?'Act now':'Wait'}</strong></p>`).join('')}
       <div class="actions">${btn(draft.second?'Edit second sign':'Add a second sign','second','link')}
       ${draft.replies.length?btn('Undo answer','undo','plain'):''}</div>
       <p class="small">These are the maker’s predictions about a different situation. They do not prove what will happen. The next question separates the most remaining explanations.</p>
       <div class="actions">${btn('Keep and finish','done','secondary','check')}${btn('Discard','cancel','plain')}</div>`}`
    function reply(doIt){
      draft.replies.push({mask:q.mask,doIt});draw()
    }
    bind({
      yes:()=>reply(true),no:()=>reply(false),
      second:()=>{askingForSecond=true;draw();$('[name=second]',panel).value=draft.second||'';$('[name=second]',panel).focus()},
      apply:()=>{
        const value=$('[name=second]',panel).value.trim()
        if(value!==draft.second)draft.replies=[]
        if(value)draft.second=value;else delete draft.second
        askingForSecond=false;draw()
      },
      back:()=>{askingForSecond=false;draw()},undo:()=>{draft.replies.pop();draw()},
      done:()=>{
        if(draft.second)m.second=draft.second;else delete m.second
        if(draft.replies.length)m.replies=draft.replies;else delete m.replies
        d.close();changed()
      },
      cancel:()=>d.close()
    },panel)
  }
  draw()
}
export function compareSigns(m){
  const d=modal('What if it changes?',`<div class="stack">
    ${signLines(m)}
    <fieldset><legend>Check only what is true now</legend>
      <label class="check"><input type="checkbox" value="1">The main sign is present</label>
      <label class="check"><input type="checkbox" value="2">The usual time has passed</label>
      ${m.second?'<label class="check"><input type="checkbox" value="4">The second sign is present</label>':''}
    </fieldset>
    <div id="reply" class="note stack tight" aria-live="polite"></div>
    <details><summary>Where does this come from?</summary><p>The maker’s answers are shown directly. For unasked situations, the app also checks rules where adding a sign of readiness can only make the move more likely. Ingredients, sequence and hidden conditions can break that assumption. Ask the maker before relying on a guess.</p></details>
  </div>`)
  const boxes=$$('input',d)
  function update(){
    const mask=boxes.reduce((n,b)=>n+(b.checked?Number(b.value):0),0)
    const result=advice(m,mask)
    const copy={
      conflict:['The signs are not enough','The answers conflict with a simple rule. Ask for a demonstration of this exact case.'],
      another:['Another condition matters',m.adapt||'Ask which other sign decides it.'],
      limit:mask===0?['Neither the time nor the signs are here','Observe again or ask what else matters.']:['All the signs are here','Compare this with the original moment before acting.'],
      answer:['The maker’s answer',result.doIt?'They would make the move now.':'They would wait.'],
      inferred:['A possibility to check',result.doIt?'The simple rules that still fit favor acting. Ask for a demonstration first.':'The simple rules that still fit favor waiting. Ask for a demonstration first.'],
      missing:['This case is still open','Ask the maker to show this exact case. Watch for a difference in sound, resistance or timing.']
    }[result.basis]
    $('#reply').innerHTML=`<h3>${copy[0]}</h3><p>${esc(copy[1])}</p><p class="small">${situation(m,mask)}</p>`
  }
  boxes.forEach(b=>b.onchange=update);update()
}
