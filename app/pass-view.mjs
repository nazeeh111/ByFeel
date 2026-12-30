import {$,esc,btn,bind} from './ui.mjs'
import {strokeLines,lineInfo,lineName} from './edge-view.mjs'
import {passDirection,tapRadius,canCoachPass} from './approach.mjs'
import {viewCheck} from './view-angle.mjs'

// One drawing also works in a script-free kitchen card. A filled round mark
// and a hollow square remain distinguishable in monochrome.
export const passStyle=`
.passGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(6px,2vw,15px);align-items:start}
.passRow{min-width:0;break-inside:avoid}
.passRow+.passRow{margin-top:.6rem}
.passPhoto{position:relative;overflow:hidden;border-radius:12px;background:#163d37;margin:0 auto;max-width:340px}
.passPhoto img,.passPhoto svg{display:block;width:100%;height:auto;margin:0;max-height:none;object-fit:fill}
.passPhoto svg{position:absolute;inset:0}
.passGrid figcaption{margin-top:.35rem;line-height:1.25;font-size:.9rem;color:#415049}
.passGrid figcaption strong{color:#142e27}
.passGrid figure{margin:0;min-width:0}
.passEditor .trackFrame{display:block;border-radius:12px}
.passEditor .passPreview{width:100%;max-width:min(100%,440px,calc(42svh * var(--shape,1)))}
.passEditor .passGrid .trackFrame{width:100%}
.earlierChoices{display:flex;flex-wrap:wrap;justify-content:center;gap:9px;padding:.65rem 0}
.earlierChoices figure{flex:1 1 80px;min-width:0;max-width:200px}
.earlierChoices figcaption{margin-top:.25rem;font-size:.78rem;line-height:1.35;text-align:center}
.earlierChoices canvas{border-radius:9px;outline-offset:2px}
.earlierChoices canvas:hover{outline:2px solid #17685f}
.compareEarlier{font-size:.94rem}
.passEditor .passQuestion{min-width:0}
.passInspect canvas{display:block;margin:0 auto;max-width:100%;max-height:40svh;width:auto;height:auto;border-radius:12px}
.passInspect .actions{justify-content:center}
.passEditor h3{overflow-wrap:anywhere}
@media (max-width:410px){.earlierChoices figure{flex-basis:64px}.passEditor .passGrid{gap:7px}}
.passGuide{display:flex;gap:1rem;flex-wrap:wrap;align-items:center}
.passGuide span{display:inline-flex;align-items:center;gap:.4rem}
.passGuide i{width:14px;height:14px;border:3px solid #122f29;background:white;flex-shrink:0}
.passGuide span:first-child i{border-radius:50%;background:#ffd04a}
.passCaption{padding:.5rem 0;line-height:1.4}
.passMargin{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:.45rem 0}
.passMargin span{font-size:.86rem;display:block;margin:.4rem 0 .12rem}
.passMargin i{display:block;height:9px;border-radius:2px;background:#17685f;border:1px solid #154d46}
.passMargin i:first-of-type{background:#dca74d;border-color:#67542d}
dialog.passPrivate::backdrop{background:#f4f3ec}
.passEditor .passQuestion{padding:0;background:inherit}
.mirroredScoop .passPhoto img{transform:scaleX(-1)}
.passQuestion{max-width:640px;margin:0 auto}
.passQuestion .passPhoto{max-width:240px}
.passQuestion .passGrid figcaption{text-align:center}
.passChoice{display:grid;grid-template-columns:1fr 1fr;gap:.65rem}
.passChoice button{width:100%}
.passChoice button[aria-pressed=true]{background:#163d37;color:#fff}
@media print{.passPhoto{max-width:200px}.passGrid figcaption{font-size:10pt}}
`
export function passLegend(a){
  const {part,landmark}=a
  return `<p class="small passGuide"><span><i aria-hidden="true"></i>Dot · ${esc(part)}</span><span><i aria-hidden="true"></i>${lineName(a)==='square'?'Square':'Solid line'} · ${esc(landmark)}</span>${a.passes[0].now.far?'<span>Dashed line · opposite edge</span>':''}</p>`
}
export function passPhoto(src,marks,w,h,caption,trail=null){
  const {tip:[x,y],base:[u,v]}=marks
  const size=Math.max(w,h)*.031
  const previous=trail?[trail.tip[0]-trail.base[0]+u,trail.tip[1]-trail.base[1]+v]:null
  const position=([i,j])=>Math.round(i*100/w)+'% across and '+Math.round(j*100/h)+'% down'
  return `<figure><div class="passPhoto" style="aspect-ratio:${w} / ${h}">
    <img width="${w}" height="${h}" src="${esc(src)}" alt="Dot at ${position([x,y])}. ${marks.end?`Edge from ${position([u,v])} to ${position(marks.end)}.`:`Square at ${position([u,v])}.`}">
    <svg viewBox="0 0 ${w} ${h}" aria-hidden="true" style="display:block" stroke="#112c28" stroke-width="${size*.31}">
      ${previous?`<path d="M${previous.join(' ')}L${x} ${y}" stroke-width="${size*.8}" stroke-linecap="round"/>
        <path d="M${previous.join(' ')}L${x} ${y}" stroke="#ffd04a" stroke-width="${size*.4}" stroke-linecap="round"/>`:''}
      ${marks.end?strokeLines(marks,size):`<rect x="${u-size}" y="${v-size}" width="${size*2}" height="${size*2}" fill="white"/>`}
      <circle cx="${x}" cy="${y}" r="${size}" fill="#ffd04a"/></svg>
    </div><figcaption>${caption}</figcaption></figure>`
}
export const passWord=(p,w,h)=>['Farther away','Too close to call','Closer'][1+passDirection(p,w,h)]
export function angleWarning(p,w,h){
  const check=viewCheck(p,tapRadius(w,h))
  if(check.state==='stable')return ''
  if(check.state!=='reversible')return '<p class="small">The marks are too close to settle the direction across views.</p>'
  const pair=(v,title)=>{
    const gaps=v.map(([x,y])=>Math.hypot(x,y))
    return `<div><strong>${title}</strong>${gaps.map((x,j)=>`<span>${j?'Now':'Before'}</span>
      <i style="width:${100*x/Math.max(...gaps)}%"></i>`).join('')}<span>${gaps[0]>gaps[1]?'Closer':'Farther away'}</span></div>`
  }
  return `<details><summary>The view could change this call</summary>
    <p class="small">A tilted view can make one gap look shorter. Here’s a possible reversal if one axis looks a fifth shorter${check.adjusted?' and the marks shift slightly':''}. Compare the bars within each column.</p>
    <div class="passMargin">${pair(check.seen,'As marked')}${pair(check.turned,'Possible view')}</div>
    <p class="small">Try an earlier picture on this pass or film straight above the work. The second view is a calculation.</p></details>`
}
export function passRow(p,w,h,label){
  return `<div class="passRow"><p class="passCaption"><strong>${esc(label)}</strong> · ${passWord(p,w,h)}</p>
    <div class="passGrid">${passPhoto(p.images[0],p.before,w,h,'A moment before')}
      ${passPhoto(p.images[1],p.now,w,h,'At the decision',p.before)}</div>${angleWarning(p,w,h)}</div>`
}
export function passRecord(a,illustration=false){
  const {w,h,passes,rule}=a
  return `<div class="passRecord">
    ${passLegend(a)}
    ${passes[0].now.end?`<p class="small">${lineInfo(passes[0].now)}</p>`:''}
    ${rule==='direction'&&!canCoachPass(a)?'<p class="note">Keep these examples as a pair. The angle could change the call, so there’s no automatic comparison for another recording.</p>':''}
    ${passRow(passes[0],w,h,rule==='paused'?'Original choice':'Chosen pass')}
    ${passRow(passes[1],w,h,rule==='either'?'Also chosen':'Other pass')}
    <p class="small passCaption">${rule==='context'?'The maker chose one pass for another reason. Direction alone can’t guide a new attempt.':rule==='either'?'The maker accepted both. Either direction worked here.':rule==='paused'?'The maker withdrew the direction rule after another comparison. Keep the original pictures for reference.':illustration?'The original direction sets the example answer here. Compare the gap before and now.':passes[0].now.end?'The maker used the change in the gap to the marked edge. Check both pictures for any shift in the camera.':'The maker used the change in distance. The line joins the two marks relative to the square. It leaves out the path between pictures.'}</p>
  </div>`
}
export function passQuiz(root,m,finish,example=false,fresh=false){
  const a=m.approach,{w,h,passes}=a
  const order=Math.random()<.5?[0,1]:[1,0]
  let earlier=false,seen=false
  root.innerHTML=`<section class="sheet stack passQuestion">
    <h2 tabindex="-1">Which pass would you choose?</h2>
    <p class="callMove">${esc(m.action)}</p>
    <div class="passGrid" id="choices"></div>
    ${passLegend(a)}
    <p class="small" role="status" id="passTime"></p>
    ${btn('Go back a beat','wind','primary','back')}
    <div id="answerPass" hidden class="stack tight">
      <details><summary>Describe the movement</summary><p class="small">${order.map((k,j)=>(j?'B':'A')+' · The dot moved '+(passDirection(passes[k],w,h)>0?'closer to':'farther from')+' the '+lineName(a)+'.').join(' ')}</p></details>
      <div class="passChoice">${btn('Pass A','passA')}${btn('Pass B','passB')}</div>
      <div class="actions">${btn('Both work','passBoth','secondary')}${fresh?btn('Neither','passNeither','secondary'):''}${btn('I’m unsure','skipPass','link')}</div>
    </div>
    ${example?'<p class="small">Real footage. The teaching choice is an illustration. The person in the film did not provide it.</p>':''}
  </section>`
  function show(){
    $('#choices',root).innerHTML=order.map((k,j)=>{
      const p=passes[k]
      const label='<strong>Pass '+(j?'B':'A')+'</strong>'
      return passPhoto(p.images[earlier?0:1],earlier?p.before:p.now,w,h,
        label+(seen?' · '+(earlier?'Before':'Now'):''),seen&&!earlier?p.before:null)
    }).join('')
    $('#passTime',root).textContent=!seen?(a.passes[0].now.end?'The dot ends up a similar distance from the line. Look at what just happened.':'The dot ends up in a similar place. Look at what just happened.'):
      earlier?'A moment earlier. Where was the dot compared with the '+lineName(a)+'?':'At the decision. The yellow stroke starts where the dot was, relative to the '+lineName(a)+'.'
    $('#answerPass',root).hidden=!seen
    const wind=$('[data-act=wind]',root)
    if(seen){wind.textContent=earlier?'See the landing':'Go back a beat';wind.className='secondary'}
  }
  function answer(choice){
    const correct=a.rule==='either'?2:order.indexOf(0)
    const labels=['Pass A','Pass B','Both passes','Neither']
    finish(choice===null?undefined:choice===correct,labels[correct],labels[choice]||'Unsure')
  }
  bind({wind:()=>{earlier=!earlier;seen=true;show()},passA:()=>answer(0),passB:()=>answer(1),passBoth:()=>answer(2),passNeither:()=>answer(3),skipPass:()=>answer(null)},root)
  show()
}
