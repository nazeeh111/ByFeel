// A picture index for the last few seconds. Each sample belongs to one
// contiguous section. Its representative must come from that same section.
export const recentLimit=6000
export const recentCapacity=48
export const recentGray=(rgba)=>{
  if(rgba.length!==32*24*4)throw Error('Use a 32 by 24 preview.')
  const pixels=new Uint8Array(32*24)
  for(let i=0;i<pixels.length;i++)
    pixels[i]=(77*rgba[i*4]+150*rgba[i*4+1]+29*rgba[i*4+2]+128)>>8
  return pixels
}

export function recentDistance(a,b){
  if(a.length!==768||b.length!==768)throw Error('Check image sizes.')
  let shift=0
  for(let i=0;i<768;i++)shift+=a[i]-b[i]
  let total=0,peak=0
  for(let y=0;y<24;y+=8)for(let x=0;x<32;x+=8){
    let part=0
    for(let i=y;i<y+8;i++)for(let j=x;j<x+8;j++){
      const p=32*i+j
      part+=Math.min(64*768,Math.abs((a[p]-b[p])*768-shift))
    }
    total+=part
    peak=Math.max(peak,part)
  }
  // 768 times the weighted sum of means. Integer throughout the search.
  return Math.round((4*total+12*peak)/768)
}

function recentMinimax(costs,k){
  const n=costs.length-1
  let prev=new Float64Array(n+1).fill(Infinity)
  prev[0]=0
  for(let count=1;count<=k;count++){
    const next=new Float64Array(n+1).fill(Infinity)
    for(let end=count;end<=n-k+count;end++){
      for(let start=count-1;start<end;start++)
        next[end]=Math.min(next[end],Math.max(prev[start],costs[end][start]))
    }
    prev=next
  }
  return prev[n]
}

export function recentIndex(times,previews,{count=6,extra=250}={}){
  const n=times.length
  if(n<1||n>recentCapacity||!Number.isInteger(count)||count<1||count>6||
    !Number.isInteger(extra)||extra<0||extra>recentLimit||times.length!==previews.length||
    times.at(-1)-times[0]>recentLimit||
    times.some((v,i)=>!Number.isSafeInteger(v)||v<0||(i&&v<=times[i-1]))||
    previews.some(row=>!(row instanceof Uint8Array)||row.length!==768))
    throw Error('Choose one short, uninterrupted passage.')
  const k=Math.min(n,count)
  const matrix=()=>Array.from({length:n+1},()=>new Float64Array(n+1).fill(Infinity))
  const time=matrix(),visual=matrix(),d=matrix()
  for(let i=0;i<n;i++)for(let j=i;j<n;j++)
    d[i][j]=d[j][i]=i===j?0:recentDistance(previews[i],previews[j])
  // The admissible time limit comes only from the actual sample instants.
  for(let a=0;a<n;a++)for(let b=a+1;b<=n;b++)for(let m=a;m<b;m++){
    time[b][a]=Math.min(time[b][a],Math.max(times[m]-times[a],times[b-1]-times[m]))
  }
  const bestTime=recentMinimax(time,k)
  const cap=bestTime+extra
  const choices=Array.from({length:n+1},()=>[])
  for(let a=0;a<n;a++)for(let m=a;m<n&&times[m]-times[a]<=cap;m++){
    let worst=0,loss=0,elapsed=0
    for(let j=a;j<n&&times[j]-times[m]<=cap;j++){
      worst=Math.max(worst,d[m][j])
      loss+=d[m][j]**2
      elapsed+=(times[m]-times[j])**2
      if(j<m)continue
      const b=j+1
      visual[b][a]=Math.min(visual[b][a],worst)
      choices[b].push({start:a,end:b,index:m,worst,loss,elapsed})
    }
  }
  const bestVisual=recentMinimax(visual,k)

  // A lexicographic DP mixing maxima and sums can discard a necessary
  // prefix. Fix both global limits first. Only additive costs remain.
  let prev=[{loss:0,elapsed:0,groups:[]}]
  for(let count=1;count<=k;count++){
    const next=[]
    for(let b=count;b<=n-k+count;b++){
      for(const q of choices[b]){
        const prefix=prev[q.start]
        if(!prefix||q.worst>bestVisual)continue
        const loss=prefix.loss+q.loss,elapsed=prefix.elapsed+q.elapsed
        const old=next[b]
        if(!old||loss<old.loss||(loss===old.loss&&elapsed<old.elapsed))
          next[b]={loss,elapsed,groups:[...prefix.groups,{start:q.start,end:b,index:q.index}]}
      }
    }
    prev=next
  }
  const result=prev[n]
  const radius=Math.max(...result.groups.flatMap(({start,end,index})=>
    [times[index]-times[start],times[end-1]-times[index]]))
  return {...result,radius,bestTime,bestVisual}
}
