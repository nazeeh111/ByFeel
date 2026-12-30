import {$,esc,btn,bind} from './ui.mjs'
import {edgeDistance} from './straight-edge.mjs'
import {passDirection} from './approach.mjs'

// Two ends of six grid rows from OpenCV's left02, at the product's scale.
// The labels are for a judgment exercise. No camera image ships here.
export const tableRows=[
  [[115,160],[113,35]],[[131,164],[138,39]],[[147,168],[164,43]],
  [[164,172],[191,48]],[[180,175],[217,54]],[[197,178],[243,60]]
]
export function tableEvidence(row){
  if(!Number.isInteger(row)||row<1||row>4)throw Error('Choose a row inside the board.')
  const [base,end]=tableRows[0],far=tableRows[5]
  const before={base,end,tip:tableRows[4][0]},now={base,end,tip:tableRows[row][1]}
  const gaps=[before,now].map(m=>Math.round(Math.abs(edgeDistance(m))))
  const answer=passDirection({before:{...before,far},now:{...now,far}},288,216)
  return {gaps,answer}
}
function boardPicture(row,overhead,show){
  const points=tableRows.map((s,i)=>s.map(([x,y],k)=>
    overhead?[40+150*k,38+18.75*i]:[207-y,x-89]))
  const [a,b]=points[0],[c,d]=points[5],p=points[4][0],q=points[row][1]
  const corners=[a,b,d,c].map(v=>v.join(',')).join(' ')
  const line=(a,b)=>`M${a.join(' ')} L${b.join(' ')}`
  const dot=(v,n)=>`<g transform="translate(${v.join(' ')})">
    <circle r="10" stroke="#fff8ec" stroke-width="1.8" fill="#1b322d"/>
    <text text-anchor="middle" y="3.8" font-size="11.5" font-weight="600" fill="white">${n}</text></g>`
  const detail=overhead?'Overhead reconstruction. Mark 1 is four rows from the edge. Mark 2 is '+row+' rows away.':
    'Angled phone view. Mark 1 appears '+tableEvidence(row).gaps[0]+' pixels from the solid edge. Mark 2 appears '+tableEvidence(row).gaps[1]+' pixels away.'
  return `<svg class="edgeBoard" width="232" height="172" viewBox="0 0 232 172" role="img" aria-label="${esc(detail)}">
    <polygon points="${corners}" transform="translate(0 4)" fill="#a87340" stroke="#a87340" stroke-linejoin="round" stroke-width="6"/>
    <polygon points="${corners}" fill="#edc98e" stroke="#ecc78d" stroke-width="6" stroke-linejoin="round"/>
    ${points.slice(1,5).map(([s,t])=>`<path d="${line(s,t)}" fill="none" stroke="${show?'#966947':'#dfb578'}" stroke-width="${show ? .8 : .5}"/>`).join('')}
    <path d="${line(a,b)}" fill="none" stroke-width="6" stroke="#10574f" stroke-linecap="round"/>
    <path d="${line(c,d)}" fill="none" stroke-width="2" stroke="#10574f" stroke-dasharray="5 3" stroke-linecap="round"/>
    <path d="${line(a,p)} ${line(b,q)}" fill="none" stroke-width="1.6" stroke="#7e4b22" stroke-dasharray="2.5 2"/>
    ${dot(p,1)}${dot(q,2)}
    <text text-anchor="middle" fill="#10574f" font-weight="600" x="${(a[0]+b[0])/2}" y="${a[1]-9}" font-size="10">Target edge</text>
  </svg>`
}
export function boardPractice(root,exit,capture){
  let row=3,overhead=false,chosen=null
  function layout(){
    const show=chosen!==null
    root.innerHTML=`<div class="stack">
      <div class="row">${btn('Back to Compare','closeBoard','link','back')}<span class="kicker">A different camera angle</span></div>
      <h1 tabindex="-1">${show?'Why mark 2 looked farther':'Which mark is closer?'}</h1>
      ${show?`<p>${chosen===2?'You saw through the tilt. ':''}Mark 1 appears 65 pixels from the green edge. Mark 2 appears 78 pixels away. On the board the gaps are four and three rows.</p>`:
        '<p>A baker wants to get a scraper closer to the solid green edge. It moved from 1 to 2. Did the gap shrink?</p>'}
      <div class="sheet stack tight">
        <div id="boardView"></div>
        ${show?`<div class="passChoice">${btn('Phone view','tilted')}${btn('Overhead','flat')}</div>
          <label>Move mark 2 to another row<input type="range" id="boardRow" min="1" max="4" value="3"></label>
          <p class="note" id="boardStory" role="status"></p>`:
          `<div class="passChoice">${btn('1 is closer','leftDot')}${btn('2 is closer','rightDot')}</div>${btn('Hard to tell','skipDot','plain')}`}
      </div>
      ${show?`<h2>Give the camera one more edge</h2>
        <p>The phone makes one end of the board look smaller. The gap to the opposite edge tells us how much of the visible width lies on each side of the dot.</p>
        <p>In Capture, choose “Find another pass” and “A straight edge · angled camera.” Tap the moving part, then both ends of the target edge. Do the same for the opposite edge.</p>
        <p class="small">Use a steady view and two straight edges that are parallel in real life. Keep the moving point on the flat surface. A curved bowl, a lift or a moving phone can fool the check.</p>
        ${btn('Use my recording','myBoard','primary','film')}
        ${btn('Try again','clearBoard','link')}`:''}
      <p class="small">Diagram from measured grid points in an OpenCV calibration photograph. The scraper movement is an illustration. The overhead view uses known row spacing.</p></div>`
    const choose=n=>{chosen=n;overhead=true;layout()}
    bind({leftDot:()=>choose(1),rightDot:()=>choose(2),skipDot:()=>choose(0),closeBoard:exit,
      flat:()=>{overhead=true;draw()},tilted:()=>{overhead=false;draw()},
      myBoard:capture,clearBoard:()=>{row=3;chosen=null;overhead=false;layout()}},root)
    function draw(){
      $('#boardView',root).innerHTML=boardPicture(row,overhead,show)
      if(!show)return
      const {answer,gaps}=tableEvidence(row)
      const story=answer===1?'The two-edge check sees the gap closing.':'The two-edge check leaves this open.'
      $('#boardStory',root).textContent=`The marks are ${overhead?'4 and '+row+' rows':'about '+gaps[0]+' and '+gaps[1]+' pixels'} from the solid edge. ${story}`
      $('[data-act=flat]',root).setAttribute('aria-pressed',String(overhead))
      $('[data-act=tilted]',root).setAttribute('aria-pressed',String(!overhead))
    }
    if(show)$('#boardRow',root).oninput=e=>{row=+e.target.value;draw()}
    draw()
    $('h1',root).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  layout()
}
