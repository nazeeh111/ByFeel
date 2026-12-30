import {$,btn,bind,errorAt,panelError} from './ui.mjs'
import {sheetCheck,sheetRetap,sheetLine} from './sheet.mjs'
import {sheetQuestion,sheetBand} from './placement.mjs'

// A private, bounded copy of the paused frame. No object URL, original
// pixels, image coordinates or per-tap settings enter the lesson.
export function sheetImage(source){
  const w=source.videoWidth||source.naturalWidth||source.width
  const h=source.videoHeight||source.naturalHeight||source.height
  const size=Math.max(w,h)
  if(!w||!h||Math.min(w,h)<60||size>6*Math.min(w,h)||w*h>50000000||source.seeking)
    throw Error('Use a clear frame with all four corners in view. Wait for the picture to settle.')
  const W=Math.round(w*288/size),H=Math.round(h*288/size)
  const image=document.createElement('canvas')
  image.width=W*3;image.height=H*3
  image.getContext('2d').drawImage(source,0,0,image.width,image.height)
  return {image,w:W,h:H,detail:size>=864}
}
export function sheetPicker(root,d,put){
  const choose=$('#sheetFile',root),permission=$('#sheetPermission',root)
  const fail=$('.error',root)
  permission.onchange=()=>{choose.value='';choose.disabled=!permission.checked}
  choose.onchange=async()=>{
    const f=choose.files[0]
    if(!f||!permission.checked)return
    choose.disabled=permission.disabled=true
    fail.hidden=true
    let url
    const release=()=>{if(url)URL.revokeObjectURL(url);url=null}
    d.addEventListener('close',release,{once:true})
    try{
      if(!f.size||f.size>25000000||!/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type))
        throw Error('Choose a still photo under 25 MB. JPEG usually works best.')
      const img=new Image()
      img.src=url=URL.createObjectURL(f)
      await img.decode()
      if(d.open&&root.contains(choose))put(sheetImage(img))
    }catch(e){
      if(d.open&&root.contains(choose)){
        choose.value='';choose.disabled=permission.disabled=false
        errorAt(fail,e.name==='Error'?e.message:'Couldn’t read this picture here. Try a smaller JPEG.')
      }
    }finally{release();d.removeEventListener('close',release)}
  }
}
export const sheetFileControls=`<label class="check"><input type="checkbox" id="sheetPermission">I have permission to use this photo here.</label>
  <label>Photo of the whole sheet<input id="sheetFile" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" disabled></label>
  <p class="small">Use a flat rectangle with straight edges. Keep all four corners in view. The photo and your taps stay in this window.</p>`

