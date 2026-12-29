import {btn,esc} from './ui.mjs'
import {pourGoals,fittingGoals,availableGoals,lineFor,examineMark} from './glass.mjs'

export const cm=n=>(Math.round(n)/10).toLocaleString('en-US',{maximumFractionDigits:1})+' cm'
export const glassSummary=g=>`${cm(g.h)} tall, ${cm(g.b)} across at the bottom${g.b!==g.t?' and '+cm(g.t)+' at the rim':''}. ${g.start?'Starts at '+cm(g.start)+'.':'Starts empty.'}${g.stop?' Stops at '+cm(g.stop)+'.':''}${g.ml?' Measured capacity '+g.ml+' mL.':''}`
export const glassScale=(a,g)=>Math.min(173/Math.max(a.h,g.h),133/Math.max(a.b,a.t,g.b,g.t))
export const glassY=(s,h)=>204-s*h
const glassRound=n=>Math.round(n*100)/100

// Side elevation. Both drawings use one scale. The ochre band is a reference
// for the original quantity, not a claim that the liquids remain separated.
function drawGlass(g,x,s,level,preview,lines=[]){
  const bottom=204,top=glassRound(glassY(s,g.h)),b=glassRound(g.b*s*.5),t=glassRound(g.t*s*.5)
  const y=n=>glassRound(glassY(s,n))
  const side=n=>glassRound(b+n*(t-b)/g.h)
  const liquid=(h,color,shine)=>!h?'':`<path d="M${x-side(h)} ${y(h)}L${x-b} ${bottom}Q${x} 211 ${x+b} ${bottom}L${x+side(h)} ${y(h)}Z" fill="${color}"/>
    <ellipse cx="${x}" cy="${y(h)}" rx="${side(h)}" ry="3" fill="${shine}"/>`
  const start=side(g.start)
  const lineColor=preview?'#095852':'#153d39'
  return `<g>
    <ellipse cx="${x+3}" cy="211" rx="${b+9}" ry="5" fill="#c4c8b8" opacity=".46"/>
    <path d="M${x-t} ${top}Q${x} ${top-10} ${x+t} ${top}L${x+b} 204Q${x} 215 ${x-b} 204Z" fill="#fffef7"/>
    ${liquid(level,preview?'#86cbb8':'#9bcbb8','#bbdfc9')}
    ${liquid(g.start,'#e2a441','#f4ce81')}
    <path d="M${x-t+5} ${top+5}L${x-b+5} 201M${x+t-6} ${top+9}L${x+b-6} 201" stroke="#fff" opacity=".57" stroke-width="4" stroke-linecap="round"/>
    <path d="M${x-t} ${top}L${x-b} 204Q${x} 214 ${x+b} 204L${x+t} ${top}" stroke="#385f57" fill="none" stroke-width="1.65"/>
    <ellipse cx="${x}" cy="${top}" rx="${t}" ry="4" fill="#faf9f0" stroke="#385f57" stroke-width="1.45"/>
    ${g.start?`<path d="M${x-start} ${y(g.start)}h${2*start}" stroke="#8a5919" stroke-dasharray="3 3" stroke-width="1.3"/>`:''}
    ${lines.map(n=>`<path d="M${x-side(n)-5} ${y(n)}h${2*side(n)+10}" fill="none" stroke="#364d49" stroke-width="1.5" stroke-dasharray="5 3"/>`).join('')}
    ${level?`<path d="M${x-side(level)-6} ${y(level)}h${2*side(level)+12}" stroke="${lineColor}" stroke-width="2.3" stroke-linecap="round"/>
      ${preview?`<circle cx="${x+side(level)+4}" cy="${y(level)}" r="6" fill="#10574f" stroke="white" stroke-width="2"/>`:''}`:
      !lines.length?`<text fill="#557366" font-size="32" text-anchor="middle" x="${x}" y="${y((g.h+g.start)/2)+7}">?</text>`:''}
    </g>`
}
export function twoGlasses(a,g,level,lines=[],editable=false) {
  const s=glassScale(a,g)
  const alt='Original. '+glassSummary(a)+' Second glass. '+glassSummary(g)+(level?' Final line '+cm(level)+'.':'')
  return `<svg class="glassPicture" viewBox="0 0 360 225" role="img" aria-label="${esc(alt)}">
    <path d="M14 209H346" stroke="#c8cebd" stroke-width="1"/>
    ${drawGlass(a,88,s,a.stop,false)}${drawGlass(g,272,s,level,editable,lines)}</svg>`
}
export function singleGlass(g,level){
  const alt='New glass. '+glassSummary(g)+(level?' Your mark '+cm(level)+'.':'')
  return `<svg class="glassPicture" viewBox="0 0 360 225" role="img" aria-label="${esc(alt)}">
    <path d="M61 209H299" stroke="#c8cebd" stroke-width="1"/>
    ${drawGlass(g,180,glassScale(g,g),level,true)}</svg>`
}
export function glassCard(){
  const a={t:63,b:55,h:91,start:16,stop:65}
  const g={t:78,b:78,h:125,start:23}
  return `<section class="glassCard">
    <div class="miniGlasses">${twoGlasses(a,g,null)}</div>
    <div><h2>Where would you stop?</h2>
      <p>One pour can hide six different recipes. See what you keep the same when the glass changes.</p></div>
    ${btn('Try the glasses','glass','secondary','arrow')}
  </section>`
}
export function ruleText(rule){
  return pourGoals[rule]?.[0]??'Still open'
}
export function checkWording(data){
  if(!data.check)return data.preview?'The maker agreed with a suggested line at about '+cm(lineFor(data.source,data.preview,data.confirmed))+'.':''
  const {answer,rule}=data.check
  const {fits,prediction}=examineMark(data.source,rule,answer)
  return 'The maker marked '+cm(answer.stop)+'. The idea “'+ruleText(rule)+'” predicted '+cm(prediction)+
    (fits?'. These lines were close.':'. This idea missed the mark.')
}
export function glassRecord(data){
  const {source:a,answers,confirmed}=data,live=fittingGoals(a,answers,data.band),q=data.check?.answer??answers.at(-1)
  const label=confirmed?'Maker’s choice':data.unresolved?'Left open by the maker':!live.length?'Another sign matters':live.length===1?'One possible rule':live.length+' possible rules'
  return `<section class="glassRecord stack tight">
    <div><p class="small">${label}</p><h3>${confirmed?ruleText(confirmed):!data.unresolved&&live.length===1?ruleText(live[0]):'The fill line'}</h3></div>
    ${q?`<div class="glassVisual">
      ${twoGlasses(a,q,q.stop)}
      <div class="glassLabels"><span>Original · ${cm(a.stop)}</span><span>Answer · ${cm(q.stop)}</span></div></div>`:''}
    ${data.check?`<p class="note">${esc(checkWording(data))}</p>`:''}
    <details><summary>What the maker showed</summary>
      <p>Original glass. ${glassSummary(a)}</p>
      ${answers.map((v,i)=>`<p>Picture ${i+1}. ${glassSummary(v)}</p>`).join('')}
      ${data.check?`<p>Check glass. ${glassSummary(data.check.answer)}</p>`:data.preview?`<p>Confirmation picture. ${glassSummary(data.preview)} ${esc(checkWording(data))}</p>`:''}
      <p class="small">These answers describe imagined changes. Check them in a real glass. The gold band shows the starting level.</p>
    </details>
  </section>`
}
export function whyGlass(a,q,band=4){
  const predictions=availableGoals(a).map(rule=>[rule,lineFor(a,q,rule)]).sort((x,y)=>(x[1]??Infinity)-(y[1]??Infinity))
  return `<details class="glassWhy"><summary>Compare the rules against your last mark</summary>
    <div class="stack tight">
      <p>All of these recipes reach ${cm(a.stop)} in the first glass. In the glass you marked last, the solid line is your choice. The dashed lines show where each recipe would stop.</p>
      <div class="glassVisual">${twoGlasses(a,q,q.stop,predictions.map(p=>p[1]).filter(y=>y!==null))}
        <div class="glassLabels"><span>Same first pour</span><span>Different stops</span></div></div>
      <table><thead><tr><th>What stays the same</th><th>New stop</th></tr></thead><tbody>
      ${predictions.map(([k,y])=>`<tr><td>${ruleText(k)}</td><td>${y===null?'Won’t fit':cm(y)}</td></tr>`).join('')}
      </tbody></table>
      <p class="small">A line counts as close if it is within ${band}% of the inside height or 3 mm, whichever is larger. A choice never proves why someone made it.</p>
    </div></details>`
}
