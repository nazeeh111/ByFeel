import {$,esc,btn,field,modal,errorAt} from './ui.mjs'
import {sheetCue,sheetNames,sheetBand} from './placement.mjs'
import {markSheet,sheetImage,sheetPicker,sheetFileControls,sheetDraw,sheetMarkup} from './sheet-canvas.mjs'
import {placeStep,placeQuestion,readDepth,placeInput} from './place-view.mjs'

// Only create a measurement when the maker endorses the inferred rule.
// Off-model answers go to a written cue without any automatic comparison.
export function keepLine(video,finish){
  const at=video?.currentTime??null
  const d=modal('Keep a line','<div class="placeFlow stack tight"></div>')
  const root=$('.placeFlow',d)
  let edge='',action='',adapt='',cue=''
  const finishMoment=place=>{
    const m={at,near:null,reason:'manual',sense:'sight',change:'unknown',early:'',late:'',stills:[],
      action,adapt,cue:place?sheetCue(place):cue,...(place?{place}:{})}
    try{finish(m);d.close()}
    catch(e){errorAt($('.error',root),e.message)}
  }
  function from(src){
    function annotate(){
      markSheet(root,src,{edge,done:({range,marks})=>{
        function question(){placeQuestion(d,range,confirm,other,annotate)}
        function other(){
          placeStep(d,`<h3>What else tells you where to stop?</h3>
            <p>Keep a cue in words. There won’t be an automatic line.</p>
            ${field('otherCue','What do you look for?',cue,'A little filling stays visible at the edge.',480,true)}
            ${field('otherAction','What do you do?',action,'Fold the dough here.',480,true)}
            ${btn('Keep these words','useWords','primary')}
            ${btn('Back to the drawing','backToSheet','link')}`,{
            backToSheet:question,useWords:()=>{
              action=$('[name=otherAction]',root).value.trim()
              cue=$('[name=otherCue]',root).value.trim()
              if(!action||!cue)return errorAt($('.error',root),'Give the learner a sign and a move.')
              finishMoment(null)
            }
          })
        }
        function confirm(choice){
          const needsSize=choice.rule!=='share'
          placeStep(d,`<h3>${sheetNames[choice.rule]}</h3>
            <p>That fits both marks. You know whether it holds for this skill.</p>
            ${sheetMarkup}
            <p class="small">Estimated range · ${sheetBand(range)} across. Green line · starting edge. The dashed guide assumes the corners are exact.</p>
            ${field('sheetEdge','What do you call the starting edge?',edge,'the short edge nearest me',70)}
            ${field('sheetAction','What do you do at this line?',action,'Press a crease here.',480,true)}
            ${needsSize?placeInput:''}
            ${field('sheetAdapt','What else would you check? (optional)',adapt,'Leave room for the filling.',480,true)}
            <label class="check"><input id="lineConsent" type="checkbox">This is how I decide. Keep my words, the rule, the measurement and my answer on the drawing. Leave out the picture and taps.</label>
            ${btn('Keep this moment','saveLine','primary')}
            ${btn('Something else matters','wordLine','plain')}
            ${btn('Check the drawing','backToSheet','link')}`,{
            backToSheet:()=>{remember();question()},wordLine:()=>{remember();other()},
            saveLine:()=>{
              remember()
              const depth=needsSize?readDepth(root):{}
              if(!depth)return
              if(!edge||!action)return errorAt($('.error',root),'Name the starting edge and what to do.')
              if(!$('#lineConsent',root).checked)return errorAt($('.error',root),'Check with the maker before keeping a rule.')
              finishMoment({v:1,edge,...range,...choice,...depth})
            }
          })
          function remember(){
            edge=$('[name=sheetEdge]',root).value.trim()
            action=$('[name=sheetAction]',root).value.trim()
            adapt=$('[name=sheetAdapt]',root).value.trim()
          }
          const frame=$('#sheetFrame',root)
          frame.removeAttribute('tabindex')
          frame.setAttribute('aria-label','The marked sheet. The line is about '+Math.round(range.mark/100)+'% from the green edge.')
          sheetDraw(frame,src,marks,range)
        }
        question()
      }})
      d.scrollTop=0
    }
    annotate()
  }
  if(video){
    video.pause()
    try{from(sheetImage(video))}
    catch(e){placeStep(d,'<h3>Choose a clear, still frame</h3><p>'+esc(e.message)+'</p>')}
  }else{
    placeStep(d,`<h3>Where does the fold go?</h3>
      <p>Mark the edge of a flat, rectangular sheet, then show where you would fold or stop spreading. Try another size to see what stays the same.</p>
      ${sheetFileControls}`)
    sheetPicker(root,d,from)
  }
}
