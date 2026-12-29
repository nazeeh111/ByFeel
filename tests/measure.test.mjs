import test from 'node:test'
import assert from 'node:assert/strict'
import {readDrop} from '../app/measure.mjs'
function image(rx,ry=rx,c=205,bg=55){
  const data=new Uint8ClampedArray(320*240*4)
  for(let i=0;i<320*240;i++){
    const y=Math.floor(i/320)-120,x=i%320-160
    const m=((x/rx)**2+(y/ry)**2<1?c:bg)+Math.sin(i*.7)*6
    data.set([m,m+2,m-3,255],i*4)
  }
  return data
}
const marks=[{x:40,y:20},{x:140,y:20},{x:160,y:120}]
test('manual scale and known circles, including a slightly off-center tap',()=>{
  for(const d of [15,22,39,54,80,92]){
    const {widths,outline}=readDrop(image(d),320,240,[...marks.slice(0,2),{x:162,y:118}])
    assert.equal(outline.length,32)
    assert.ok(widths.every(x=>Math.abs(x-d)<=1))
  }
})
test('reject extreme obliquity, lost edge, dark taps and small scale',()=>{
  for(const d of [image(40,80),image(140),image(40,40,200,190),image(54,54,90)])
    assert.throws(()=>readDrop(d,320,240,marks))
  assert.throws(()=>readDrop(image(40),320,240,[marks[0],marks[0],marks[2]]))
})
