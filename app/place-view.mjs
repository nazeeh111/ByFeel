import {$,esc,btn,bind,errorAt,modal,panelError} from './ui.mjs'
import {foldDrill,pastryOrigin} from './fold-drill.mjs'
import {rulerGuide} from './place-ruler.mjs'
import {sheetCheck,sheetSide} from './sheet.mjs'
import {sheetBand,sheetQuestion,sheetRules,sheetSize,sheetNames,sheetDepth,sheetCue,sheetTarget} from './placement.mjs'
import {markSheet,sheetFileControls,sheetPicker,sheetMarkup,sheetDraw} from './sheet-canvas.mjs'

export const placeInput=`<div class="pair">
  <label>Depth between the two edges<input type="number" name="depth" inputmode="decimal" step=".1" min="0.2" max="300" required></label>
  <label>Unit<select name="depthUnit"><option value="cm">Centimeters</option><option value="in">Inches</option></select></label>
  </div><p class="small">Measure straight across the flat sheet from the starting edge to its opposite. Round to one decimal place.</p>`
export function readDepth(root){
  const n=Number($('[name=depth]',root).value)*10,unit=$('[name=depthUnit]',root).value
  const tenths=Math.round(n)
  if(Math.abs(tenths-n)>1e-6||!sheetDepth(tenths,unit)){
    errorAt($('.error',root),'Enter the distance across the sheet, from 0.5 to 300 cm or 0.2 to 118 inches, with up to one decimal.')
    return null
  }
  return {tenths,unit}
}
export function placeRecord(p){
  return `<section class="note stack tight">
    <h3>Where the line goes</h3><p>Measure from ${esc(p.edge)}. The original mark was about ${Math.round(p.mark/100)}% across${p.unit?' on a sheet '+p.tenths/10+' '+p.unit+' deep':''}.</p>
    <p>On a drawing ${sheetSize(p.scale)}, the maker chose ${p.answer}%.</p>
    <strong>${sheetNames[p.rule]}</strong>
    <p class="small">One recorded mark and one imagined change. Only use a flat rectangle. Check the other signs too.</p>
  </section>`
}
export function placeStep(d,html,actions={}){
  const root=$('.placeFlow',d)
  root.innerHTML=html+panelError
  bind(actions,root)
  const head=$('h3',root)
  if(head){head.tabIndex=-1;head.focus({preventScroll:true})}
  d.scrollTop=0
  return root
}
// One unanswered sheet. The second dashed line is drawn only
// where the maker points. The three competing rules stay out of view.
export function placeQuestion(d,range,after,other,back){
  const {scale}=sheetQuestion(range)
  const height=15000/scale
  const root=placeStep(d,`<h3>What if the sheet were ${sheetSize(scale)}?</h3>
    <p>Only the depth changes. Where would you put the line this time?</p>
    <svg class="depthSheet" viewBox="0 0 284 202" aria-hidden="true">
      <text x="68" y="16">Original</text><text x="213" y="16">Deeper</text>
      <rect x="9" y="32" width="118" height="${height}" rx="3"/>
      <rect x="154" y="32" width="118" height="150" rx="3"/>
      <path d="M9 32h118 M154 32h118" stroke="#10574f" stroke-width="6"/>
      <path d="M9 ${32+height*range.mark/10000}h118" stroke="#60351b" stroke-width="3" stroke-dasharray="5 3"/>
      <path id="newDepth" stroke="#60351b" stroke-width="3" stroke-dasharray="5 3"/>
    </svg>
    <label><span>From the top edge · <strong id="depthValue" role="status">Place a mark</strong></span>
      <input type="range" id="depthSlider" min="1" max="99" value="50" aria-label="Percent across the deeper sheet"></label>
    <p class="small">The first line is about ${Math.round(range.mark/100)}% across. Tap the deeper sheet or move the slider.</p>
    ${btn('Check this choice','checkDepth','primary')}
    ${btn('I rely on something else','otherDepth','plain')}
    ${btn('Back to the first line','backDepth','link')}`,{
    backDepth:back,otherDepth:other,checkDepth:()=>{
      if(chosen===null)return errorAt($('.error',root),'Mark the deeper sheet or move the slider first.')
      const matches=sheetRules(range,scale,chosen)
      if(matches.length===1)return after({scale,answer:chosen,rule:matches[0]})
      placeStep(d,`<h3>${matches.length?'More than one reason fits':'This line changed differently'}</h3>
        <p>On the deeper sheet you chose ${chosen}%. ${matches.length?'A proportion and a fixed gap are too close to tell apart here.':'That falls outside all three guesses about what you kept the same.'}</p>
        <p>Something else may matter, like how much filling there is. Keep that clue in words or check the two marks.</p>
        ${btn('Keep a different cue','otherDepth','primary')}
        ${btn('Check the drawing','againDepth')}
        ${btn('Back to the first line','backDepth','link')}`,
        {otherDepth:other,backDepth:back,againDepth:()=>placeQuestion(d,range,after,other,back)})
    }
  })
  const slider=$('#depthSlider',root),picture=$('.depthSheet',root)
  let chosen=null
  function mark(value){
    chosen=Math.max(1,Math.min(99,Math.round(value)))
    slider.value=chosen
    $('#depthValue',root).textContent=chosen+'%'
    $('#newDepth',root).setAttribute('d','M154 '+(32+chosen*1.5)+'h118')
    $('.error',root).hidden=true
  }
  slider.oninput=slider.onclick=()=>mark(+slider.value)
  picture.onclick=e=>{
    const p=picture.createSVGPoint();p.x=e.clientX;p.y=e.clientY
    const {x,y}=p.matrixTransform(picture.getScreenCTM().inverse())
    if(x>=148&&y>=29&&y<=185)mark((y-32)/1.5)
  }
}
// First silhouette from the left02 grid. The second is a mirrored,
// rescaled diagram based on right04. No photograph is embedded.
export function pastryPicture(first){
  const image=document.createElement('canvas')
  image.width=864;image.height=540
  const corners=first?pastryOrigin.corners:
    [[243,47],[45,24],[45,153],[250,148]]
  const ctx=image.getContext('2d')
  ctx.scale(3,3)
  ctx.fillStyle='#f2ede0';ctx.fillRect(0,0,288,180)
  ctx.save()
  ctx.beginPath();corners.forEach(pt=>ctx.lineTo(...pt));ctx.closePath()
  ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle='#ce8f4c';ctx.stroke()
  ctx.fillStyle='#f0c278';ctx.fill();ctx.clip()
  for(let i=0;i<180;i++){
    ctx.fillStyle=i%2?'#fff1c066':'#9a511e33'
    ctx.beginPath();ctx.arc((177*i+27)%283,(97*i+31)%179,.4+i%5*.16,0,2*Math.PI);ctx.fill()
  }
  ctx.restore()
  return {src:{w:288,h:180,detail:false,image},corners}
}
export function placeResult(d,src,trial,p,depth,again,extra='',actions={}){
  const target=sheetTarget(p,depth)
  const result=sheetSide(target,trial.range)
  const direction={nearer:'Your dot is nearer the starting edge',farther:'Your dot is farther from the starting edge',
    overlap:'These marks are too close to tell apart'}
  const note=result==='nearer'?'Try moving away from the green edge.':
    result==='farther'?'Try moving toward the green edge.':
    result==='overlap'?'A small change to the marks could change the answer. Use the other cues.':
    target?'The range is too wide for this size. Check the measurements.':'That margin might not fit. Check both depths and ask the maker.'
  const root=placeStep(d,`<h3>${direction[result]||'Keep this one open'}</h3>
    ${sheetMarkup}
    <p class="small">Thick green edge · start. Dot · your choice.${result?' Dashed line · estimate. Pale strip · range from the original marks.':''}</p>
    <p><strong>${note}</strong></p>
    <p>You marked about ${Math.round(trial.range.mark/100)}% across. ${result?'The guide is about '+Math.round(target.mark/100)+'% across. ':''}${esc(sheetCue(p))}</p>
    <details><summary>How sure is this?</summary>
      <p>Your range is ${sheetBand(trial.range)}. ${target?'The maker’s range here is '+sheetBand(target)+'. ':''}The drawing assumes your corners are exact. The words also allow for small slips in your taps. Wider mistakes, a curved edge, a lifted sheet or a wide-angle lens can fool the comparison.</p>
    </details>
    ${btn('Try again','againPlace','secondary')}${extra}`,{againPlace:again,...actions})
  const canvas=$('#sheetFrame',root)
  canvas.removeAttribute('tabindex')
  canvas.setAttribute('aria-label',direction[result]||'Your position on the sheet. No guide available.')
  sheetDraw(canvas,src,trial.marks,result?target:null)
}
export function tryLine(m){
  const p=m.place
  const d=modal('Find the line','<div class="placeFlow stack tight"></div>')
  function measureByHand(){
    const root=placeStep(d,`<h3>Use a ruler</h3>
      <p>${esc(m.action)} Start at ${esc(p.edge)}.</p>
      ${placeInput}
      <p class="small">Make your own mark first. Only this depth is needed. Nothing is saved.</p>
      ${btn('Show the distance','measureLine','primary')}
      ${btn('Use a photo instead','photoInstead','link')}`,{
      photoInstead:begin,
      measureLine:()=>{
        const size=readDepth(root)
        if(!size)return
        const guide=rulerGuide(p,size)
        if(!guide)return errorAt($('.error',root),'This margin may not fit, or the range is too wide. Check the depth and unit with the maker.')
        const measure=x=>(x/10).toFixed(1)+' '+size.unit
        placeStep(d,`<h3>About ${measure(guide.mark)} from ${esc(p.edge)}</h3>
          <p class="note">On your ${measure(size.tenths)} sheet, the mark could fall between ${measure(guide.low)} and ${measure(guide.high)}.</p>
          <p>${esc(sheetCue(p))} ${esc(m.adapt)}</p>
          <p class="small">The range allows for tap slips and rounding the measurements. The maker may still prefer a narrower range. Try one fold and check it.</p>
          ${btn('Try another size','newMeasure','secondary')}
          ${btn('Done','doneMeasure','primary')}`,{newMeasure:measureByHand,doneMeasure:()=>d.close()})
      }
    })
  }
  function begin(){
    const root=placeStep(d,`<h3>Where would you put the line?</h3>
      <p>${esc(m.action)} Start at ${esc(p.edge)}.</p>
      ${sheetFileControls}
      ${btn('Use a ruler instead','byHand','secondary')}`,{byHand:measureByHand})
    sheetPicker(root,d,src=>{
      let size=null
      function attempt(){
        markSheet(root,src,{learner:true,edge:p.edge,done:trial=>{
          placeResult(d,src,trial,p,size,attempt,btn('Choose another photo','otherSheet','link')+
            btn('Done','closeSheet','primary'),{otherSheet:begin,closeSheet:()=>d.close()})
        }})
        d.scrollTop=0
      }
      if(p.rule==='share')return attempt()
      placeStep(d,`<h3>How deep is your sheet?</h3>
        <p>One measurement will let us compare the pictures.</p>
        ${placeInput}
        ${btn('Mark my photo','myDepth','primary')}
        ${btn('Choose another photo','otherSheet','link')}`,{
        otherSheet:begin,myDepth:()=>{
          size=readDepth(root)
          if(!size)return
          const interval=sheetTarget(p,size)
          if(!interval||interval.high-interval.low>1800)
            return errorAt($('.error',root),'The original gap might not fit, or its range is too wide. Check the depth and unit. Try a larger sheet if needed.')
          attempt()
        }
      })
    })
  }
  begin()
}
export function pastryPractice(){
  const d=modal('A pastry fold','<div class="placeFlow stack tight"></div>')
  const {src,corners}=pastryPicture(true),dot=pastryOrigin.dot
  const range=sheetCheck(corners,dot)
  const tryBoth=()=>{d.close();foldDrill()}
  function begin(){
    const root=placeStep(d,`<h3>One fold, three ways to copy it</h3>
      <p>The dot marks a crease 8 cm from the top edge of a 20 cm sheet.</p>
      ${sheetMarkup}
      <p>What should stay the same on a deeper sheet?</p>
      ${btn('Try a deeper sheet','deeper','primary')}
      ${btn('Test two makers from memory','duoFolds','plain')}
      <p class="small">Illustration based on a photographed grid. The fold is an example.</p>`,{deeper:ask,duoFolds:tryBoth})
    const canvas=$('#sheetFrame',root)
    canvas.removeAttribute('tabindex')
    canvas.setAttribute('aria-label','Crease about 40% of the way from the green edge.')
    sheetDraw(canvas,src,[...corners,dot],range)
  }
  const missing=()=>placeStep(d,`<h3>Keep the reason in words</h3>
    <p>If the amount of filling sets the fold, a line based on size alone may be wrong. In your own lesson you can keep what you look for instead.</p>
    ${btn('Try another mark','backDepth','primary')}`,{backDepth:ask})
  function ask(){
    placeQuestion(d,range,choice=>{
      const p={...range,...choice,edge:'the green edge',...(choice.rule==='share'?{}:{tenths:200,unit:'cm'})}
      const depth={tenths:300,unit:'cm'}
      const blank=pastryPicture(false)
      function attempt(){
        const root=$('.placeFlow',d)
        markSheet(root,blank.src,{initial:blank.corners,edge:'the green edge',learner:true,done:trial=>{
          placeResult(d,blank.src,trial,p,depth,attempt,
            btn('Try another rule','changeRecipe','link')+btn('Test two makers','duoFolds','secondary')+btn('Done','closeSheet','primary'),
            {changeRecipe:ask,duoFolds:tryBoth,closeSheet:()=>d.close()})
        }})
        root.insertAdjacentHTML('afterbegin','<p class="note">A different camera and a 30 cm sheet. Where will the crease go?</p>')
        d.scrollTop=0
      }
      placeStep(d,`<h3>${sheetNames[p.rule]}</h3>
        <p>On the 40 cm sheet, you put the line ${p.answer}% across. This is the one idea of the three that fits both marks.</p>
        <p>The first fold leaves 8 cm at the start and 12 cm at the other end. Would you use the same idea in another kitchen?</p>
        ${btn('Try it at another angle','newAngle','primary')}
        ${btn('Change my answer','differentAnswer','link')}`,{newAngle:attempt,differentAnswer:ask})
    },missing,begin)
  }
  begin()
}
