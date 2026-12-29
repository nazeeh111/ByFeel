import {$,btn,bind,panelError,errorAt} from './ui.mjs'
import {checkedGlass,rawCapacity} from './glass.mjs'
import {proposeLines} from './find-line.mjs'
import {seek} from './signals.mjs'
import {cm} from './glass-view.mjs'

function glassNumber(id,label,lo,hi,example='',required=false,units='cm'){
  return `<label>${label} (${units})<input type="number" name="${id}" inputmode="decimal" min="${lo}" max="${hi}" step="${units==='cm'?.1:1}" placeholder="${example}" ${required?'required':''}></label>`
}

export function glassFields(marked,take){
  return `<div class="stack tight">
    <p>Use a round glass with straight sides and a flat inside bottom. A simple taper is fine. Use cool water to test it.</p>
    <p class="small">Measure inside in centimetres. No ice, foam, curved bowls or stems. Photos alone can’t tell us the scale.</p></div>
    <div class="glassNumbers">
      ${glassNumber('inside','Inside height',4.5,22.5,'e.g. 10',true)}
      ${glassNumber('base','Width across base',2.8,14.5,'e.g. 6.2',true)}
    </div>
    <details><summary>Wider or narrower at the rim?</summary>
      ${glassNumber('rim','Width across rim',2.8,14.5,'Leave blank for straight sides')}
    </details>
    <div class="glassNumbers">
      ${glassNumber('first','Starting level',0,21,'0 if empty',true)}
      ${marked?glassNumber('finish','Stopping level',.5,21.9,'e.g. 6',true):''}
    </div>
    <details id="glassPhoto"><summary>Mark levels on ${take?'the video or ':''}a photo</summary>
      <div class="stack tight">
        <p class="small">Enter the inside height first. Use a straight-on side view. Mark the center of the rim, the center of the inside bottom and the ${marked?'final':'starting'} liquid line. ${marked?'Enter the starting level separately.':''} The image stays out of the lesson.</p>
        ${take?btn('Use selected frame','readFrame','secondary','film'):''}
        <label>Or choose a photo you may use<input type="file" id="glassFile" accept="image/jpeg,image/png,image/webp,image/heic"></label>
        <div id="glassMark" class="stack tight" hidden>
          <p id="glassNote" role="status"></p>
          <canvas class="glassTrace" id="glassPhotoView" tabindex="0" aria-label="Mark a horizontal level. Use up or down and press Enter."></canvas>
          <p class="small">Tap the middle of each line. Or move with the arrow keys and press Enter. Hold Shift for larger steps.</p>
          <div id="lineChoices" class="stack tight" hidden></div>
          <div class="actions">${btn('Undo mark','unmark','plain')}${btn('Clear photo','clearPhoto','plain')}</div>
        </div><p id="markError" role="alert" class="error" hidden></p></div>
    </details>
    <details><summary>Check the volume with water</summary>
      <div class="stack tight"><p class="small">Optional. In an empty glass, measure how much cool water it takes to reach a line partway up the side. This corrects the scale. The wall shape still matters.</p>
        <div class="glassNumbers">${glassNumber('knownY','Test water level',1,22,'e.g. 6')}
        ${glassNumber('knownV','Water added',5,3400,'e.g. 190',false,'mL')}</div>
      </div></details>
    ${panelError}`
}
export function readGlass(f,marked) {
  const mm=name=>{
    const el=f.elements.namedItem(name)
    if(!el||el.value===''||!Number.isFinite(+el.value))throw Error('Enter the measurements first. Use zero for an empty start.')
    return Math.round(+el.value*10)
  }
  const h=mm('inside'),b=mm('base'),t=f.elements.rim.value?mm('rim'):b,start=mm('first')
  const g=checkedGlass({h,b,t,start,...(marked?{stop:mm('finish')}:{})},marked)
  if(f.elements.knownY.value!==''||f.elements.knownV.value!==''){
    const check=f.elements.knownY.closest('details')
    check.open=true
    if(!f.elements.knownY.value||!f.elements.knownV.value)throw Error('For the water check, enter both the test level and the amount of water.')
    const y=mm('knownY')
    if(y>=h||y<h*.2)throw Error('For the water check, use a line at least a fifth of the way up and below the rim.')
    const factor=+f.elements.knownV.value/rawCapacity(g,y)
    if(factor<.7||factor>1.3)throw Error('The water check and shape differ by over 30%. Recheck the inside widths, height and amount. This glass may need a different model.')
    g.ml=Math.round(rawCapacity(g)*factor)
  }
  return checkedGlass(g,marked)
}
export function measureLine(h,top,bottom,y){
  if(![h,top,bottom,y].every(Number.isFinite)||bottom-top<40||y<top||y>bottom||h<45||h>225)
    throw Error('Show the full glass upright. Mark the rim and inside bottom far enough apart, then the liquid level in between.')
  return Math.round(h*(bottom-y)/(bottom-top))
}
export function frameMarkers(f,marked,take,signal){
  const holder=$('#glassMark',f),file=$('#glassFile',f),canvas=$('#glassPhotoView',f)
  const note=$('#glassNote',f),error=$('#markError',f)
  const ctx=canvas.getContext('2d')
  const copy=document.createElement('canvas')
  const choices=$('#lineChoices',f)
  let marks=[],xs=[],cursor=0,cx=0,serial=0,url='',guide=null,guesses=[]
  let lastAuto=''
  const active=()=>f.isConnected&&!signal.aborted
  const release=()=>{if(url)URL.revokeObjectURL(url);url=''}
  const reset=()=>{
    serial++;release();holder.hidden=true;error.hidden=true;guide=null
    marks=[];xs=[];guesses=[];cursor=0;choices.replaceChildren();choices.hidden=true;canvas.width=copy.width=1;canvas.height=copy.height=1
  }
  signal.addEventListener('abort',reset,{once:true})
  function render(){
    ctx.drawImage(copy,0,0)
    function draw(y,color,dotted){
      ctx.lineWidth=Math.max(2,canvas.width/250);ctx.setLineDash(dotted?[6,6]:[])
      ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke()
    }
    marks.forEach((y,i)=>draw(y,i===2?'#f3ad48':'white',false))
    if(marks.length<3){
      draw(cursor,'#9fefd4',true)
      ctx.setLineDash([]);ctx.strokeStyle='#242e24';ctx.fillStyle='#fff'
      ctx.beginPath();ctx.arc(cx,cursor,Math.max(3,canvas.width/65),0,Math.PI*2);ctx.fill();ctx.stroke()
    }
    for(let i=0;i<guesses.length;i++){
      const y=guesses[i],sz=Math.max(12,Math.round(canvas.width*.057))
      draw(y,'#ffcb64',false)
      ctx.fillStyle='#172a26';ctx.fillRect(0,Math.max(0,y-sz/2),sz,sz)
      ctx.font='bold '+Math.round(sz*.75)+'px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText(String(i+1),sz/2,Math.max(sz/2,y))
    }
    if(guide!==null&&marks.length>=2)draw(guide,'#25ffcf',false)
    note.textContent=['Mark the center of the inside rim.','Mark the center of the inside bottom.','Mark the '+(marked?'stopping':'starting')+' level.','Check the line against the glass.'][marks.length]
  }
  const offer=()=>{
    choices.hidden=marks.length!==2;choices.replaceChildren()
    if(choices.hidden)return
    choices.innerHTML=btn('Suggest a liquid line','suggestLine','secondary')+
      '<p class="small">Optional and experimental. The lines can be wrong. You can always tap the right place yourself.</p>'
    bind({suggestLine:()=>{
      if(!active())return
      let lines=[]
      try{
        const w=copy.width,h=copy.height
        const pixels=copy.getContext('2d').getImageData(0,0,w,h)
        const prediction=proposeLines(pixels.data,w,h,{xTop:xs[0],xBottom:xs[1],top:marks[0],bottom:marks[1]})
        lines=prediction.offered.map(s=>marks[0]+(marks[1]-marks[0])*s.row).sort((a,b)=>a-b)
      }catch{}
      guesses=lines
      render()
      choices.innerHTML=lines.length?
        `<p role="status">Check the numbered lines, or tap the actual surface. Ignore reflections and foam.</p>
          <div class="actions">${lines.map((y,i)=>btn('Use line '+(i+1),'level'+i)).join('')}</div>`:
        '<p role="status">No clear line found. Mark it by hand or enter the height.</p>'
      bind(Object.fromEntries(lines.map((y,i)=>['level'+i,()=>mark(y)])),choices)
    }},choices)
  }
  const update=()=>{
    error.hidden=true
    if(marks.length!==3)return
    try{
      const h=+f.elements.inside.value*10
      const mm=measureLine(h,...marks)
      lastAuto=String(mm/10)
      f.elements[marked?'finish':'first'].value=lastAuto
      note.textContent='Marked at '+cm(mm)+' from the bottom. Check the number before continuing.'
    }catch(e){marks.pop();xs.pop();render();offer();errorAt(error,e.message)}
  }
  const mark=y=>{
    if(marks.length>=3)return
    guesses=[];cursor=y;marks.push(y);xs.push(cx);render();offer();update()
  }
  f.elements.inside.addEventListener('input',update)
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect()
    cx=Math.max(0,Math.min(canvas.width,(e.clientX-rect.left)*canvas.width/rect.width))
    mark(Math.max(0,Math.min(canvas.height,(e.clientY-rect.top)*canvas.height/rect.height)))
  }
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return
    e.preventDefault()
    if(['Enter',' '].includes(e.key))return mark(cursor)
    const step=e.shiftKey?10:1
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')cx=Math.min(canvas.width,Math.max(0,cx+(e.key==='ArrowLeft'?-1:1)*step))
    else cursor=Math.min(canvas.height,Math.max(0,cursor+(e.key==='ArrowUp'?-1:1)*step))
    render()
  }
  function preview(src,w,h){
    if(!active())return
    if(!w||!h||w*h>55000000)throw Error('Use a smaller image.')
    const scale=Math.min(1,900/Math.max(w,h))
    canvas.width=copy.width=Math.round(w*scale)
    canvas.height=copy.height=Math.round(h*scale)
    copy.getContext('2d').drawImage(src,0,0,copy.width,copy.height)
    cx=copy.width/2;cursor=copy.height/2;marks=[];xs=[];holder.hidden=false;render();offer()
  }
  file.onchange=async()=>{
    reset()
    const input=file.files[0]
    if(!input)return
    const generation=serial
    try{
      if(input.size>24000000||!/^image\/(jpeg|png|webp|hei[cf])$/i.test(input.type))throw Error()
      const photo=new Image()
      photo.src=url=URL.createObjectURL(input)
      await photo.decode()
      if(generation===serial)preview(photo,photo.naturalWidth,photo.naturalHeight)
    }catch{if(active()&&generation===serial)errorAt(error,'Use a smaller JPEG or PNG side view, or enter the levels by hand.')}
    finally{if(generation===serial)release()}
  }
  bind({
    unmark:()=>{
      if(marks.length===3){
        const el=f.elements[marked?'finish':'first']
        if(el.value===lastAuto)el.value=''
      }
      marks.pop();xs.pop();guesses=[];guide=null;error.hidden=true;render();offer()
    },
    clearPhoto:()=>{reset();file.value=''},
    readFrame:async()=>{
      reset();file.value=''
      const generation=serial
      try{
        const {video,at}=take
        video.pause()
        await seek(video,at,signal)
        if(generation===serial)preview(video,video.videoWidth,video.videoHeight)
      }catch{if(active()&&generation===serial)errorAt(error,'Could not read that frame. Use a photo or a ruler.')}
    }
  },f)
  return {overlay:(height,delta)=>{
    if(marks.length<2||holder.hidden)return null
    const [a,b]=marks
    if(b-a<40)return null
    guesses=[];guide=b-delta*(b-a)/height
    render()
    // A copy is needed only for the result in this dialog.
    const v=document.createElement('canvas')
    v.className='glassTrace';v.width=canvas.width;v.height=canvas.height
    v.setAttribute('role','img');v.setAttribute('aria-label','Proposed line at '+cm(delta)+' from the bottom')
    v.getContext('2d').drawImage(canvas,0,0)
    return v
  },reset}
}
