import {$,esc,btn,bind,modal,panelError,errorAt,stamp} from './ui.mjs'
import {seek} from './signals.mjs'
import {locate,luminance} from './follow.mjs'
import {normalizeMove,moveAt} from './move.mjs'

const svgNS='http://www.w3.org/2000/svg'
export const onPad=p=>[160+p[0]*228,160+p[1]*228]
function xyPath(points) {
  return points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')
}
export function strokeView(m,stroke='guidePath',showStart=true) {
  const points=m.points.map(onPad)
  const first=points[0],last=points.at(-1)
  return `<polyline points="${xyPath(points)}" class="${stroke}"/>
    ${showStart?`<circle cx="${first[0]}" cy="${first[1]}" r="6" class="firstDot"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="5" class="finishDot"/>`:''}`
}
export function surface(content,label,editable=false){
  return `<svg viewBox="0 0 320 320" class="motionPad" role="img" aria-label="${esc(label)}" ${editable?'tabindex="0"':''}>
    <circle cx="160" cy="160" r="150" fill="#e7e5d8" stroke="#bfc7b8" stroke-width="1.5"/>
    <circle cx="160" cy="160" r="139" fill="#fffdf2" stroke="#d6d6c7" stroke-width="1.5"/>
    <path d="M153 160h14M160 153v14" stroke="#a8b3a5" stroke-width="1.5"/>
    ${content}</svg>`
}
export function movePreview(m) {
  return `<div class="miniMove" aria-hidden="true">${surface(strokeView(m),'Movement')}</div>`
}

export function canvasXY(el,e){
  const r=el.getBoundingClientRect()
  return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),
    Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]
}
function markSVG(svg,tag,attrs){
  const node=document.createElementNS(svgNS,tag)
  for(const [key,val] of Object.entries(attrs))node.setAttribute(key,String(val))
  svg.append(node);return node
}
export function playMove(svg,m,speed=1){
  const circle=markSVG(svg,'circle',{r:8,class:'movingTip'})
  const time=performance.now()
  let paused=false
  const duration=Math.min(9000,Math.max(1100,(m.seconds??2.5)*1000))/speed
  function step(t) {
    if(paused||!svg.isConnected){circle.remove();return}
    const f=Math.min(1,Math.max(0,(t-time)/duration))
    const [x,y]=onPad(moveAt(m,f))
    circle.setAttribute('cx',x);circle.setAttribute('cy',y)
    if(f<1)requestAnimationFrame(step);else circle.remove()
  }
  requestAnimationFrame(step)
  return ()=>{paused=true;circle.remove()}
}

