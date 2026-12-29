// Fixed central crumb patch and left plate patch for all eight public photos.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {readShade,tint,shadeDistance,compareShade} from '../app/shade.mjs'
const labels=['not_toasted','toasted','very_toasted']
const sample=(arr,x=160,y=160)=>readShade(arr,320,320,{x,y},{x:54,y:160})
const records={}
for(const file of readdirSync('work/toast').filter(s=>s.endsWith('.rgba')).sort()){
  const array=readFileSync('work/toast/'+file)
  const patch=sample(array)
  const checks=[]
  for(const [dx,dy] of [[0,0],[-25,0],[0,25],[25,0],[0,-25]]){
    const part=sample(array,160+dx,160+dy)
    checks.push({dx,dy,patch:part,rgb:tint(part)})
  }
  records[file.slice(0,-5)]={patch,rgb:tint(patch),checks}
}
for(const r of Object.values(records)){
  r.nearest=labels.slice().sort((a,b)=>shadeDistance(records[a].patch,r.patch)-shadeDistance(records[b].patch,r.patch))[0]
  r.fromMiddle=compareShade(records.toasted.patch,r.patch,records.not_toasted.patch).why
  r.checks.forEach(c=>c.nearest=labels.slice().sort((a,b)=>shadeDistance(records[a].patch,c.patch)-shadeDistance(records[b].patch,c.patch))[0])
}
console.log(Object.entries(records).map(([name,r])=>[name,r.rgb,r.nearest,r.fromMiddle,r.checks.map(c=>c.nearest[0]).join('')]))
writeFileSync('reports/shades.json',JSON.stringify({units:'relative to a local white patch',records},null,2)+'\n')
