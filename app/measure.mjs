// Sparse calibration. The user gives two ruler ticks and the middle of a
// light drop on a dark flat plate. Return visible boundaries, never viscosity.
import {widthPair} from './model.mjs'
export function readDrop(rgba,w,h,marks){
  if (!Number.isInteger(w)||!Number.isInteger(h)||w<20||h<20||rgba.length!==w*h*4||
    marks.length!==3||marks.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>=w||p.y>=h))
    throw Error('Mark two ruler ticks and the middle of the drop.')
  const [a,b,c]=marks
  const unit=Math.hypot(a.x-b.x,a.y-b.y)/50
  if (unit<1) throw Error('The ruler is too small. Move closer or enter both widths.')
  function light(x,y) {
    x=Math.round(x);y=Math.round(y)
    if(x<1||x>=w-1||y<1||y>=h-1) return null
    let sum=0
    for(let i=-1;i<=1;++i) for(let j=-1;j<=1;++j){
      const p=4*((y+i)*w+(x+j))
      sum+=.299*rgba[p]+.587*rgba[p+1]+.114*rgba[p+2]
    }
    return sum/9
  }
  const middle=light(c.x,c.y)
  if(middle===null||middle<110) throw Error('Tap the pale center on a dark plate, or use a ruler.')
  // Search in opposing directions, avoiding a false edge at a herb or glint.
  const n=32,rays=[]
  for(let i=0;i<n;i++){
    const dx=Math.cos(i*Math.PI*2/n),dy=Math.sin(i*Math.PI*2/n)
    let run=0,found=null
    for(let d=1;d<=unit*105;d++){
      const p=light(c.x+dx*d,c.y+dy*d)
      if(p===null)break
      if(p<middle*.67 && middle-p>45) run++; else run=0
      if(run>=Math.max(3,unit*2)){
        const r=d-run+.5
        if(r>unit*2)found={x:c.x+dx*r,y:c.y+dy*r,r}
        break
      }
    }
    if(!found) throw Error('The edge disappears. Show dark plate all around the sample, or measure by hand.')
    rays.push(found)
  }
  const chords=rays.slice(0,n/2).map((v,i)=>(v.r+rays[i+n/2].r)/unit)
  const lo=Math.min(...chords),hi=Math.max(...chords)
  if(hi/lo>1.23) throw Error('The outline is uneven. Check the view from straight above.')
  const widths=[Math.round(chords[0]),Math.round(chords[n/4])]
  widthPair(...widths)
  return {widths,outline:rays}
}