export function sketch(root,reference,accept,options={}){
  let points=[],down=null,start=0,pointMode=false,cursor=[160,160],stop=()=>{}
  const label=reference?'Try the maker’s move in the circle.':'Show one movement from above.'
  root.innerHTML=`<div class="stack tight">
    <div class="row"><h3>${label}</h3>${reference?btn('Replay','run','plain','play'):''}</div>
    <div class="padWrap">${surface(`<g class="reference">${reference?strokeView(reference):''}</g>
      <polyline points="" class="trialPath"/><g class="marks"></g><g class="cursor"></g>`,
      'Trace one continuous motion, or use the point controls below.',true)}</div>
    <p id="drawHelp" class="small">${reference?'The solid dot is the start. Follow the line to the open circle. ':'Use a finger, stylus or mouse. '}Lift when you finish.</p>
    <div class="actions">
      ${btn('Start over','clear','plain')}
      ${reference?btn('Hide guide','guide','plain'):''}
      ${btn('Mark points instead','points','link')}
    </div>
    <div id="keyboard" hidden class="stack tight">
      <p class="small">Tap positions in order, or move with the arrow keys and press Enter to place a point. Timing is ignored in this mode.</p>
      <div class="actions">${btn('Add point','add') }${btn('Undo point','undo','plain')}</div>
    </div>
    <p role="status" id="padStatus" class="small"></p>
    ${panelError}
    ${btn(options.label||'Keep this move','acceptMove','primary','check')}
  </div>`
  const svg=$('svg.motionPad',root),path=$('.trialPath',svg),marks=$('.marks',svg)
  const status=$('#padStatus',root),error=$('.error',root),submit=$('[data-act=acceptMove]',root)
  function paint(){
    path.setAttribute('points',xyPath(points))
    marks.replaceChildren()
    if(pointMode)for(const [cx,cy] of points)markSVG(marks,'circle',{cx,cy,r:3.5,class:'spot'})
    submit.disabled=down!==null || points.length<3
    if(pointMode)status.textContent=points.length+' of 96 points · at least 3'
    else status.textContent=points.length&&down===null?'One move captured. Try again or keep it.':''
  }
  function position(){
    const cross=$('.cursor',svg)
    cross.replaceChildren()
    if(pointMode)markSVG(cross,'circle',{cx:cursor[0],cy:cursor[1],r:8,fill:'none',stroke:'#122922','stroke-width':1.7})
  }
  function clear(){
    points=[];down=null;stop();error.hidden=true;paint();position()
  }
  function togglePoints(){
    pointMode=!pointMode
    $('#keyboard',root).hidden=!pointMode
    $('#drawHelp',root).hidden=pointMode
    $('[data-act=points]',root).textContent=pointMode?'Draw in one stroke':'Mark points instead'
    clear();svg.focus({preventScroll:true})
  }
  function add(){
    if(points.length>=96)return errorAt(error,'Use up to 96 marks.')
    points.push([...cursor,points.length*.1])
    paint();position()
  }
  function sample(e,last=false){
    if(points.length>=4096)return
    const [x,y]=canvasXY(svg,e).map(n=>320*n)
    const elapsed=Math.max(0,(e.timeStamp-start)/1000)
    const previous=points.at(-1)
    if(!last&&previous&&elapsed-previous[2]<.006)return
    points.push([x,y,Math.max(previous?.[2]||0,elapsed)])
    path.setAttribute('points',xyPath(points))
  }
  svg.onpointerdown=e=>{
    if(down!==null||e.button!==0)return
    e.preventDefault()
    if(pointMode){cursor=canvasXY(svg,e).map(x=>x*320);add();return}
    clear();start=e.timeStamp;down=e.pointerId
    svg.setPointerCapture(e.pointerId)
    sample(e)
  }
  svg.onpointermove=e=>{if(down===e.pointerId)sample(e)}
  svg.onpointerup=e=>{
    if(down!==e.pointerId)return
    sample(e,true);down=null;paint()
    if(points.length<3)errorAt(error,'Move while touching the circle or choose “Mark points instead”.')
  }
  svg.onpointercancel=()=>clear()
  svg.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return
    e.preventDefault()
    if(!pointMode)togglePoints()
    if(e.key===' '||e.key==='Enter')return add()
    const i=['ArrowUp','ArrowDown'].includes(e.key)?1:0
    let delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
    cursor[i]=Math.min(306,Math.max(14,cursor[i]+delta*(e.shiftKey?2:12)))
    position()
    status.textContent='Across '+Math.round(cursor[0]/3.2)+'%, down '+Math.round(cursor[1]/3.2)+'%. Press Enter for a point.'
  }
  bind({
    clear,points:togglePoints,add,undo:()=>{points.pop();paint()},
    guide:b=>{
      const g=$('.reference',svg)
      const show=g.getAttribute('visibility')==='hidden'
      g.setAttribute('visibility',show?'visible':'hidden')
      b.textContent=show?'Hide guide':'Show guide';stop()
    },
    run:()=>{stop();stop=playMove(svg,reference,.75)},
    acceptMove:()=>{
      try{
        const width=Math.max(...[0,1].map(i=>Math.max(...points.map(p=>p[i]))-Math.min(...points.map(p=>p[i]))))
        if(width<24)throw Error('Use a little more of the circle to show the movement.')
        accept(normalizeMove(points,pointMode?'point':'touch'))
      }catch(err){errorAt(error,err.message)}
    }
  },root)
  paint()
}

export function sketchModal(save){
  const d=modal('Show the movement','<div id="sketch"></div>')
  sketch($('#sketch',d),null,m=>{d.close();save(m)})
}

