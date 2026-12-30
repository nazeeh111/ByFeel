// Only the four corners and the proposed interior position go to the
// measurement. The model coordinates and all other positions stay here.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export function placementData(development=false){
  const out=[]
  function add(group,name,model,measured){
    assert.equal(model.length,measured.length)
    assert.ok(measured.every(p=>p.every((v,i)=>Number.isInteger(v)&&v>=0&&v<[288,216][i])))
    const cornersAt=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>{
      const j=model.findIndex(p=>p[0]===x&&p[1]===y)
      assert.ok(j>=0)
      return measured[j]
    })
    const items=[]
    for(const axis of [0,1]){
      const corners=(axis?[0,1,2,3]:[0,3,2,1]).map(i=>cornersAt[i])
      for(let i=0;i<model.length;i++)if(model[i].every(v=>v>0&&v<1))
        items.push({axis,corners,point:measured[i],id:i,truth:model[i][axis]})
    }
    out.push({group,name,items})
  }
  for(const [name,pts] of Object.entries(JSON.parse(readFileSync('reports/board-points.json')))){
    assert.equal(pts.length,54)
    add('development',name,pts.map((_,i)=>[(i%9)/8,Math.floor(i/9)/5]),pts)
  }
  if(development)return out
  const [physical,...photos]=readFileSync('research/placement-inputs.txt','utf8').trim().split('\n').map(row=>{
    const [name,size,blob]=row.split(/\s+/)
    assert.match(name,/^(?:Model|data[1-5])\.txt$/)
    const data=readFileSync('work/line/zhang/'+name)
    assert.equal(createHash('sha1').update('blob '+size+'\0').update(data).digest('hex'),blob)
    const values=data.toString().trim().split(/\s+/).map(Number)
    assert.equal(values.length,512)
    return values.flatMap((x,i)=>i%2?[]:[[x,values[i+1]]])
  })
  // The model's y axis points up. Use normalized physical coordinates.
  const axes=[0,1].map(i=>physical.map(p=>p[i]))
  const norm=physical.map(p=>p.map((v,i)=>(v-Math.min(...axes[i]))/(Math.max(...axes[i])-Math.min(...axes[i]))))
  assert.equal(photos.length,5)
  photos.forEach((rows,i)=>{
    const measured=rows.map(([x,y])=>[Math.round(x*.45),Math.round((479-y)*.45)])
    add('newViews','data'+(i+1),norm,measured)
    assert.equal(out.at(-1).items.length,392)
  })
  return out
}
