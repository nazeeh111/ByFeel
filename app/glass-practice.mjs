import {$,btn,bind} from './ui.mjs'
import {linePicker,wireLevel} from './glass-controls.mjs'
import {cm,twoGlasses,glassSummary,ruleText,checkWording} from './glass-view.mjs'
import {glassVolume,lineTolerance,pourGoals} from './glass.mjs'
import {anotherPour} from './surprise.mjs'

const oneDecimal=x=>Math.round(x*10)/10
function compareQuantity(k,a,g,h){
  const original=glassVolume(a,a.stop),base=glassVolume(a,a.start)
  const amount=glassVolume(g,h),first=glassVolume(g,g.start)
  if(k==='gap')return `Your line left ${cm(g.h-h)} at the rim. The original gap was ${cm(a.h-a.stop)}.`
  if(k==='layer')return `You raised the level ${cm(h-g.start)}. The original rise was ${cm(a.stop-a.start)}.`
  if(k==='fraction')return `Your mark was ${Math.round(100*h/g.h)}% of the way up. The original was ${Math.round(100*a.stop/a.h)}%.`
  if(k==='balance'&&first&&base)return `For one part of the first liquid, your mark would add about ${oneDecimal(amount/first-1)} parts. The original added about ${oneDecimal(original/base-1)}.`
  const ratio=k==='added'?(amount-first)/(original-base):amount/original
  return `In these drawings, your ${k==='added'?'addition':'total'} is ${Math.round(100*ratio)}% of the maker’s.`
}

// A learner's call is committed before either the explanation or target is
// rendered. No grade or measurements are attached to a real-world attempt.
export function glassPractice(root,data,done){
  const attempts=[],a=data.source
  let hidden=false
  const draw=html=>{
    root.innerHTML=`<section class="glassQuestion stack">${html}</section>`
    const h=$('h2',root)
    h.tabIndex=-1;h.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  // A useful counterexample can be taught without a general recipe.
  // Remove its stop before rendering, including accessible descriptions.
  function direct(){
    if(!data.check)return done()
    const {stop:truth,...g}=data.check.answer
    draw(`<h2>What did the maker choose?</h2>
      <p>The maker left the reason open. Try their actual picture before seeing the mark.</p>
      ${linePicker(g)}
      <p class="small">${glassSummary(g)} ${g.start?'Gold shows the starting liquid.':''}</p>
      <div class="actions">${btn('Check my call','stop','primary','check')}${btn('See lesson','endRound','plain')}</div>`)
    const selected=wireLevel(root,a,g)
    bind({endRound:done,stop:()=>{
      const own=selected()
      if(own===null)return
      draw(`<h2>Two marks on one glass</h2>
        <div class="glassVisual">${twoGlasses(a,g,own,[truth],true)}
        <div class="glassLabels"><span>Original · ${cm(a.stop)}</span><span>You · ${cm(own)}</span></div></div>
        <p>The dashed line shows the maker’s actual mark. Your line is solid.</p>
        <p class="note">${checkWording(data)}</p><p>This example applies only to this drawing. Ask about the sign before changing glasses.</p>
        ${btn('See the lesson','endRound','primary')}`)
      bind({endRound:done},root)
    }},root)
  }
  function turn(){
    if(!data.confirmed)return direct()
    const problem=anotherPour(data,attempts)
    if(!problem)return done()
    const {g,y:truth}=problem
    draw(`<h2>${hidden?'Try it from memory':'Where would the maker stop?'}</h2>
      <p>${attempts.length?'Try one more glass. ':''}Tap the ${hidden?'glass':'new glass'} or use the slider to choose a level before seeing the answer.</p>
      ${linePicker(g)}
      <p class="small">${glassSummary(g)} ${g.start?'Gold shows the starting liquid.':''}</p>
      <div class="actions">${btn('Check my call','stop','primary','check')}
        ${btn(hidden?'Show original':'Hide original','toggle','link')}
        ${btn('See lesson','endRound','plain')}</div>`)
    const select=wireLevel(root,a,g,hidden)
    bind({endRound:done,toggle:()=>{hidden=!hidden;turn()},stop:()=>{
      const call=select()
      if(call===null)return
      attempts.push({...g,stop:call})
      const delta=call-truth
      const close=Math.abs(delta)<=lineTolerance(g)
      const next=attempts.length<3&&anotherPour(data,attempts)
      draw(`<h2>${close?'Close to the maker’s line':'Your line is about '+cm(Math.abs(delta))+(delta>0?' higher':' lower')}</h2>
        <div class="glassVisual">
          ${twoGlasses(a,g,call,[truth],true)}
          <div class="glassLabels"><span>Original · ${cm(a.stop)}</span><span>You · ${cm(call)}</span></div>
        </div>
        <p>On the right, the dashed line is the maker’s rule at ${cm(truth)}. Your line is solid.</p>
        <div class="sheet stack tight"><h3>${ruleText(data.confirmed)}</h3>
        <p>${compareQuantity(data.confirmed,a,g,call)}</p>
        <p>${pourGoals[data.confirmed][1]}</p></div>
        <div class="actions">${next?btn('Try another','another','primary','arrow')+btn('Without the original','blindPour','secondary'):''}
        ${btn('Back to the lesson','endRound',next?'plain':'primary')}</div>
        <p class="small">This is practice on a drawing. The comparison allows 4% of the glass height or 3 mm, whichever is larger. A real glass can behave differently.</p>`)
      bind({another:turn,blindPour:()=>{hidden=true;turn()},endRound:done},root)
    }},root)
  }
  turn()
}
