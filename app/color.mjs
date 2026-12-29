import {$,esc,btn,bind,modal,panelError,errorAt} from './ui.mjs'
import {tint,readShade,compareShade} from './shade.mjs'
import {seek} from './signals.mjs'
import {canvasXY} from './trace.mjs'

export function shadeChip(s,label){
  const rgb=tint(s)
  const names=['deep','dark','mid-tone','light','pale']
  const light=names[Math.min(4,Math.floor(Math.sqrt(s[4])*5))]
  const warm=rgb[0]-rgb[2]>27?'warm':rgb[2]-rgb[0]>27?'cool':'neutral'
  return `<div class="colorSample"><span class="swatch" style="background-color:rgb(${rgb.join(',')})" aria-hidden="true"></span>
    <div>${esc(label)}<small>${light}, ${warm}</small></div></div>`
}
export function showPalette(m){
  if(!m.shade)return ''
  return `<div class="actions">${m.priorShade?shadeChip(m.priorShade,'Before'):''}${shadeChip(m.shade,'At the change')}</div>`
}
function colorPhoto({title,source=null,done=null,target=null}) {
  let url='',alive=true,serial=0
  const ctrl=new AbortController()
  const d=modal(title,`<div class="stack">
    <p>Choose one small area of the food or material. Then mark a matte white reference beside it, like a white plate in the same light.</p>
    ${source?'':`<label>Choose a photo you have permission to use<input type="file" id="shadeFile" accept="image/*"></label>`}
    <div class="stack tight" id="colorMark" hidden>
      <p id="shadeHint" role="status"></p>
      <canvas id="shadeFrame" class="trackFrame" tabindex="0" aria-label="Sample a spot. Use arrows and Enter, or tap."></canvas>
      <p class="small">Tap a spot or move with arrow keys and press Enter. Avoid shadows, glare and edges.</p>
      <div id="palette" class="stack tight" aria-live="polite"></div>
      <div class="actions">${done?btn('Use sample','acceptShade','primary'):''}${btn('Clear marks','clearColor')}</div>
    </div>
    ${panelError}
    <p class="small">Cameras and lighting can change the result. Color cannot establish doneness or food safety. This check keeps only six numbers when you save a sample.</p>
  </div>`,()=>{
    alive=false;ctrl.abort()
    if(url)URL.revokeObjectURL(url)
    if(source?.video?.isConnected)source.video.currentTime=source.returnTo
  })
  const holder=$('#colorMark',d),err=$('.error',d)
  const canvas=$('#shadeFrame',d),ctx=canvas.getContext('2d',{willReadFrequently:true})
  const message=$('#shadeHint',d),palette=$('#palette',d),accept=$('[data-act=acceptShade]',d)
  let clean=null,cursor=[0,0],points=[],sample=null
  function draw(){
    ctx.putImageData(clean,0,0)
    const r=Math.max(3,Math.round(Math.min(canvas.width,canvas.height)*.045))
    const scale=Math.max(canvas.width/380,.6)
    for(const [i,p] of points.entries()){
      ctx.beginPath();ctx.arc(p.x,p.y,i?r*.5:r,0,Math.PI*2)
      ctx.strokeStyle='#fff';ctx.lineWidth=scale*5;ctx.stroke()
      ctx.strokeStyle=i?'#10483b':'#a14624';ctx.lineWidth=scale*2.5;ctx.stroke()
    }
    if(points.length<2){
      ctx.beginPath()
      ctx.arc(cursor[0],cursor[1],scale*5,0,Math.PI*2)
      ctx.fillStyle='#ffd166';ctx.fill()
      ctx.strokeStyle='#232c29';ctx.lineWidth=scale*1.6;ctx.stroke()
    }
    if(accept)accept.disabled=!sample
  }
  function reset(){
    cursor=[Math.round(canvas.width/2),Math.round(canvas.height/2)]
    message.textContent='First, mark the spot you care about.'
    err.hidden=true;palette.replaceChildren()
    points=[];sample=null
    draw()
  }
  function load(image,w,h){
    if(!alive)return
    if(Math.min(w,h)<96)throw Error('Try a larger picture.')
    const factor=Math.min(1,960/Math.max(w,h))
    canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    clean=ctx.getImageData(0,0,canvas.width,canvas.height)
    holder.hidden=false;reset()
  }
  function point(x,y){
    if(points.length>=2)return
    points.push({x,y})
    if(points.length===1){message.textContent='Now mark the white reference beside it.'}
    if(points.length===2){
      try {
        sample=readShade(clean.data,canvas.width,canvas.height,points[0],points[1])
        message.textContent='Check that both circles are in the right places.'
        if(!target)palette.innerHTML=shadeChip(sample,'Your sample')
        else{
          const v=compareShade(target.shade,sample,target.priorShade)
          palette.innerHTML=`<div class="actions">${shadeChip(target.shade,'Maker')}${shadeChip(sample,'Yours')}</div>
            <p class="note">${esc(v.text)}</p><p>${esc(target.cue)}</p>`
        }
      }catch(e){
        message.textContent='Clear the marks and try again.'
        errorAt(err,e.message)
      }
    }
    draw()
  }
  canvas.onclick=e=>{
    const [x,y]=canvasXY(canvas,e)
    point(x*canvas.width,y*canvas.height)
  }
  canvas.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();return point(...cursor)}
    const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}
    if(!Object.hasOwn(keys,e.key))return
    e.preventDefault()
    cursor=cursor.map((v,k)=>Math.max(0,Math.min((k?canvas.height:canvas.width)-1,v+keys[e.key][k]*(e.shiftKey?1:Math.ceil(canvas.width/45)))))
    draw()
  }
  if(source){
    const video=source.video
    video.pause()
    source.returnTo=video.currentTime
    seek(video,source.at,ctrl.signal).then(()=>{
      if(alive)load(video,video.videoWidth,video.videoHeight)
    }).catch(()=>{if(alive)errorAt(err,'Choose a different frame or use a photo.')})
  } else {
    $('#shadeFile',d).onchange=async e=>{
      const f=e.target.files[0]
      if(!f)return
      const id=++serial
      if(url)URL.revokeObjectURL(url)
      holder.hidden=true;err.hidden=true
      try{
        if(f.size>24000000||!/^image\/(png|jpe?g|webp|avif|heif|heic)$/i.test(f.type))throw Error()
        const img=new Image()
        img.src=url=URL.createObjectURL(f)
        await img.decode()
        if(alive&&id===serial)load(img,img.naturalWidth,img.naturalHeight)
      }catch{if(alive&&id===serial)errorAt(err,'Choose a supported photo under 24 MB.')}
    }
  }
  bind({acceptShade:()=>{if(!sample||!done)return;d.close();done(sample)},clearColor:reset},d)
}