export function videoMove(video,first,last,save){
  const ctrl=new AbortController()
  const was=video.currentTime
  video.pause()
  const d=modal('Follow one point','<div id="follow" class="stack"></div>',()=>{
    ctrl.abort()
    if(video.isConnected){video.pause();video.currentTime=was}
  })
  const root=$('#follow',d)
  const frames=[],marks=[]
  const n=Math.min(65,Math.max(5,Math.round((last-first)*16)+1))
  const ratio=Math.min(1,288/Math.max(video.videoWidth,video.videoHeight))
  const w=Math.round(video.videoWidth*ratio),h=Math.round(video.videoHeight*ratio)
  const when=i=>first+(last-first)*i/(n-1)
  const work=document.createElement('canvas')
  work.width=w;work.height=h
  const ctx=work.getContext('2d',{willReadFrequently:true})
  async function collect(){
    root.innerHTML=`<p role="status">Reading the move on this device…</p><progress max="${n}" value="0"></progress>`
    if(!isFinite(first)||!isFinite(last)||last-first<.25||last-first>6.05||Math.min(w,h)<32)
      throw Error('Choose a clear interval between 0.25 and 6 seconds, or draw the path instead.')
    for(let i=0;i<n;i++){
      await seek(video,when(i),ctrl.signal)
      if(!d.open||ctrl.signal.aborted)return
      ctx.drawImage(video,0,0,w,h)
      frames.push(luminance(ctx.getImageData(0,0,w,h).data))
      $('progress',root).value=i+1
    }
    await show()
  }
  async function show(){
    if(!d.open)return
    const result=locate(frames,w,h,marks)
    const reviewing=result.request===null
    let i=reviewing?Math.floor(n/2):result.request
    const why={first:'Tap one distinct point on the moving tool or hand.',last:'Tap the same point at the end.',unclear:'The two directions disagree here. Where is the same point?',review:'Check the dot across the clip. Does it stay on the same point?'}
    root.innerHTML=`<div class="stack tight">
      <h3>${why[result.why]}</h3>
      <p class="small">Use a steady camera. A moving camera or a hidden tool can make the path drift.</p>
      <canvas class="trackFrame" aria-label="Video frame for marking a moving point" tabindex="0"></canvas>
      <p class="small" id="when">${stamp(when(i))} · ${marks.length} of 6 points marked</p>
      ${reviewing?`<label>Check each frame<input id="frameSlider" type="range" min="0" max="${n-1}" value="${i}" step="1"></label>
        ${result.weak?'<p class="note">Too much of the path is uncertain. Undo a point or try a shorter move. You can also draw the path yourself.</p>':
        `<label class="check"><input id="agreeMove" type="checkbox">I checked the path against the recording. Keep just the movement.</label>${btn('Keep this move','use','primary')}`}`:
        '<p class="small">Or use the arrow keys and press Enter. Pick a spot away from the frame edge.</p>'}
      ${panelError}
      <div class="actions">${marks.length?btn('Undo point','undo','plain'):''}${btn('Cancel','cancel','plain')}</div></div>`
    const canvas=$('canvas',root),painter=canvas.getContext('2d')
    canvas.width=w;canvas.height=h
    const err=$('.error',root)
    let cursor=[Math.floor(w/2),Math.floor(h/2)]
    function draw(){
      const img=painter.createImageData(w,h)
      for(let j=0;j<w*h;j++){
        img.data[j*4]=img.data[j*4+1]=img.data[j*4+2]=frames[i][j]
        img.data[j*4+3]=255
      }
      painter.putImageData(img,0,0)
      if(result.points&&reviewing){
        painter.beginPath()
        for(const [x,y] of result.points)painter.lineTo(x,y)
        painter.strokeStyle='#ffbe38';painter.lineWidth=1.8;painter.stroke()
      }
      const [x,y]=reviewing?result.points[i]:cursor
      painter.beginPath();painter.arc(x,y,4,0,6.284);painter.fillStyle='#ffe078';painter.fill()
      painter.strokeStyle='#19291e';painter.lineWidth=1.5;painter.stroke()
      $('#when',root).textContent=stamp(when(i))+' · '+marks.length+' of 6 points marked'
    }
    draw()
    function point(x,y){
      if(reviewing)return
      if(x<8||x>=w-8||y<8||y>=h-8)return errorAt(err,'Pick a point farther from the edge.')
      marks.push({x,y,i})
      show().catch(fail)
    }
    canvas.onclick=e=>{
      const [x,y]=canvasXY(canvas,e)
      point(Math.floor(x*w),Math.floor(y*h))
    }
    canvas.onkeydown=e=>{
      if(reviewing)return
      if(e.key==='Enter'){e.preventDefault();return point(...cursor)}
      const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}
      if(!Object.hasOwn(keys,e.key))return
      e.preventDefault()
      cursor=cursor.map((v,k)=>Math.max(8,Math.min((k?h:w)-9,v+keys[e.key][k]*(e.shiftKey?1:4))))
      draw()
    }
    if(reviewing)$('#frameSlider',root).oninput=e=>{i=Number(e.target.value);draw()}
    bind({undo:()=>{marks.pop();show().catch(fail)},cancel:()=>d.close(),
      use:()=>{
        if(!$('#agreeMove',root).checked)return errorAt(err,'Check the moving dot before saving.')
        try{
          const points=result.points
          const span=Math.max(...[0,1].map(dim=>Math.max(...points.map(p=>p[dim]))-Math.min(...points.map(p=>p[dim]))))
          if(span<Math.max(w,h)*.065)throw Error('The movement is too small to follow. Try a closer view.')
          const m=normalizeMove(points.map(([x,y],j)=>[x,y,when(j)]),'film')
          d.close();save(m)
        }catch(e){errorAt(err,e.message)}
      }},root)
    if(!reviewing)canvas.focus({preventScroll:true})
  }
  function fail(err){
    if(d.open&&!ctrl.signal.aborted)root.innerHTML=`<p role="alert">${esc(err.message)}</p><p>Close this window and try drawing the movement instead.</p>`
  }
  collect().catch(fail)
}
