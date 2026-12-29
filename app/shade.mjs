// A material patch and a nearby matte white object under the same light.
// Keep six aggregate numbers, no pixels or original coordinates.
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4
const srgb=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055
const roundedRatio=n=>Math.round(Math.max(0,Math.min(n,1.25))*1000)/1000
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]
function pixelsAround(data,w,h,x,y,r){
  const x0=Math.floor(x),y0=Math.floor(y)
  if(!Number.isFinite(x+y+r)||r<2||x0-r<0||y0-r<0||x0+r>=w||y0+r>=h)
    throw Error('Choose a spot away from the edge.')
  const list=[]
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    if(i*i+j*j>r*r)continue
    const k=((y0+j)*w+x0+i)*4
    if(data[k+3]>=240)list.push([data[k],data[k+1],data[k+2]])
  }
  if(list.length<12)throw Error('Choose an opaque patch.')
  return list
}
export function checkedShade(s) {
  if(!Array.isArray(s)||s.length!==6||s.some(x=>!Number.isFinite(x)||x<0||x>1.25)||s[3]>s[4]||s[4]>s[5])
    throw Error('This color sample is invalid.')
  return [...s]
}
export function readShade(data,w,h,material,white){
  if(!Number.isInteger(w)||!Number.isInteger(h)||data.length!==4*w*h||Math.min(w,h)<96)throw Error('Use a larger picture.')
  const r=Math.max(3,Math.round(Math.min(w,h)*.045)),rw=Math.max(3,Math.round(r*.5))
  if(Math.hypot(material.x-white.x,material.y-white.y)<r+rw)throw Error('Choose a separate white patch in the same light.')
  const paper=pixelsAround(data,w,h,white.x,white.y,rw)
  const ref=[0,1,2].map(k=>percentile(paper.map(v=>v[k]),.5))
  if(Math.min(...ref)<86||Math.max(...ref)/Math.min(...ref)>1.48||
     paper.filter(v=>v.some(x=>x>=253)).length>paper.length*.3||
     ref.some((v,k)=>percentile(paper.map(p=>Math.abs(p[k]-v)),.8)>15))
    throw Error('Try a plain white area with soft, even light. Avoid deep shadows and glare.')
  const patch=pixelsAround(data,w,h,material.x,material.y,r)
  const clean=patch.filter(rgb=>rgb.every(c=>c<254)&&Math.max(...rgb)>9)
  if(clean.length<.7*patch.length)throw Error('The sample is too bright or too dark. Try again with softer light.')
  const reflectance=clean.map(rgb=>rgb.map((v,k)=>lin(v/255)/lin(ref[k]/255)))
  const main=[0,1,2].map(k=>percentile(reflectance.map(v=>v[k]),.5))
  const value=reflectance.map(([r,g,b])=>.2126*r+.7152*g+.0722*b)
  const levels=[.15,.5,.85].map(p=>percentile(value,p))
  if(Math.max(...main)>1.24||levels[2]>1.25)throw Error('The white reference looks too dim. Try placing it beside the sample.')
  return checkedShade([...main,...levels].map(roundedRatio))
}
export function tint(s) {
  const c=checkedShade(s)
  return c.slice(0,3).map(v=>Math.round(255*srgb(Math.min(1,v))))
}
export function shadeDistance(x,y){
  const a=checkedShade(x),b=checkedShade(y)
  return Math.sqrt(a.reduce((s,v,i)=>s+(.5+Number(i<3))*(Math.sqrt(v)-Math.sqrt(b[i]))**2,0)/6)
}
export function compareShade(target,actual,other=null) {
  const distance=shadeDistance(target,actual)
  const gap=Math.sqrt(actual[4])-Math.sqrt(target[4])
  const spread=Math.sqrt(actual[5])-Math.sqrt(actual[3])-(Math.sqrt(target[5])-Math.sqrt(target[3]))
  const uneven= Math.abs(spread)>.12
  if(other) {
    const apart=shadeDistance(target,other),control=shadeDistance(other,actual)
    if(apart>=.075 && control+.035<distance && control<.12)
      return {why:'contrast',text:'This spot looks more like the earlier example. Check the maker’s other signs before you decide.'}
  }
  if(distance<.065&&!uneven)return {why:'close',text:'The sampled shades are close. Check the rest of the surface and the maker’s other signs.'}
  if(uneven&&Math.abs(gap)<.07)return {why:'pattern',text:spread>0?'This spot has stronger light and dark patches. Compare another area.':'This spot looks more even. Compare another area.'}
  if(Math.abs(gap)<.06)return {why:'color',text:'The lightness is similar, but the color differs. Check the reference and ingredients.'}
  return {why:gap>0?'paler':'darker',text:`Your sample looks ${gap>0?'lighter':'darker'} than the maker’s here. Check a second spot before changing anything.`}
}
