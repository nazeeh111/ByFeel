import {$,esc,btn,modal,bind,panelError,errorAt} from './ui.mjs'
import {sheetCheck,sheetFraction,sheetLine} from './sheet.mjs'
import {sheetCue} from './placement.mjs'
import {foldUnits,foldSheet,foldPlan,separatesFolds,readFolds} from './fold-test.mjs'

export const pastryOrigin={corners:[[91,28],[216,26],[191,156],[73,110]],dot:[131,67]}
const practicePaper=[[42,14],[230,29],[259,174],[26,154]]
const foldNames={share:'the same proportion',start:'the same starting margin',end:'the same margin on the other side'}
const foldText=(n,unit)=>(n/10).toFixed(n%10?1:0)+' '+unit
function foldExamples(){
  const data={v:1,edge:'the top edge',scale:200,...sheetCheck(pastryOrigin.corners,pastryOrigin.dot)}
  return [
    {name:'Mira',place:{...data,rule:'start',answer:20,unit:'cm',tenths:200}},
    {name:'Sam',place:{...data,rule:'share',answer:40}}
  ]
}
export function foldSources(lessons){
  return lessons.filter(l=>!l.example).flatMap(l=>l.moments.flatMap((m,i)=>m.place?[{
    id:l.id,name:l.by||l.title,instruction:l.instruction,action:m.action,
    label:(l.by?l.by+' · ':'')+l.title+' · '+(i+1),place:m.place
  }]:[]))
}
function newFoldOrder(){
  return crypto.getRandomValues(new Uint8Array(1))[0]&1?[1,0]:[0,1]
}
function anotherPlan(places,unit,cap,used){
  const [min,,usual]=foldUnits(unit)
  const options=[]
  for(let d=min;d<=cap;d++){
    if(used.has(d))continue
    const sheet=foldSheet(places,d*10,unit)
    if(sheet)options.push(sheet)
  }
  const cost=a=>Math.abs(a.n-10*usual)
  for(const a of [...options].sort((x,y)=>cost(x)-cost(y)||x.n-y.n))
    for(const b of options)if(separatesFolds(places,a,b))return [a,b]
  return null
}
// Keep the camera unfamiliar while both people face the same diagram.
// The range control presents the same ruler in a nonvisual form.
function foldPicker(root,sheet,submit){
  const slider=$('#foldRuler',root),art=$('.foldPaper',root),marker=$('#foldLine',root)
  let x=null
  function select(t){
    x=Math.min(sheet.n-1,Math.max(1,Math.round(t)))
    slider.value=x
    const [a,b]=sheetLine(practicePaper,x*10000/sheet.n)
    const path='M'+a.join(' ')+' L'+b.join(' ')
    marker.setAttribute('d',path)
    const desc=foldText(x,sheet.unit)+' from the starting edge'
    slider.setAttribute('aria-valuetext',desc)
    $('#foldReading',root).textContent=desc
    $('.error',root).hidden=true
  }
  art.onclick=e=>{
    const p=art.createSVGPoint()
    p.x=e.clientX;p.y=e.clientY
    const {x,y}=p.matrixTransform(art.getScreenCTM().inverse())
    const dot=[x,y]
    const f=sheetFraction(practicePaper,dot)
    const [a,b,d,c]=practicePaper
    const g=sheetFraction([a,c,d,b],dot)
    if(f>=0&&f<=1&&g>=0&&g<=1)select(f*sheet.n)
  }
  slider.oninput=slider.onclick=()=>select(+slider.value)
  bind({commitFold:()=>{
    if(x===null)return errorAt($('.error',root),'Tap the sheet or move the slider first.')
    submit(x)
  }},root)
}
export function foldDrill(lessons=[],memory=false){
  const sources=foldSources(lessons)
  let pair=foldExamples(),example=true,unit='cm',cap=80
  const d=modal('Two makers','<div class="stack tight foldSession"></div>')
  const root=$('.foldSession',d)
  let plan,answers,turns,paper
  const used=new Set()
  function show(body,actions={}){
    root.innerHTML=body+panelError
    bind(actions,root)
    const h=$('h3',root);h.tabIndex=-1;h.focus({preventScroll:true})
    d.scrollTop=0
  }
  const choose=()=>{
    const options=sources.map((s,i)=>`<option value="${i}">${i+1} · ${esc(s.label)}</option>`).join('')
    show(`<h3>Choose two ways of doing the same thing</h3>
      <p>Save two line lessons from the same written instruction. Choose the same starting edge and task in both.</p>
      ${sources.length<2?'<p class="note">You need two saved lessons with line guides. In Capture, try “Mark a line in a photo.” When sharing, include the line guide with permission.</p>':
        `<label>First maker<select id="foldFirst">${options}</select></label>
        <label>Second maker<select id="foldSecond">${options}</select></label>
        <p id="foldEdges" class="small"></p>
        <label class="check"><input id="foldSame" type="checkbox">These are two versions of one task measured from the same edge.</label>
        ${btn('Find two sizes','useMakers','primary')}`}
      ${btn('Use the pastry example','sampleFolds','secondary')}`,{
      sampleFolds:()=>{pair=foldExamples();example=true;used.clear();start()},
      useMakers:()=>{
        const [a,b]=selected(),fail=s=>errorAt($('.error',root),s)
        if(a.id===b.id)return fail('Use two different lessons.')
        const words=s=>s.trim().replace(/\s+/g,' ')
        if(words(a.instruction)!==words(b.instruction))return fail('The written instructions differ. Use the same original instruction for both lessons.')
        if(!$('#foldSame',root).checked)return fail('Check the task and starting edge before comparing.')
        pair=[a,b].map((s,i)=>({...s,name:a.name===b.name?'Way '+(i+1):s.name}))
        example=false;used.clear();start()
      }
    })
    function selected(){return ['#foldFirst','#foldSecond'].map(k=>sources[+$(k,root).value])}
    if(sources.length>=2){
      $('#foldSecond',root).value=1
      function check(){
        $('#foldSame',root).checked=false
        $('#foldEdges',root).textContent=selected().map((s,i)=>(i+1)+'. '+(memory?'':s.action+' ')+'Start at '+s.place.edge+'.').join(' ')
      }
      $('#foldFirst',root).onchange=$('#foldSecond',root).onchange=check
      check()
    }
  }
  const names=()=>pair.map(s=>esc(s.name))
  function start(){
    const [a,b]=names()
    const descriptions=pair.map(s=>`<p><strong>${esc(s.name)}</strong> · ${esc(sheetCue(s.place))}</p>`).join('')
    show(`<h3>Can you keep both ways distinct?</h3>
      ${example&&memory?'<p>Try the example with Mira and Sam. Their cues stay hidden until you finish.</p>':example?'<p>In this example Mira and Sam both fold 8 cm into a 20 cm sheet. On a deeper sheet they choose differently.</p>':
        `<p>${a} and ${b} · ${esc(pair[0].instruction)}</p>`}
      ${memory?'':`<details ${example?'open':''}><summary>Review both ways</summary><div class="stack tight">${descriptions}</div></details>`}
      <div class="note stack tight"><strong id="foldSizes" role="status"></strong>
        <p id="foldWhy"></p>
        <details><summary>Change size or unit</summary>
          <div class="pair"><label>Largest depth<input id="foldLimit" type="number" step="1" min="${foldUnits(unit)[0]}" max="${foldUnits(unit)[1]}" value="${cap}"></label>
          <label>Unit<select id="foldUnit"><option value="cm">Centimeters</option><option value="in">Inches</option></select></label></div>
        </details>
      </div>
      <div class="stack tight" id="foldModes">${btn('Try on screen','drawFolds','primary','edit')}
        ${btn('Try on paper','makeFolds','secondary')}</div>
      <p class="small">Four marks from memory. You’ll see both comparisons at the end. Nothing is saved.</p>
      ${btn('Choose saved lessons','chooseFolds','link')}`,{
      drawFolds:()=>begin(false),makeFolds:()=>begin(true),chooseFolds:choose
    })
    const field=$('#foldLimit',root),units=$('#foldUnit',root)
    units.value=unit
    function update(){
      const places=pair.map(s=>s.place)
      const [min,max,usual]=foldUnits(unit)
      cap=Number(field.value)
      const valid=Number.isInteger(cap)&&cap>=min&&cap<=max
      plan=valid?foldPlan(places,unit,cap):null
      const why=$('#foldWhy',root)
      $('#foldModes',root).hidden=!plan
      $('#foldSizes',root).textContent=plan?'Try '+plan.map(s=>foldText(s.n,unit)).join(' and '):'We need another size'
      if(!valid)why.textContent='Choose a whole number from '+min+' to '+max+'.'
      else if(!plan)why.textContent='These sizes leave room to copy the wrong rule. Try more room, clearer marks or a different cue.'
      else if(usual<=cap&&!foldSheet(places,usual*10,unit))
        why.textContent='A '+usual+' '+unit+' sheet won’t give a clear test. At the new sizes, one mark can’t count for both makers.'
      else why.textContent='These sizes keep the answers apart and check what you carry over as the sheet grows.'
    }
    units.onchange=()=>{
      unit=units.value
      const [min,max]=foldUnits(unit)
      field.min=min;field.max=max;field.value=max;update()
    }
    field.oninput=update
    update()
  }
  function begin(physical){
    if(!plan)return
    d.classList.add('passPrivate')
    paper=physical
    answers=[[null,null],[null,null]]
    turns=[0,1].flatMap(k=>newFoldOrder().map(i=>[k,i]))
    for(const s of plan)used.add(s.n/10)
    step(0)
  }
  function step(stepNo){
    if(stepNo===4)return outcome()
    const [k,i]=turns[stepNo],sheet=plan[k]
    const edge=example?'the thick green edge':pair[i].place.edge
    const intro=`<p class="kicker">Mark ${stepNo+1} of 4 · ${foldText(sheet.n,unit)} deep</p>
      <h3>Where would ${esc(pair[i].name)} put the line?</h3>`
    function lock(x){
      answers[k][i]=x
      step(stepNo+1)
    }
    if(paper){
      show(intro+`<p>Start at ${example?'the top edge':esc(edge)}. Put the screen away. On fresh paper or a ruler, mark the line before measuring.</p>
        <form class="stack tight" id="paperMark" autocomplete="off">
          <label>Distance from the starting edge (${unit})<input name="foldDistance" type="number" min=".1" max="${(sheet.n-1)/10}" step=".1" inputmode="decimal" required></label>
          <p class="small">Use a new mark each time. Measure to the nearest 0.1 ${unit}.</p>
          <button type="submit" class="primary">Keep my mark</button>
        </form>`)
      $('#paperMark',root).onsubmit=e=>{
        e.preventDefault()
        const n=Number(e.target.elements.foldDistance.value)*10
        if(Math.abs(n-Math.round(n))>1e-7||!(n>0&&n<sheet.n))
          return errorAt($('.error',root),'Check that the line is inside the sheet.')
        lock(Math.round(n))
      }
      return
    }
    show(intro+`<p>Tap the sheet or move the slider. ${example?'Measure from the green edge.':'Start at the thick edge representing '+esc(edge)+'.'}</p>
      <svg class="foldPaper" viewBox="0 0 286 191" aria-hidden="true">
        <path d="M42 14L230 29L259 174L26 154Z" fill="#f3ca83" stroke="#a5693c" stroke-width="2"/>
        <path d="M42 14L230 29" stroke="#10574f" stroke-width="7"/>
        <path id="foldLine" stroke="#543324" stroke-width="3.5" stroke-dasharray="7 3"/>
      </svg>
      <label><span id="foldReading" role="status">Mark from the starting edge</span>
        <input id="foldRuler" type="range" min="1" max="${sheet.n-1}" value="${sheet.n/2}" aria-label="Tenths of a ${unit==='cm'?'centimeter':'inch'} from the starting edge"></label>
      ${btn('Keep my mark','commitFold','primary')}
      <p class="small">The sheet fits the screen at both sizes. The drawing is a guide. It is not life-size.</p>`)
    foldPicker(root,sheet,lock)
  }
  function gauge(k,r,x){
    const percent=n=>(n*100/plan[k].n).toFixed(2)+'%'
    const text=x<r.low?'Move farther from the starting edge.':x>r.high?'Move toward the starting edge.':''
    return `<div class="readingLine"><strong>${foldText(plan[k].n,unit)} sheet</strong> · your mark <span>${foldText(x,unit)}</span>
      <div class="foldScale" aria-hidden="true">
        <i style="left:${percent(r.low)};width:${percent(r.high-r.low)}"></i>
        <b style="left:${percent(x)}"></b>
      </div><p class="small">Guide ${foldText(r.low,unit)} to ${foldText(r.high,unit)}. ${text}</p>
    </div>`
  }
  function outcome(){
    const places=pair.map(s=>s.place)
    const {records,both,swapped,repeated}=readFolds(places,plan,answers)
    const heading=both?'Both ways stayed distinct':repeated?'One mark for both makers':swapped?'The two ways changed places':'Compare the two sizes'
    const cards=records.map(({values,own,candidates,where},i)=>{
      const p=places[i]
      const how=own?'Both marks fit '+foldNames[p.rule]+'.':
        where.every(x=>x==='own')?'Both marks landed in range, but no single value fits at this precision.':
        candidates.length===1?'Your marks suggest '+foldNames[candidates[0]]+'.':'Check where you measured from.'
      return `<section class="sheet stack tight"><h4>${esc(pair[i].name)}</h4>
        <p>${how}</p>
        ${own?'':`<p><strong>Maker’s cue</strong> · ${esc(sheetCue(p))}</p>`}
        ${values.map((x,k)=>gauge(k,plan[k].ranges[i],x)).join('')}</section>`
    }).join('')
    const next=anotherPlan(places,unit,cap,used)
    show(`<h3>${heading}</h3>
      <p>Read from the left. The dot is yours. The green band is the guide.</p>
      ${cards}
      <p class="small">${paper?'You supplied these measurements.':'You marked a drawing.'} Try it later without help. A match here cannot tell how a real fold will turn out.</p>
      ${next?btn('Try two new sizes','newFolds','primary'):''}
      ${btn('Review the two ways','reviewFolds','secondary')}
      ${btn('Finish and clear','endFolds','link')}`,{
      newFolds:()=>{plan=next;begin(paper)},
      reviewFolds:()=>{memory=false;answers=null;used.clear();d.classList.remove('passPrivate');start()},
      endFolds:()=>d.close()
    })
  }
  if(sources.length>=2)choose()
  else start()
}
