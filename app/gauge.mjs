import {$,$$,btn,bind,num,esc,modal,panelError,errorAt} from './ui.mjs'
import {sampleMethod,judgmentNames,readings} from './book.mjs'
import {widthPair,askSpread} from './model.mjs'
import {readDrop} from './measure.mjs'

export function measure(title,teaching,submit) {
  let timer,url,alive=true
  const d=modal(title,`<form id="gauge" class="stack">
    <p>${sampleMethod}</p>
    <div class="row sheet">
      <span id="clockValue" role="timer">0:20</span>${btn('Start 20 seconds','timer','secondary','timer')}
      <span id="timeDone" role="status"></span>
    </div>
    <details id="photo">
      <summary>Measure from a photo</summary>
      <div class="stack tight">
        <p>Photograph the plate from directly above with a ruler flat beside the drop. Keep people out of frame. The photo stays here and is discarded when you close this step.</p>
        <label>Overhead photo<input type="file" id="dropPhoto" accept="image/*"></label>
        <div id="photoStep" class="stack tight" hidden>
          <p id="markHint" role="status"></p>
          <canvas class="measure" id="photoCanvas" aria-label="Photo with ruler and sample markings. You can enter the widths below instead."></canvas>
          ${btn('Clear marks','reset','secondary')}
        </div>
        <p id="photoError" class="error" role="alert" hidden></p>
      </div>
    </details>
    <div class="pair">${num('a','Width in mm',10,110,.5)}${num('b','Across it in mm',10,110,.5)}</div>
    <p class="small">Read both widths at the same time. If you used a photo, check the outline and correct either number.</p>
    ${teaching?`<fieldset><legend>Would you keep this texture?</legend>
      ${judgmentNames.map((v,i)=>`<label class="check"><input type="radio" name="y" value="${i-1}" required>${v}</label>`).join('')}</fieldset>`:''}
    ${panelError}<button type="submit" class="primary">Use these widths</button>
  </form>`,()=>{alive=false;clearInterval(timer);if(url)URL.revokeObjectURL(url)})
  const form=$('#gauge')
  const canvas=$('#photoCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  const hint=$('#markHint'),photoError=$('#photoError')
  let imageData,marks=[],result=null
  function clearPhoto(){
    photoError.hidden=true
    marks=[];result=null
    if(imageData)ctx.putImageData(imageData,0,0)
    hint.textContent='Tap a tick on the ruler. You will mark another 50 mm away.'
    form.elements.a.value='';form.elements.b.value=''
  }
  bind({
    timer:b=>{
      clearInterval(timer)
      const deadline=Date.now()+20000
      $('#timeDone').textContent=''
      b.textContent='Restart timer'
      function tick(){
        if(!alive||!d.open)return clearInterval(timer)
        const left=Math.max(0,Math.ceil((deadline-Date.now())/1000))
        $('#clockValue').textContent='0:'+String(left).padStart(2,'0')
        if(!left){clearInterval(timer);$('#timeDone').textContent='Measure now'}
      }
      timer=setInterval(tick,200);tick()
    },
    reset:clearPhoto
  },d)
  $('#dropPhoto').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    if(url)URL.revokeObjectURL(url)
    const img=new Image(),mine=URL.createObjectURL(file)
    img.src=url=mine
    $('#photoStep').hidden=true
    imageData=null;clearPhoto()
    try {
      if(file.size>24000000)throw Error()
      await img.decode()
      if(!alive||mine!==url)return
      const ratio=Math.min(1,1080/Math.max(img.naturalWidth,img.naturalHeight))
      canvas.width=Math.round(img.naturalWidth*ratio);canvas.height=Math.round(img.naturalHeight*ratio)
      ctx.drawImage(img,0,0,canvas.width,canvas.height)
      imageData=ctx.getImageData(0,0,canvas.width,canvas.height)
      $('#photoStep').hidden=false
    } catch {
      if(alive&&mine===url)errorAt(photoError,'Choose a smaller, supported photo or use a ruler.')
    }
  }
  canvas.onclick=e=>{
    if(!imageData||marks.length>=3)return
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)*canvas.width/rect.width,y=(e.clientY-rect.top)*canvas.height/rect.height
    marks.push({x,y})
    if(marks.length===1)hint.textContent='Tap another ruler tick exactly 50 mm from the first.'
    if(marks.length===2)hint.textContent='Tap the center of the yogurt.'
    if(marks.length===3){
      try{
        result=readDrop(imageData.data,canvas.width,canvas.height,marks)
        form.elements.a.value=result.widths[0];form.elements.b.value=result.widths[1]
        hint.textContent='Does the outline follow the drop? Check both widths below.'
      }catch(err){
        hint.textContent='Clear the marks to try again.'
        errorAt(photoError,err.message)
      }
    }
    const s=canvas.width/Math.max(rect.width,1)
    ctx.lineWidth=2*s;ctx.strokeStyle='#d23e16';ctx.fillStyle='#ffe275'
    for(const m of marks){
      ctx.beginPath();ctx.arc(m.x,m.y,5*s,0,2*Math.PI);ctx.fill();ctx.stroke()
    }
    for(const line of [marks.slice(0,2),result?.outline??[]]){
      if(line.length<2)continue
      ctx.beginPath()
      for(const point of line)ctx.lineTo(point.x,point.y)
      ctx.closePath();ctx.stroke()
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const a=+form.elements.a.value,b=+form.elements.b.value
    try{
      widthPair(a,b)
      const value=teaching?{a,b,y:+form.elements.y.value}:{a,b}
      d.close();submit(value)
    }catch(err){errorAt($('.error[role=alert]:not(#photoError)',form),err.message)}
  }
}