export function editColor(root,m,clip=null,changed=()=>{}){
  function update(){
    const current=clip?.()
    root.innerHTML=`<div class="stack tight">
      <p class="small">Compare a shade on another day. Each picture needs a white reference beside the material. The photo stays out of the lesson.</p>
      ${showPalette(m)}
      <div class="actions">
        ${current?btn(m.shade?'Resample this frame':'Use this frame','current','secondary','film'):''}
        ${btn(m.shade?'Replace from a photo':'Use a photo','image')}
      </div>
      ${m.shade?`<div class="actions">
        ${current?.near!=null?btn('Sample the earlier frame','priorClip','plain'):''}
        ${btn('Earlier shade from photo','prior','plain')}
        ${btn('Remove colors','resetShade','link')}
      </div>`:''}
    </div>`
    const sample=(key,source)=>colorPhoto({title:key==='shade'?'The maker’s shade':'An earlier shade',source,done:s=>{
      if(key==='shade')delete m.priorShade
      m[key]=s;changed();update()
    }})
    bind({
      current:()=>sample('shade',clip()),image:()=>sample('shade',null),
      prior:()=>sample('priorShade',null),priorClip:()=>sample('priorShade',{...clip(),at:clip().near}),
      resetShade:()=>{delete m.shade;delete m.priorShade;changed();update()}
    },root)
  }
  update()
}
export function tryColor(m){colorPhoto({title:'Compare a color',target:m})}

export const toastExample={title:'My morning toast',by:'',kind:'open',example:true,instruction:'Match the shade near the middle of the slice.',
  samples:[],moments:[{at:null,near:null,reason:'manual',sense:'sight',cue:'The middle is a warm brown, with some paler flecks left between the darker spots.',
    action:'Compare another patch near the edge before deciding.',early:'The center looks almost the same as the bread you started with.',
    late:'The dark patches begin to join up.',change:'wait',adapt:'Match under even light. If the bread itself is darker, the shade alone can mislead.',
    stills:[],priorShade:[.591,.365,.183,.303,.401,.490],shade:[.348,.115,.036,.102,.157,.246]}]}