function sheetSurface(canvas,src,zoom){
  const {w,h}=src
  canvas.width=w*3;canvas.height=h*3
  canvas.style.setProperty('--sheet-ratio',String(w/h))
  const ctx=canvas.getContext('2d')
  ctx.scale(3,3)
  if(zoom){
    ctx.fillStyle='#eeeae0';ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2);ctx.scale(3,3);ctx.translate(-zoom[0],-zoom[1])
  }
  ctx.drawImage(src.image,0,0,w,h)
  return ctx
}
function sheetPath(ctx,p,color,width,dash=[]){
  ctx.setLineDash(dash)
  ctx.beginPath()
  p.forEach(v=>ctx.lineTo(...v))
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  ctx.setLineDash([])
}
function sheetDot(ctx,p,r,fill){
  ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2)
  ctx.fillStyle=fill;ctx.fill()
  ctx.strokeStyle='#142c26';ctx.lineWidth=1.5;ctx.stroke()
}
export function sheetDraw(canvas,src,marks,guide=null){
  const ctx=sheetSurface(canvas,src)
  const corners=marks.slice(0,4)
  if(guide){
    const ribbon=[...sheetLine(corners,guide.low),...sheetLine(corners,guide.high).reverse()]
    ctx.beginPath();ribbon.forEach(v=>ctx.lineTo(...v))
    ctx.fillStyle='rgba(255,239,143,.65)';ctx.fill()
    const center=sheetLine(corners,guide.mark)
    sheetPath(ctx,center,'#fffefa',5)
    sheetPath(ctx,center,'#0b3935',2.5,[6,3])
  }
  if(corners.length>=2){
    const loop=corners.length===4?[...corners,corners[0]]:corners
    sheetPath(ctx,loop,'#193d35',3.4)
    sheetPath(ctx,loop,'#fffefa',1.4)
    sheetPath(ctx,corners.slice(0,2),'#fdfcf9',6)
    sheetPath(ctx,corners.slice(0,2),'#126b61',4)
  }
  corners.forEach(v=>sheetDot(ctx,v,3.3,'#fffefa'))
  if(marks.length===5)sheetDot(ctx,marks[4],5.1,'#ffbc36')
  return ctx
}
export const sheetMarkup=`<canvas id="sheetFrame" class="sheetFrame" tabindex="0" role="img" aria-label="Mark the picture"></canvas>`
export function markSheet(root,src,{edge,done,initial=[],learner=false}){
  const {w,h}=src
  const marks=[...initial],radii=Array(5).fill(288)
  const fixed=initial.length
  const prompts=['Tap a corner on the starting edge','Tap the other end of that edge',
    'Follow the outline to the next corner','Tap the last corner',
    learner?'Tap where you would put the line':'Tap where the line goes']
  let fine=-1,recheck=null,range=null,cursor=null,fineTap=null
  root.innerHTML=`<h3 tabindex="-1" id="placePrompt" role="status"></h3>
    <p class="small" id="placeHelp"></p>
    ${sheetMarkup}
    <div class="small" id="placeHint" role="status"></div>
    <div class="actions">
      ${btn(learner?'Check my mark':'This is the line','useSheet','primary')}
      ${btn('Check a close-up','fineSheet')}
      ${btn('Undo','undoSheet','link')}
      ${btn('Start again','clearSheet','link')}
    </div>
    <section id="confirmFine" hidden class="stack tight">
      <p class="small">Tap the exact spot again. Use the tighter check only if the detail is clear within the little circle.</p>
      ${btn('The detail is clear','useFine','primary')}${btn('Keep the earlier mark','cancelFine','link')}</section>
    ${panelError}
    <p class="small">Tap the picture or use the arrow keys and Enter. Hold Shift to move one pixel.</p>`
  const frame=$('#sheetFrame',root),head=$('#placePrompt',root)
  const action=s=>$('[data-act="'+s+'"]',root)
  const tell=$('#placeHint',root)
  function paint(){
    let ctx
    if(fine<0)ctx=sheetDraw(frame,src,marks)
    else {
      ctx=sheetSurface(frame,src,marks[fine])
      if(fineTap){
        ctx.beginPath();ctx.arc(...fineTap,1.5,0,2*Math.PI)
        ctx.strokeStyle='#172522';ctx.lineWidth=1.1;ctx.stroke()
        ctx.strokeStyle='#fffefa';ctx.lineWidth=.55;ctx.stroke()
      }
    }
    if(cursor){
      const size=fine<0?1:.45
      ctx.beginPath();ctx.arc(...cursor,8*size,0,2*Math.PI)
      ctx.lineWidth=3*size;ctx.strokeStyle='black';ctx.stroke()
      ctx.lineWidth=1.6*size;ctx.strokeStyle='white';ctx.stroke()
    }
  }
  function step(){
    cursor=null
    const full=marks.length===5,close=fine>=0
    const i=close?fine:marks.length
    head.textContent=close?'Closer look · '+(i===4?'your line':'corner '+(i+1)):
      full?'Check the marks':(i+1)+' of 5 · '+prompts[i]
    $('#placeHelp',root).textContent=close?prompts[i]+'.':
      (edge?'Start at '+edge+'. ':'')+(full?'Thick line · starting edge. Dot · your mark.':
      i<4?'Use a flat rectangle. Go around the outside in either direction.':'Choose a point on the flat surface, away from all four edges.')
    frame.setAttribute('aria-label',head.textContent+'. '+$('#placeHelp',root).textContent)
    action('useSheet').hidden=!full||close
    action('useSheet').disabled=!sheetQuestion(range)
    action('undoSheet').hidden=close||marks.length<=fixed
    action('clearSheet').hidden=close||marks.length<=fixed+1
    action('fineSheet').hidden=close||!recheck
    $('#confirmFine',root).hidden=!close
    action('useFine').disabled=!fineTap
    tell.textContent=close?'Three times closer. The picture still needs to show a single clear spot.':
      !full?'':!range?'Check the corner order and choose a point clearly inside.':
      !sheetQuestion(range)?'These marks leave too much room for error. Try a closer view with the whole rectangle in frame.':
      learner?'Your choice is still private. Check the dot before seeing the guide.':
      'Allowing for small slips, this puts the line '+sheetBand(range)+' of the way across.'
    paint()
  }
  function update(){
    recheck=null;range=null
    if(marks.length===5){
      range=sheetCheck(marks.slice(0,4),marks[4],radii)
      if(src.detail&&!fixed)recheck=sheetRetap(marks.slice(0,4),marks[4],radii,range)
    }
    step()
  }
  const valid=([x,y])=>x>=0&&x<w&&y>=0&&y<h
  function tap(p){
    if(!valid(p))return
    if(fine>=0){fineTap=p;step();return}
    if(marks.length===5)marks.pop()
    radii[marks.length]=288
    marks.push(p)
    update()
  }
  frame.onclick=e=>{
    const box=frame.getBoundingClientRect()
    if(!box.width||!box.height)return
    const p=[(e.clientX-box.left)/box.width*w,(e.clientY-box.top)/box.height*h]
    tap(p.map((x,i)=>Math.round(fine<0?Math.min((i?h:w)-1,x):marks[fine][i]+(x-(i?h:w)/2)/3)))
  }
  frame.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
    if(!Object.hasOwn(delta,e.key)&&e.key!=='Enter'&&e.key!==' ')return
    e.preventDefault()
    cursor??=fine>=0?[...marks[fine]]:[Math.floor(w/2),Math.floor(h/2)]
    if(e.key==='Enter'||e.key===' ')return tap(cursor)
    const p=cursor.map((x,i)=>x+delta[e.key][i]*((e.shiftKey||fine>=0)?1:5))
    if(valid(p)&&(fine<0||p.every((x,i)=>Math.abs(x-marks[fine][i])<(i?h:w)/6)))cursor=p
    frame.setAttribute('aria-label',head.textContent+'. Cursor '+cursor[0]+' across, '+cursor[1]+' down.')
    paint()
  }
  bind({
    useSheet:()=>{if(sheetQuestion(range))done({marks:[...marks],range})},
    undoSheet:()=>{marks.pop();update();frame.focus()},
    clearSheet:()=>{marks.length=fixed;update();frame.focus()},
    fineSheet:()=>{fine=recheck.i;fineTap=null;step();frame.focus()},
    cancelFine:()=>{fine=-1;step();frame.focus()},
    useFine:()=>{marks[fine]=fineTap;radii[fine]=150;fine=-1;update();frame.focus()}
  },root)
  update()
  head.focus({preventScroll:true})
}
