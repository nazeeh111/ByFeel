import test from 'node:test'
import assert from 'node:assert/strict'
import {readShade,shadeDistance,tint,compareShade,checkedShade} from '../app/shade.mjs'
function render(light=[1,1,1],base=.5){
  const image=new Uint8ClampedArray(200*180*4)
  for(let i=0;i<200*180;i++){
    const v=i%200<60?[.7,.7,.7]:[base,base*.65,base*.33]
    for(let j=0;j<3;j++)image[4*i+j]=255*(1.055*(v[j]*light[j])**(1/2.4)-.055)
    image[4*i+3]=255
  }
  return image
}
const read=im=>readShade(im,200,180,{x:100,y:110},{x:30,y:110})
test('multiple illuminants and exposures, linear response under synthetic conditions',()=>{
  const a=read(render())
  for(const v of [[.4,.4,.4],[.65,.71,.5],[.7,.8,1],[.5,.4,.32]]) {
    const b=read(render(v))
    assert.ok(shadeDistance(a,b)<.012)
    assert.equal(compareShade(a,b).why,'close')
  }
  assert.equal(compareShade(a,read(render(undefined,.2))).why,'darker')
  assert.equal(compareShade(read(render(undefined,.2)),a).why,'paler')
  assert.equal(compareShade(a,read(render(undefined,.2)),read(render(undefined,.21))).why,'contrast')
  assert.equal(tint(a).length,3)
})
test('reject clipped whites, corrupted measurements, overlapping references and underexposure',()=>{
  assert.throws(()=>read(render([.02,.02,.02])))
  assert.throws(()=>read(render([1.5,1.5,1.5])))
  assert.throws(()=>readShade(render(),200,180,{x:66,y:60},{x:61,y:60}))
  assert.throws(()=>checkedShade([0,0,0,.6,.2,.4]))
  assert.throws(()=>checkedShade(['#fff',0,0,.2,.4,.6]))
})
