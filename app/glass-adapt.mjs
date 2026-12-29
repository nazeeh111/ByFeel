import {$,btn,bind,modal,errorAt,esc} from './ui.mjs'
import {transferLine,limitLine} from './glass.mjs'
import {ruleText,twoGlasses,cm,glassSummary} from './glass-view.mjs'
import {glassFields,readGlass,frameMarkers} from './glass-input.mjs'

export function adaptPour(data){
  const ctrl=new AbortController()
  const d=modal('Try another glass','<div id="compareGlass" class="stack tight"></div>',()=>ctrl.abort())
  const root=$('#compareGlass',d),a=data.source
  let example={h:120,t:78,b:78,start:a.start?18:0}
  const choice=data.confirmed?ruleText(data.confirmed):'No rule confirmed'
  function answer(g,result,real=false){
    const valid=result.y!==undefined
    const msg={
      conflict:'Another sign may matter. Keep the maker’s original line as a reference and check with them.',
      outside:'At least one possible pour won’t fit between the starting liquid and the rim. Try a different glass or starting level. Don’t fill to the brim.',
      apart:'The possible recipes give different stopping lines. Check with the maker before pouring.',
      agree:'The possible rules are close in this glass. Check the maker’s other signs.',
      suggested:'This is one possible reading of the maker’s marks. Check it with them first.',
      confirmed:'This follows the rule the maker chose. Check a small pour first.',
      open:'The maker left this open. Use the original cue and ask what else matters.'
    }[result.status]
    const canMeasure=real&&valid&&data.confirmed&&g.ml&&(!['added','total'].includes(data.confirmed)||a.ml)
    const actions=result.predictions.filter(p=>p.y!==null)
    const overlay=valid?[]:actions.map(p=>p.y)
    return `<div class="glassVisual">
      ${twoGlasses(a,g,valid?result.y:null,overlay)}
      <div class="glassLabels"><span>Original<small>${cm(a.stop)} up</small></span>
      <span>${real?'Your glass':'Example glass'}<small>${valid?'About '+cm(result.y)+' up':'No single target'}</small></span></div>
      </div>
      ${valid?`<p class="glassAnswer">About ${cm(result.y)} up</p>
        <p>From the inside bottom. Leave roughly ${cm(g.h-result.y)} below the rim.</p>`:''}
      <p class="${valid?'small':'note'}">${msg}</p>
      ${canMeasure?`<p>With your water check, the estimated addition is ${result.ml<5?'less than 5':'about '+Math.round(result.ml/5)*5} mL.</p>`:''}
      ${valid&&real&&!canMeasure?'<p class="small">A line is an estimate. For an amount, check the capacity with water and confirm the rule. Matching added or total volume needs both glasses checked.</p>':''}
      ${!valid&&result.predictions.length?`<details><summary>See the differences</summary>${result.predictions.map(p=>`<p>${ruleText(p.rule)} · ${p.y===null?'Outside the usable range':cm(p.y)}</p>`).join('')}</details>`:''}`
  }
  function calculate(g,real=false){
    if(data.unresolved)return {status:'open',predictions:[]}
    // When the very reason is to match a volume across vessels, insist on
    // water checks in both before giving a practical target.
    if(real&&['added','total'].includes(data.confirmed)&&(!g.ml||!a.ml))
      return {status:'calibrate',predictions:[]}
    return transferLine(data,g)
  }
  function draw(){
    const slider=(id,name,val,min,max)=>`<div>
      <div class="row"><label for="${id}">${name}</label><output for="${id}" id="${id}Value">${cm(val)}</output></div>
      <input id="${id}" type="range" min="${min}" max="${max}" step="1" value="${val}" aria-valuetext="${cm(val)}"></div>`
    root.innerHTML=`<div class="row"><h3>${choice}</h3>${btn('Use my own glass','measureGlass','primary')}</div>
      <p class="small">Change the shape and starting level. These are example dimensions. Gold marks the starting liquid.</p>
      <div id="glassTarget" class="stack tight"></div>
      <div class="stack tight">${slider('glassHeight','Inside height',example.h,70,190)}
      ${slider('glassWidth','Inside width',example.t,42,122)}
      ${slider('glassStart','Starting depth',example.start,0,limitLine(example)-5)}</div>
      <p class="small">Use only familiar, water-like liquids in simple round glasses. This check cannot account for foam, ice or ingredients that swell.</p>`
    const start=$('#glassStart',root),width=$('#glassWidth',root),height=$('#glassHeight',root)
    function change(){
      const h=Number(height.value)
      start.max=limitLine({h})-5
      start.value=Math.min(+start.value,+start.max)
      example={h,t:+width.value,b:+width.value,start:+start.value}
      for(const slider of [start,width,height]){
        const text=cm(+slider.value)
        $('#'+slider.id+'Value',root).textContent=text
        slider.setAttribute('aria-valuetext',text)
      }
      $('#glassTarget',root).innerHTML=answer(example,calculate(example))
    }
    start.oninput=width.oninput=height.oninput=change
    change()
    bind({measureGlass:own},root)
    d.scrollTop=0
  }
  function own(){
    root.innerHTML=`<form class="glassForm" id="myGlass">${glassFields(false,null)}
      <div class="actions"><button class="primary">Compare the lines</button>${btn('Back to example','back','link')}</div>
      </form><div id="myLine" hidden class="stack tight" tabindex="-1"></div>`
    const f=$('#myGlass',root),out=$('#myLine',root)
    const marks=frameMarkers(f,false,null,ctrl.signal)
    f.onsubmit=e=>{
      e.preventDefault()
      try{
        const g=readGlass(f,false),result=calculate(g,true)
        f.hidden=true;out.hidden=false
        out.innerHTML=`<h3>${choice}</h3>
          ${result.status==='calibrate'?`<p class="note">This rule needs a water check for ${a.ml?'your':'the maker’s'} glass. Without it, the shape can give a misleading volume. Check the original amount with the maker.</p>`:answer(g,result,true)}
          <div id="markedTarget" class="stack tight"></div>
          <p class="small">${esc(glassSummary(g))} Your photo and measurements stay in this view.</p>
          <div class="actions">${btn('Change my glass','change','secondary')}${btn('Done','done','primary','check')}</div>`
        if(result.y!==undefined){
          const view=marks.overlay(g.h,result.y)
          if(view){
            const holder=$('#markedTarget',out)
            holder.innerHTML='<p>The bright line is the proposed stop. Check against the ruler.</p>'
            holder.append(view)
          }
        }
        bind({change:()=>{out.hidden=true;out.replaceChildren();f.hidden=false;d.scrollTop=0},done:()=>d.close()},out)
        out.focus({preventScroll:true});d.scrollTop=0
      }catch(err){errorAt($(':scope > .error',f),err.message)}
    }
    bind({back:()=>{marks.reset();draw()}},root)
    d.scrollTop=0
  }
  draw()
}
