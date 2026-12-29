import {clipLicense} from './credit.mjs'
import {openTransfer} from './book.mjs'
import {esc} from './ui.mjs'

export const clipCredit='From the CaptainCook4D butter corn demonstration by Rohith Peddi and colleagues. BY FEEL framed the inside of the bowl from the second view, muted the film, resampled frames and added a teaching example. The words are our interpretation. The cook did not confirm them.'
export function clipSource(){
  const media=document.getElementById('kitchenExample')
  if(!media)return null
  const {reel,lesson}=JSON.parse(media.textContent)
  return {reel,lesson:openTransfer(lesson)}
}
// These choices are fictional interpretations. They do not come from the
// individual in the film. Both cooks get the same words and pictures.
export function spoonExample(source){
  const demo=structuredClone(source)
  demo.title='One spoon, two decisions'
  demo.moments[0].replay.calls={
    v:1,move:'Begin the next scoop.',
    sets:[
      {answers:[[5,false],[8,true],[6,true],[4,false],[7,true]],spot:[270,630],shape:'once',
        sign:'I go again at the first glint of metal. I like small folds.'},
      {answers:[[5,false],[8,false],[9,false],[10,true],[11,true]],spot:[390,731],shape:'once',
        sign:'I wait until I can see the curve of the spoon again. I want one full fold.'}
    ]
  }
  return demo
}
export function fleetingExample(source){
  const demo=structuredClone(source)
  demo.title='Catch the lift'
  demo.moments[0].replay.calls={
    v:2,move:'Turn the scoop back into the corn.',
    sets:[{answers:[[5,-1],[8,0],[6,0],[10,1],[9,0]],shape:'once',
      sign:'I turn just as the metal peeks through. By the time I see the whole curve, the corn has already fallen.'}]
  }
  return demo
}
export function creditBlock(){
  return `<details class="attribution"><summary>About this recording</summary><p class="small">${clipCredit}</p><p class="small">The clip and derived frames are licensed under Apache 2.0. See the license included in this file.</p>
  ${typeof clipLicense==='string'?`<details><summary>Apache License 2.0</summary><pre style="white-space:pre-wrap;font-size:.8rem">${esc(clipLicense)}</pre></details>`:''}</details>`
}
