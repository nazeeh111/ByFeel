import {ellipseScores} from './ellipse.mjs'
// Rank horizontal liquid boundaries in the middle of ONE glass. The user
// supplies a center at the rim and base. The model sees a normalized strip,
// never a name, file origin or the outside shape annotation.
const binsY=128
const firstRow=5
export function lineFeatures(rgba,width,height,{xTop,xBottom,top,bottom}){
  const span=bottom-top
  if(![width,height].every(Number.isInteger)||rgba.length!==width*height*4||
    ![xTop,xBottom,top,bottom].every(Number.isFinite)||span<84||top<0||bottom>height||
    Math.min(xTop,xBottom)<span*.115||Math.max(xTop,xBottom)>width-1-span*.115||
    Math.abs(xTop-xBottom)>.15*span)return null
  const rows=[]
  // Average the central ribbon in glass-relative coordinates. Retain
  // cross-column consistency rather than depending on the brightest edge.
  for(let y=0;y<=binsY;y++){
    const line=[],at=y/binsY
    const y0=Math.min(height-1,Math.round(top+span*at))
    for(let x=-20;x<=20;x++){
      const px=Math.max(0,Math.min(width-1,Math.round(xTop+(xBottom-xTop)*at+span*x/binsY)))
      const k=(y0*width+px)*4
      const r=rgba[k],g=rgba[k+1],b=rgba[k+2]
      if(rgba[k+3]<235)return null
      line.push([.299*r+.587*g+.114*b,r-g,b-g])
    }
    rows.push(line)
  }
  let clarity=0
  const feat=[],edges=[]
  const A=Math.abs
  for(let i=firstRow;i<=binsY-firstRow;i++){
    const f=[]
    for(const step of [1,3,7,13]) {
      const above=rows[Math.max(i-step,0)],below=rows[Math.min(i+step,binsY)],here=rows[i]
      for(const wide of [false,true]){
        let sum=0,contrast=0,color=0,edge=0,bend=0,up=0,down=0,n=0
        const from=wide?0:10,to=wide?41:31
        for(let col=from;col<to;col++){
          const a=above[col],b=below[col]
          const dy=b[0]-a[0]
          sum+=dy;contrast+=A(dy);color+=A(a[1]-b[1])+A(a[2]-b[2])
          edge+=Math.min(1,A(dy)/25);bend+=A(a[0]+b[0]-2*here[col][0])
          if(col>from){up+=A(a[0]-above[col-1][0]);down+=A(b[0]-below[col-1][0])}
          n++
        }
        if(step===1&&wide){edges.push(contrast/n);clarity=Math.max(clarity,contrast/n)}
        f.push(Math.log1p(contrast/n),Math.log1p(A(sum)/n),Math.log1p(color/n),edge/n,
          Math.log1p(bend/n),Math.log1p(up/n),Math.log1p(down/n))
      }
    }
    feat.push(f)
  }
  if(clarity<2)return null
  const shape=ellipseScores(rgba,width,height,{xTop,xBottom,top,bottom})
  feat.forEach((f,i)=>f.push(...shape[i]))
  const columns=feat[0].length
  for(let j=0;j<columns;j++){
    const mu=feat.reduce((s,f)=>s+f[j],0)/feat.length
    const sd=Math.sqrt(feat.reduce((s,f)=>s+(f[j]-mu)**2,0)/feat.length+.01)
    for(const f of feat)f[j]=Math.max(-3,Math.min(3,(f[j]-mu)/sd))
  }
  // Smooth evidence across the top and bottom of a visible ellipse.
  const x=feat.map((f,i)=>{
    const result=[...f]
    for(let k=0;k<columns;k++){
      let total=0,n=0
      for(let y=Math.max(0,i-4);y<=Math.min(feat.length-1,i+4);y++){total+=feat[y][k];n++}
      result.push(total/n)
    }
    const v=(i+firstRow)/binsY
    result.push((v-.5)*3,((v-.5)*3)**2)
    return result
  })
  return {x,edge:(firstRow+edges.indexOf(Math.max(...edges)))/binsY}
}

export function rankLines(features,coefficients){
  if(!features)return []
  const scores=features.x.map(v=>v.reduce((s,x,j)=>s+coefficients[j]*x,0))
  if(!scores.every(Number.isFinite))throw Error('Incompatible level model.')
  const top=Math.max(...scores),e=scores.map(z=>Math.exp(z-top)),total=e.reduce((s,x)=>s+x,0)
  const votes=e.map((_,i)=>({row:(i+firstRow)/binsY,
    score:e.slice(Math.max(0,i-5),i+6).reduce((s,p)=>s+p,0)/total}))
  const peaks=[]
  for(const v of votes.sort((a,b)=>b.score-a.score)){
    if(peaks.every(p=>Math.abs(p.row-v.row)>.11))peaks.push(v)
    if(peaks.length===2)break
  }
  return peaks
}
