import {$} from './ui.mjs'
import {limitLine} from './glass.mjs'
import {glassScale,cm,twoGlasses,singleGlass} from './glass-view.mjs'

function glassPair(a,g,y){
  if(!a)return singleGlass(g,y)+'<p class="caption" style="text-align:center">'+cm(g.h)+' tall · '+cm(g.t)+' rim</p>'
  return twoGlasses(a,g,y,[],true)+`<div class="glassLabels">
    <span>Original<small>${cm(a.h)} tall · ${cm(a.t)} rim</small></span>
    <span>New glass<small>${cm(g.h)} tall · ${cm(g.t)} rim</small></span></div>`
}

export function linePicker(q){
  return `<div class="glassVisual stack tight">
        <div id="tapGlass" class="glassTap"></div>
        <div class="levelSlider">
          <label for="level">New stop <output id="lineReadout" for="level">Your call</output></label>
          <input id="level" type="range" aria-label="Stop in the new glass, millimetres from bottom" min="${q.start+5}" max="${limitLine(q)}" step="1" value="${Math.round((q.start+5+limitLine(q))/2)}">
        </div>
      </div>`
}

export function wireLevel(root,a,q,hidden=false,changed=()=>{}){
  const area=$('#tapGlass',root),slider=$('#level',root),accept=$('[data-act=stop]',root)
  const out=$('#lineReadout',root)
  let level=null,pointer=null
  area.innerHTML=glassPair(hidden?null:a,q,null)
  accept.disabled=true
  function move(y){
    level=Math.round(Math.max(q.start+5,Math.min(limitLine(q),y)))
    slider.value=level;changed()
    out.textContent=cm(level)+' up'
    slider.setAttribute('aria-valuetext',cm(level)+' from the bottom')
    area.innerHTML=glassPair(hidden?null:a,q,level);accept.disabled=false
  }
  slider.oninput=()=>move(+slider.value)
  slider.onclick=()=>move(+slider.value)
  function byTouch(e){
    const box=$('svg',area).getBoundingClientRect()
    if(!box.height||!box.width)return
    const y=225*(e.clientY-box.top)/box.height
    move((204-y)/glassScale(hidden?q:a,q))
  }
  area.onpointerdown=e=>{
    if(e.button!==0||pointer!==null)return
    const rect=$('svg',area).getBoundingClientRect()
    if((!hidden&&e.clientX<rect.left+.48*rect.width)||e.clientY>rect.bottom)return
    pointer=e.pointerId
    if(e.isTrusted)area.setPointerCapture?.(pointer)
    byTouch(e)
  }
  area.onpointermove=e=>{if(e.pointerId===pointer)byTouch(e)}
  area.onpointerup=area.onpointercancel=area.onlostpointercapture=()=>{pointer=null}
  return ()=>level
}
