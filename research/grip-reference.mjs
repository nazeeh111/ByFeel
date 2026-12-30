// Withhold chroma from the search. Use it only for a mechanical proxy for
// the center of the blue gripper in the CoMaD clips. This is a reference
// for visible position, not an annotation of skill or of the hand.
export const width=288,height=216
export function splitFrames(bytes){
  const span=width*height*3
  if(bytes.length%span||!bytes.length)throw Error('Unexpected crop')
  const centers=[],frames=[],sizes=[]
  for(let p=0;p<bytes.length;p+=span){
    const frame=new Uint8Array(span/3),pixels=[]
    for(let i=0;i<frame.length;i++){
      const k=p+3*i,r=bytes[k],g=bytes[k+1],b=bytes[k+2]
      frame[i]=(77*r+150*g+29*b)>>8
      if(b>=78&&b-r>=42&&g-r>=24&&b-g>=-8&&b-g<=59)
        pixels.push([i%width,Math.floor(i/width)])
    }
    // A single compact blue grip, possibly two separate fingers. Reject
    // scattered responses, clutter and colors near a crop boundary.
    const n=pixels.length
    let center=null
    if(n>=24&&n<=1900){
      const mean=k=>pixels.reduce((s,t)=>s+t[k],0)/n
      const x=mean(0),y=mean(1)
      if(x>=12&&y>=12&&x<width-12&&y<height-12&&
        pixels.filter(([a,b])=>Math.hypot(a-x,b-y)<=31).length>=.95*n)
        center=[Math.round(x),Math.round(y)]
    }
    frames.push(frame);centers.push(center);sizes.push(n)
  }
  return {centers,frames,sizes}
}