export function samplesTable(lesson,remove=false){
  if(!lesson.samples.length)return ''
  return `<table><thead><tr><th>Spread</th><th>Maker’s judgment</th>${remove?'<th>Edit</th>':''}</tr></thead><tbody>
    ${readings(lesson).map(({x,y},i)=>`<tr><td>${x} mm</td><td>${judgmentNames[y+1]}</td>${remove?`<td><button type="button" class="plain" data-remove="${i}" aria-label="Remove sample ${i+1}">Remove</button></td>`:''}</tr>`).join('')}</tbody></table>`
}
export function sampleEditor(root,lesson,changed=()=>{}) {
  const q=askSpread(readings(lesson))
  const hint={
    anchor:'Measure a spoonful the maker would happily serve. Ask them to judge it before they see the number.',
    conflict:'The same or a smaller spread was judged thinner. Check the measurements or ask what else mattered. Guidance is paused until the conflict is resolved.',
    ask:`A spoonful near ${q.x} mm would tell us more. If you have one, let the maker judge it first. Record what it actually measures.`,
    enough:'You can keep these examples now. The learner will still check the maker’s sign.'
  }[q.status]
  root.innerHTML=`<div class="stack tight"><h3>Learn the stopping point</h3>
    <p class="small">Optional for plain yogurt. A wider drop suggests a looser sauce under the same conditions. A new plate or temperature can change it.</p>
    ${samplesTable(lesson,true)}
    <p class="${q.status==='conflict'?'error':'note'}" role="status">${esc(hint)}</p>
    ${lesson.samples.length<5?btn('Test a spoonful','test','secondary','plus'):''}
    <details><summary>Why ask for another sample?</summary>
    <p>Several different stopping rules might fit the examples so far. BY FEEL looks for a nearby width where another answer could reduce mistakes. A suggested width is a question. Only the maker’s actual examples become targets.</p></details></div>`
  const refresh=()=>{changed();sampleEditor(root,lesson,changed)}
  bind({test:()=>measure('A spoonful to remember',true,s=>{lesson.samples.push(s);refresh()})},root)
  $$('[data-remove]',root).forEach(b=>b.onclick=()=>{lesson.samples.splice(+b.dataset.remove,1);refresh()})
}
