import {$,esc,btn,bind} from './ui.mjs'
import {frame} from './book.mjs'
import {passQuiz,passRecord} from './pass-view.mjs'
import {predictPair} from './pair-check.mjs'

// Later pictures from the same licensed take. The embedded lesson keeps
// only the first pair. Mirroring is a presentation of the second exercise.
export const scoopFrames=images=>[35,36,25,26].map(i=>frame(images[i]))
export function laterScoop(a,images){
  if(!Array.isArray(images)||images.length!==4||new Set(images).size!==4)return null
  const mark=(x,y)=>({tip:[271-x,y],base:[234,110]})
  const passes=[
    {before:mark(155,137),now:mark(128,112),gap:125,images:images.slice(0,2).map(frame)},
    {before:mark(94,158),now:mark(140,117),gap:125,images:images.slice(2).map(frame)}
  ]
  const choice=predictPair(a,passes,272,220)
  if(choice===null)return null
  return {part:'the spoon',landmark:'the right edge',rule:'direction',w:272,h:220,
    passes:[passes[choice],passes[1-choice]]}
}
export function rehearseScoop(root,m,images,back){
  const approach=laterScoop(m.approach,images)
  if(!approach)return back()
  root.innerHTML=`<div class="stack tight"><p class="note">The bowl is mirrored. These are later strokes in the same recording. Can you use the same cue?</p>
    <div class="mirroredScoop" id="secondQuestion"></div>
    ${btn('Back to the lesson','exitScoop','link')}</div>`
  const q=$('#secondQuestion',root)
  function focus(){
    $('h2',q).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function answer(ok,key){
    q.innerHTML=`<div class="sheet stack tight">
      <h2 tabindex="-1">${ok?'You followed the change in the gap':'Watch the space between the marks'}</h2>
      <p>The rule picks <strong>${esc(key)}</strong>. The spoon now moves to the right as the gap closes. In the first view it moved left.</p>
      ${passRecord(approach,true)}
      <p class="small">These are hand-marked examples. This check compares the direction you chose with the example rule. It can’t tell whether you can perform the move.</p>
      ${btn('Return to my lesson','backScoop','primary')}</div>`
    bind({backScoop:back},q)
    focus()
  }
  passQuiz(q,{...m,approach},answer,true)
  bind({exitScoop:back},root)
  focus()
}
