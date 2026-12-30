import {parallelBounds} from './parallel.mjs'
import {edgeDistance} from './straight-edge.mjs'

export const edgeKind=m=>m.far?3:m.end?2:1
export const withLine=m=>m.end?{end:m.end,...(m.far?{far:m.far}:{})}:{}
export const referenceOf=m=>({base:m.base,...withLine(m)})
export function lineControls(learner,mode){
  if(learner&&mode===1)return ''
  return `<label>Follow the gap to<select id="passKind">
      ${learner?'':'<option value="1">One fixed point</option>'}
      <option value="2" ${mode===2?'selected':''}>A straight edge · from above</option>
      <option value="3" ${mode===3?'selected':''}>A straight edge · angled camera</option>
    </select></label>`
}
export function linedMark(taps){
  const [tip,base,end,a,b]=taps
  return {tip,base,...(end?{end}:{}),...(a?{far:b?[a,b]:[a]}:{})}
}
export function edgeStep(taps,goal,mode){
  const action=goal?'Tap '+goal.part:'Tap the moving part'
  const edge=goal?goal.landmark:'the edge you care about'
  const ask=[action,'Tap one end of '+edge,'Tap the other end','Tap the opposite edge','Finish the opposite edge']
  const help=['Choose a clear detail. It must move on the same flat surface as the edge.',
    'Use one straight line like the side of a board. Skip curved rims.',
    'Space the two marks far apart on that same straight line.',
    'Choose a second edge that is parallel in real life. In the picture the sides can appear to narrow.',
    'Finish that second line. The moving part must stay between the two lines.']
  if(!taps.length&&mode===3)help[0]='Use a flat board or mat. The part must move between two edges that are parallel in real life.'
  return [ask[taps.length],help[taps.length]]
}
export function checkLineInput(mark,e){
  if(Math.hypot(mark.base[0]-mark.end[0],mark.base[1]-mark.end[1])<=12*e)
    return 'Choose points farther apart along the same straight edge.'
  if(!mark.far)return Math.abs(edgeDistance(mark))<=2*e?'The dot touches the edge. Try a moment where you can see the gap.':''
  const bounds=parallelBounds(mark,e)
  if(!bounds)return 'The lines overlap or are too short. Mark two opposite edges with the ends well apart.'
  for(const line of [...bounds.near,...bounds.other]){
    const [a,b,c]=line
    if(a*mark.tip[0]+b*mark.tip[1]+c<=e*(Math.abs(a)+Math.abs(b))+1e-7)
      return 'The dot may be on or outside an edge. Choose a moment clearly between the lines.'
  }
  return ''
}
export function drawLine(ctx,m,r){
  if(!m.end)return
  ctx.save()
  function line([a,b],dashed){
    ctx.lineCap='round'
    if(b){
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b)
      ctx.lineWidth=r*.78;ctx.strokeStyle='#12352b';ctx.stroke()
      if(dashed)ctx.setLineDash([r,1.4*r])
      ctx.lineWidth=r*.39;ctx.strokeStyle='#fff';ctx.stroke()
      ctx.setLineDash([])
    }
    for(const [x,y] of b?[a,b]:[a]){
      ctx.fillStyle=dashed?'#a4eade':'white'
      ctx.strokeStyle='#112c28';ctx.lineWidth=r*.26
      ctx.fillRect(x-r*.84,y-r*.84,r*1.68,r*1.68);ctx.strokeRect(x-r*.84,y-r*.84,r*1.68,r*1.68)
    }
  }
  line([m.base,m.end],false)
  if(m.far)line(m.far,true)
  ctx.restore()
}
export function strokeLines(m,size){
  if(!m.end)return ''
  return [[m.base,m.end],...(m.far?[m.far]:[])].map(([a,b],i)=>{
    const path=`M${a.join(' ')}L${b.join(' ')}`
    return `<path d="${path}" stroke-width="${size*.76}" stroke-linecap="round"/>
      <path d="${path}" stroke-width="${size*.4}" stroke="white" ${i?`stroke-dasharray="${size} ${size}"`:''}/>
      ${[a,b].map(([x,y])=>`<rect x="${x-size*.84}" y="${y-size*.84}" width="${size*1.68}" height="${size*1.68}" fill="${i?'#a4eade':'white'}"/>`).join('')}`
  }).join('')
}
export function lineInfo(mark){
  return mark.far?'The solid line marks the target. The dashed line marks the opposite edge. Only use two real parallel edges in the same plane.':
    'The solid line marks the target edge. Use a steady overhead view. For a tilted view, mark both parallel edges.'
}
export function lineName(a){
  return a.passes[0].now.end?'solid line':'square'
}
