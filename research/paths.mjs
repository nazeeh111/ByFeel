import {readFileSync} from 'node:fs'
import {normalizeMove,checkedMove} from '../app/move.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const groups=Array.from({length:62},()=>[])
const hashes=[]
export let strokes=0,valid=0
for(let u=0;u<77;u++){
  const text=readFileSync('work/gestures/'+String(u).padStart(3,'0')+'.txt','utf8')
  hashes.push(createHash('sha256').update(text).digest('hex'))
  const lines=text.trim().split('\n')
  assert.equal(lines.length,620)
  for(let s=0;s<62;s++){
    const examples=[]
    for(let rep=0;rep<5;rep++){
      const i=s*10+rep*2,vals=lines[i].trim().split(/\s+/).map(Number)
      const label=lines[i+1].trim().split(/\s+/).map(Number)
      assert.equal(label[s],1)
      strokes++
      const points=[]
      let downs=0
      for(let j=0;j+4<vals.length;j+=5){
        downs+=vals[j+3]
        points.push([vals[j],vals[j+1],vals[j+4]])
      }
      if(downs!==1||points.length<8||points.at(-1)[2]-points[0][2]<.12)continue
      try{
        const m=checkedMove(normalizeMove(points)),shift=normalizeMove(points.map(([x,y,t])=>[x*2.7+12,y*2.7-31,t*1.8+5]))
        examples.push({m,shift})
        valid++
      }catch{}
    }
    if(examples.length===5)groups[s].push(examples)
  }
}
assert.equal(createHash('sha256').update(hashes.join('')).digest('hex'),'3155a600e03d7e12111c7e8df1ab373fe0d69f286d7de08dd765787043b29f6d')
