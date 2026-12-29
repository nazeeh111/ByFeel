// Score paired arcs rather than assuming that a meniscus is a horizontal step.
// All lengths are fractions of the marked height. No outline is given.
const arcAngles=Array.from({length:28},(_,i)=>Math.PI*(i+.5)/28)
const angularGrid=[]
for(const radius of [14,20,26,32,38,44,50,56]){
  for(const depth of [2,4,7,10,14,18,22,26,31,35]){
    if(depth>radius*.9)continue
    for(const tilt of [-.04,0,.04]){
      const curve=arcAngles.map(theta=>{
        const x=radius*Math.cos(theta),y=depth*Math.sin(theta)
        const near=Math.abs(Math.cos(theta))>.85
        return [Math.round(x)+64,Math.round(tilt*x-y),Math.round(tilt*x+y),near]
      })
      angularGrid.push({curve,radius,depth,tilt})
    }
  }
}

export function ellipseScores(pixels,w,h,{xTop,xBottom,top,bottom}){
  const size=129,span=bottom-top
  const brightness=new Float32Array(size*size)
  const chroma=new Float32Array(size*size)
  const edge=new Float32Array(size*size)
  for(let y=0;y<size;y++){
    const ry=Math.round(top+span*y/128)
    if(ry<0||ry>=h)continue
    const mid=xTop+(xBottom-xTop)*y/128
    for(let x=0;x<size;x++){
      const rx=Math.round(mid+(x-64)*span/128)
      if(rx<0||rx>=w)continue
      const key=(ry*w+rx)*4,j=y*size+x
      const r=pixels[key],g=pixels[key+1],b=pixels[key+2]
      brightness[j]=.30*r+.59*g+.11*b
      chroma[j]=r-b
    }
  }
  const energy=(i,o)=>Math.abs(brightness[i+o]-brightness[i-o])+.34*Math.abs(chroma[i+o]-chroma[i-o])
  for(let y=2;y<size-2;y++)for(let x=2;x<size-2;x++){
    const k=y*size+x
    const e=Math.max(energy(k,size),.73*energy(k,2*size))
    const horizontal=Math.max(energy(k,1),.73*energy(k,2))
    const value=(e+.24*horizontal)
    edge[k]=value/(value+19)
  }
  const smooth=new Float32Array(size*size)
  for(let i=size+1;i<edge.length-size-1;i++)
    smooth[i]=.42*edge[i]+.19*(edge[i-size]+edge[i+size])+.1*(edge[i-1]+edge[i+1])

  const features=[]
  // Radial support near the two sides can disambiguate a wide ellipse.
  for(let y=5;y<=123;y++){
    let best=-1
    const f=Array(10).fill(0)
    for(let c=0;c<angularGrid.length;c++){
      const {curve,radius,depth}=angularGrid[c]
      if(depth+1>=Math.min(y,128-y))continue
      let upper=0,lower=0,match=0,center=0,ends=0
      for(let j=0;j<curve.length;j++){
        const [x,u,v,side]=curve[j]
        const a=smooth[(y+u)*size+x]||0,b=smooth[(y+v)*size+x]||0
        upper+=a;lower+=b;match+=Math.min(a,b)
        if(side)ends+=a+b
        else center+=a+b
      }
      const combined=upper+lower+.42*match
      const worst=Math.min(upper,lower)
      if(combined>best){best=combined;f[0]=combined;f[1]=match;f[2]=center;f[3]=ends}
      f[4]=Math.max(f[4],worst)
      f[5]=Math.max(f[5],match)
      f[6]=Math.max(f[6],center)
      if(depth>=8)f[7]=Math.max(f[7],combined)
      if(radius>=26)f[8]=Math.max(f[8],combined)
      if(depth>=8&&radius>=26)f[9]=Math.max(f[9],combined)
    }
    features.push(f.map(v=>v/5))
  }
  return features
}
