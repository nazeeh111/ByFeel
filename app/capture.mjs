import {$,$$,esc,btn,stamp,field,bind,choiceList,errorAt,panelError,frames,tell,icon} from './ui.mjs'
import {recipe,cueNames,responseNames,checkedLesson} from './book.mjs'
import {labels,prompts,readTake,seek,still} from './signals.mjs'
import {glassEditor} from './glass-teach.mjs'
import {glassRecord} from './glass-view.mjs'
import {readerInstalled,canReadMovie,readMovie} from './software.mjs'
import {openReel,cameraPlayer} from './film.mjs'
import {discardStills} from './last.mjs'
import {catchMoment,lookBack} from './last-view.mjs'
import {editColor,showPalette} from './color.mjs'
import {audible,offerAudio} from './ear.mjs'
import {decisionPage,callRecord,callCss} from './decision.mjs'
import {keepLine} from './keep-line.mjs'
import {placeRecord} from './place-view.mjs'
import {teachPass} from './rewind.mjs'
import {passRecord} from './pass-view.mjs'
import {replayEditor,replayBlock,wireReplays,chooseReplay} from './replay.mjs'
import {creditBlock} from './example.mjs'
import {motionEditor} from './rehearsal.mjs'
import {sampleEditor} from './gauge.mjs'
import {interview} from './contrast.mjs'
import {showChange,visualCue} from './show.mjs'
import {trackPour,atPour} from './pour.mjs'
import {traceDisplay,waterInstruction,waterGuide} from './water.mjs'
import {fourView} from './four-view.mjs'

const sensePrompt={
  sight:['What did you see?','The line stays open for one breath.'],
  sound:['What changed in the sound?','The spoon starts to scrape instead of splash.'],
  touch:['What did your hand feel?','The spoon meets a little resistance on the turn.'],
  smell:['What reached you first?','A nutty smell just as the sharp smell fades.'],
  timing:['What starts the count, and how long?','Count from the first complete turn.'],
  show:['What should the learner watch in the pictures?','Watch the edge of the fold.']
}
function lessonFields(l,optional=false) {
  return `<div class="pair collapse">${field('title','What are you making?',l.title,'e.g. Lemon yogurt sauce',90,false,!optional)}
    ${field('by','Whose way? (optional)',l.by,'A nickname is enough',60)}</div>
    ${field('instruction',optional?'What does the recipe say? (optional)':'What do the written instructions say?',l.instruction,'e.g. Add water until it feels right.',900,true,!optional)}`
}
function momentFields(m) {
  const [label,hint]=sensePrompt[m.sense]
  return `<label>What did you rely on?<select name="sense">${choiceList(cueNames,m.sense)}</select></label>
    <label><span class="cuePrompt">${label}</span><textarea name="cue" maxlength="480" rows="2" placeholder="${esc(hint)}" required>${esc(m.cue)}</textarea></label>
    ${field('action','What do you do when that happens?',m.action,'e.g. Stop stirring and lift the spoon.',480,true,true)}
    <label>If the usual time has passed but the sign is missing…
      <select name="change">${choiceList(responseNames,m.change)}</select></label>
    <div class="adaptRow">${field('adapt','What would you check or change? (optional)',m.adapt,'e.g. Try a small portion first.',480,true)}</div>
    <details ${m.early||m.late?'open':''}><summary>How can you tell it’s too soon or too late?</summary>
      <div class="stack tight">${field('early','Too soon (optional)',m.early,'e.g. It drops in clumps.')}
        ${field('late','Too far (optional)',m.late,'e.g. The spoon comes out clean.')}</div></details>`
}
function wireMoment(el){
  const sense=$('[name=sense]',el),cue=$('[name=cue]',el),change=$('[name=change]',el)
  sense.onchange=()=>{
    const [title,example]=sensePrompt[sense.value]
    $('.cuePrompt',el).textContent=title
    cue.placeholder=example
  }
  change.onchange=()=>{
    const more=$('[name=adapt]',el)
    more.required=change.value==='other'
    more.parentElement.firstChild.textContent=({
      wait:'If it takes longer here, what should I check? (optional)',
      clock:'When should I start counting? (optional)',
      other:'What decides it instead?',
      unknown:'What would you need to observe next time? (optional)'
    })[change.value]
  }
  change.onchange()
}
const readMoment=el=>Object.fromEntries(['sense','cue','action','change','adapt','early','late'].map(k=>[k,$(`[name="${k}"]`,el).value.trim()]))
const readFields=el=>Object.fromEntries(['title','by','instruction'].map(k=>[k,$(`[name="${k}"]`,el).value.trim()]))
const subtitle=(heading,copy)=>`<div class="heading"><div><h1 tabindex="-1">${esc(heading)}</h1><p>${esc(copy)}</p></div></div>`

export function editLesson(root,source,finish,cancel){
  const draft=structuredClone(source)
  const {id,...l}=draft
  root.className='page narrow'
  root.innerHTML=subtitle('Edit this lesson','Change the wording or remove pictures. A saved copy elsewhere will stay as it was.')+`
    <form class="stack loose" id="edit"><div class="stack">${lessonFields(l)}</div>
      ${l.moments.map((m,i)=>`<section class="sheet stack editMoment"><h2>Moment ${i+1} ${m.at!==null?'· '+stamp(m.at):''}</h2>
        ${frames(m)}${m.replay?replayBlock(m.replay,m.cue)+'<label class="check"><input name="removeReplay" type="checkbox">Remove the replay'+(m.replay.calls?' and its picture answers':'')+'</label>':''}${m.stills.length?'<label class="check"><input name="remove" type="checkbox">Remove these pictures</label>':''}
        ${m.replay?.calls?'<label class="check"><input name="removeCalls" type="checkbox">Remove the picture answers, notes, marks and any closer views</label>':''}
        ${m.sound?audible(m)+'<label class="check"><input name="removeSound" type="checkbox">Remove sound and caption</label>':''}
        ${m.place?placeRecord(m.place)+'<label class="check"><input name="removePlace" type="checkbox">Remove this line comparison</label><p class="small">Changing the cue or action also removes the guide. Check the words if you want to remove measurements.</p>':''}
        ${m.approach?passRecord(m.approach)+'<label class="check"><input name="removePass" type="checkbox">Remove these four pictures, marks and choices</label><p class="small">Changing the cue or action also removes the comparison. Check the written cue for any details you want to remove.</p>':''}
        ${momentFields(m)}<details><summary>Movement</summary><div class="editMotion"></div></details><details><summary>Color</summary><div class="editColor"></div></details>
        ${m.place||m.approach?'':'<details><summary>Fill level</summary><div class="editGlass"></div></details>'}
        ${m.second||m.replies?.length?'<p class="small">Changing the sign, action or timing rule will clear the related what-if answers. You can ask again on the lesson page.</p>':''}
        ${m.rise!==undefined?`<label class="check"><input name="removeRise" type="checkbox">Remove the sound estimate (${m.rise}%)</label>`:''}</section>`).join('')}
      <div id="editSamples" ${l.kind==='open'?'hidden':''}></div>
      ${panelError}<div class="actions"><button class="primary">Apply edits</button>${btn('Cancel','cancel')}</div>
    </form>`
  $$('.editMoment',root).forEach((node,i)=>{wireMoment(node);motionEditor($('.editMotion',node),l.moments[i],null);editColor($('.editColor',node),l.moments[i]);if($('.editGlass',node))glassEditor($('.editGlass',node),l.moments[i])})
  wireReplays(root,l.moments)
  if(l.kind==='yogurt')sampleEditor($('#editSamples'),l)
  bind({cancel},root)
  $('#edit').onsubmit=e=>{
    e.preventDefault()
    const changes=$$('.editMoment',root).map((el,i)=>{
      const source=l.moments[i]
      const m={...source,...readMoment(el),stills:$('[name=remove]',el)?.checked?[]:source.stills}
      if(['cue','action','change','sense','adapt'].some(k=>m[k]!==source[k])){delete m.replies;delete m.second}
      if($('[name=remove]',el)?.checked)delete m.judged
      if($('[name=removeRise]',el)?.checked)delete m.rise
      if($('[name=removePlace]',el)?.checked||m.cue!==source.cue||m.action!==source.action)delete m.place
      if($('[name=removePass]',el)?.checked||m.cue!==source.cue||m.action!==source.action)delete m.approach
      if($('[name=removeSound]',el)?.checked){delete m.sound;delete m.caption}
      if($('[name=removeReplay]',el)?.checked)delete m.replay
      else if($('[name=removeCalls]',el)?.checked)delete m.replay.calls
      return m
    })
    try{finish({id,...checkedLesson({...l,...readFields(root),moments:changes})})}
    catch(err){errorAt($('.error[role=alert]',root),err.message)}
  }
}

export function beginCapture(root,finish,guard,training=null,checking=false){
  const draft={title:'',by:'',kind:'open',instruction:'',moments:[],samples:[],example:false}
  let readerAbort=null,opening, file=null,mediaURL='',abort=null,alive=true,video=null,picks=[],readout='',blocked=false
  let retainedAudio=null,trace=null,marker=null,near=null,reason='manual'
  let cancelCamera=null,livePassage=null,clearPick=null
  const dispose=()=>{
    alive=false
    release()
  }
  function release(){
    clearTimeout(opening)
    cancelCamera?.();cancelCamera=null
    readerAbort?.abort();readerAbort=null
    abort?.abort()
    if(video){
      video.onloadedmetadata=video.onerror=video.ontimeupdate=null
      video.pause()
      if(video.tagName==='CANVAS'){video.width=0;video.height=0}
      video.removeAttribute('src');video.load();video=null
    }
    if(livePassage)discardStills(livePassage.rows)
    clearPick=null;livePassage=null
    if(mediaURL)URL.revokeObjectURL(mediaURL)
    mediaURL='';file=null;retainedAudio=null;trace=null
  }
  function top(){
    const h=$('h1',root)
    h?.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function intro(){
    root.className='page narrow'
    root.innerHTML=(checking?subtitle('Check your timing','Use a new recording of your own attempt. Pick a short passage around the change, then choose Check my timing.'):subtitle('Keep a skill','Choose a recording or start with a memory. You can name the lesson later.'))+
      `<form class="stack" id="setup">
        <div class="sheet stack tight">
          <div class="row"><h2>Start with a video</h2><span class="kicker">${icon('lock')} On this device</span></div>
          <p class="small">With everyone’s permission, film hands and the work surface. Include a few seconds before and after the change. The original won’t be saved. Keep only the pictures or short sounds you choose.</p>
          <label>${checking?'Video of your attempt':'Video (optional)'}<input type="file" accept="video/*,.byfeelclip" id="clip" ${checking?'required':''}></label>
          ${checking?'':`<div id="cameraOption" class="stack tight">
            ${btn('Catch a moment','openCamera','secondary','film')}
            <p class="small">Use your camera on this device. Tap just after it happens. Look back up to six seconds without sound.</p>
          </div>`}
          <div id="clipInfo" hidden><label class="check"><input type="checkbox" id="consent">I have permission to use this recording.</label>
            ${readerInstalled()?`<div id="readerOptions" hidden class="stack tight">
              <label class="check"><input type="checkbox" id="forceReader">Focus on a short excerpt with the built-in reader</label>
              <label id="readerFrom" hidden>Start in seconds<input type="number" id="readerStart" inputmode="decimal" step=".1" min="0" max="86399" value="0"></label>
              <p class="small">If the browser can’t scan your movie, BY FEEL can read up to 20 seconds here. The excerpt starts at zero unless you choose a different start.</p>
            </div>`:''}${btn('Remove video','unpick','link')}</div>
        </div>
        ${checking?'':btn('Mark a line in a photo','photoLine','secondary','edit')}
        <label>What are you preserving?<select name="kind"><option value="open">Any cooking or craft skill</option><option value="yogurt">Yogurt sauce with a spoon test</option><option value="water">Cool water pour with a sound check</option></select></label>
        ${lessonFields(draft,true)}
        <p class="small" id="waterHelp" hidden>${waterGuide} Choose a video with clear sound for the optional estimate.</p>
        <p class="small" id="yogurtHelp" hidden>Keep the written instruction the same for each cook. Later, you can record how far a spoonful spreads and test it in a new kitchen.</p>
        ${panelError}
        <div class="actions"><button class="primary" id="startButton">${checking?'Find moments':'Describe a moment'} ${icon('arrow')}</button></div>
      </form>`
    const setup=$('#setup'),clip=$('#clip'),consent=$('#consent')
    setup.oninput=()=>guard(true)
    const photoOption=()=>{
      const b=$('[data-act=photoLine]',root)
      if(b)b.hidden=!!clip.files[0]||setup.elements.kind.value!=='open'
      const camera=$('#cameraOption',root)
      if(camera)camera.hidden=!!clip.files[0]||setup.elements.kind.value==='water'
    }
    function clipChanged(){
      photoOption()
      const added=!!clip.files[0]
      $('#clipInfo').hidden=!added
      consent.checked=false;consent.required=added
      const reader=$('#forceReader')
      if(reader){
        reader.checked=false
        $('#readerOptions').hidden=!canReadMovie(clip.files[0])
        reader.onchange=()=>{
          $('#readerFrom').hidden=!reader.checked
          $('#readerStart').disabled=!reader.checked
        }
        reader.onchange()
      }
      $('#startButton').innerHTML=(added||checking?'Find moments':'Describe a moment')+' '+icon('arrow')
    }
    clip.onchange=clipChanged
    function openCamera(){
      if(clip.files.length||checking||setup.elements.kind.value==='water')return
      cancelCamera=catchMoment((rows,index)=>{
        cancelCamera=null
        if(!alive||!setup.isConnected){discardStills(rows);return}
        const info=readFields(root)
        if(!info.title)info.title='A kitchen moment'
        if(!info.instruction)info.instruction='Watch for the change the maker points out.'
        guard(true)
        Object.assign(draft,info,{kind:setup.elements.kind.value})
        livePassage={rows,index}
        file={name:'',size:0}
        stage()
      })
    }
    bind({openCamera,unpick:()=>{clip.value='';clipChanged()},photoLine:()=>keepLine(null,m=>{
      if(!alive)return
      const info=readFields(root)
      if(!info.title)info.title='A kitchen moment'
      if(!info.instruction)info.instruction='Show where the line goes on a different sheet.'
      const lesson=checkedLesson({...draft,...info,kind:'open',moments:[m]})
      guard(true);Object.assign(draft,lesson)
      stage(null,0,true)
    })},root)
    setup.elements.kind.onchange=()=>{
      photoOption()
      const category=setup.elements.kind.value
      $('#yogurtHelp').hidden=category!=='yogurt'
      $('#waterHelp').hidden=category!=='water'
      const title=setup.elements.title,instruction=setup.elements.instruction
      if(['Yogurt sauce','Water pour',''].includes(title.value))title.value=category==='water'?'Water pour':category==='yogurt'?'Yogurt sauce':''
      if([waterInstruction,recipe,''].includes(instruction.value))instruction.value=category==='water'?waterInstruction:category==='yogurt'?recipe:''
    }
    setup.onsubmit=e=>{
      e.preventDefault()
      const info=readFields(root)
      if(!info.title)info.title='A kitchen moment'
      if(!info.instruction)info.instruction='Watch for the change the maker points out.'
      file=clip.files[0]||null
      if(file && (!consent.checked || file.size>1024*1024*1024))
        return errorAt($('.error',root),'Confirm permission and choose a clip up to 1 GB, or continue from memory.')
      guard(true)
      Object.assign(draft,info,{kind:setup.elements.kind.value})
      if(file&&$('#forceReader')?.checked)readExcerpt(Number($('#readerStart').value))
      else stage()
    }
  }
  async function readExcerpt(start){
    const original=file
    release()
    file=original
    marker=near=null;reason='manual';picks=[]
    const request=readerAbort=new AbortController()
    root.className='page narrow'
    root.innerHTML=subtitle('Reading this excerpt','Working on this device. Reading a movie can take several minutes.')+
      `<section class="sheet stack"><p role="status" id="reading">Opening the built-in reader…</p>
       <p class="small">Up to 20 seconds from ${stamp(start)}. Times in this lesson run from the start of the excerpt. You can choose another part by going back.</p>
       ${panelError}<div class="actions">${btn('Go back','retryClip','secondary','back')}${btn('Continue from memory','fromWords','plain')}</div></section>`
    top()
    bind({retryClip:retryVideo,fromWords:()=>{release();stage()}},root)
    try{
      const reel=await readMovie(original,start,request.signal,step=>{
        if(request.signal.aborted)return
        $('#reading').textContent=typeof step==='string'?({
          unpacking:'Preparing the local reader…',starting:'Starting the video reader…',
          reading:'Opening the file in memory…',decoding:'Reading the first frames…',
          frames:'Preparing your timeline…'
        })[step]||'Reading frames…':step?'Read '+step+(step===1?' second…':' seconds…'):'Reading frames…'
      })
      if(alive&&!request.signal.aborted)stage(reel,start)
    }catch(e){
      if(!alive||request.signal.aborted)return
      $('#reading').textContent='Couldn’t open that part.'
      errorAt($('.error',root),e.message)
    }
  }
  function retryVideo(){
    release();intro()
    $('#setup').elements.kind.value=draft.kind
    $('#setup').elements.kind.onchange()
    top()
  }
  async function stage(excerpt=null,offset=0,readyLesson=false){
    root.className=file?'page':'page narrow'
    root.innerHTML=`<div id="stageTitle"></div><div class="${file?'grid work':''}"><div class="six stack" id="footage" ${file?'':'hidden'}>
      <video id="take" controls playsinline muted preload="auto" aria-label="Your private recording"></video>
      <div class="actions" id="momentTools" hidden></div>
      <div class="stack tight" id="controls" hidden>
        <div id="reelControls" class="row" hidden>${btn('Play','playReel','plain','play')}${btn('Pause','pauseReel','plain')}<span class="small">Silent · 8 frames per second</span></div>
        <div class="row">${btn('− 0.2 s','backFrame','secondary')}<output id="playTime">0:00.0</output>${btn('+ 0.2 s','forwardFrame','secondary')}</div>
        <label>Move through your clip<input type="range" id="scrub" aria-label="Video position" min="0" step=".02" value="0"></label>
        <div class="actions">${btn('Replay last 3 s','replay','plain','play')}${btn('Scan around here','zoom','plain')}</div>
        ${btn('Look back 6 seconds','lookBack','secondary','film')}
      </div><div id="loading" class="stack tight"><p id="loadingLabel" role="status">Opening your recording…</p>
        <progress max="100" id="progress" aria-label="Scan progress"></progress>${btn('Choose by hand','stopScan','secondary')}</div>
      <p class="small" id="readout"></p><div id="pitchPanel" class="stack tight sheet" hidden></div>
      <p class="error" id="mediaError" role="alert" hidden></p>
      <div class="actions" id="mediaActions" hidden>${btn('Choose a different video','retryClip','secondary')}</div>
      <div class="actions">${btn('Set video aside','setAside','link')}</div>
      </div><section class="six stack" id="questions"></section></div>`
    $('#stageTitle').innerHTML=subtitle('Find the change','Which moment deserves a closer look?')
    top()
    if(!file){if(readyLesson)review();else describe();return}
    const fromReel=!!livePassage||!!excerpt||!!training||file.name?.toLowerCase().endsWith('.byfeelclip')
    video=$('#take')
    const initial=video
    $('#loading [data-act=stopScan]').disabled=true
    function setAside(){
      release();marker=near=null;reason='manual';$('#footage').hidden=true
      root.className='page narrow';$('.grid',root).className='';describe()
    }
    function fail(){
      if(!alive||!video)return
      clearTimeout(opening)
      abort?.abort()
      video.onloadedmetadata=video.onerror=null
      if(!fromReel&&!draft.moments.length&&!$('#describe',root)&&canReadMovie(file))return readExcerpt(0)
      $('#loading').hidden=true
      $('#mediaActions').hidden=!!training||draft.moments.length>0||!!$('#describe')
      errorAt($('#mediaError'),fromReel?'This frame file could not be opened. Try another video or work from memory.':
        'This browser could not read the clip. Try a shorter H.264 MP4, a local BY FEEL frame file, or continue from memory.')
    }
    bind({setAside,retryClip:retryVideo},root)
    if(fromReel){
      try{
        if(!excerpt&&!training&&file.size>10000000)throw Error('Frame file too large.')
        const strip=livePassage?cameraPlayer(livePassage.rows):await openReel(excerpt??(training?training.reel:JSON.parse(await file.text())))
        if(!alive||video!==initial)return
        initial.replaceWith(strip)
        video=strip;video.id='take'
        $('#reelControls').hidden=false
        if(livePassage)$('#reelControls .small').textContent='Camera off · Silent · Timing is approximate'
        if(strip.localSound)$('#reelControls .small').textContent='Muted · sound available at each moment'
        if(excerpt){
          $('#reelControls .small').textContent+=` · ${stamp(strip.duration)} excerpt from ${stamp(offset)}`
          $('#mediaActions').hidden=draft.moments.length>0
        }
      }catch{if(video===initial)fail();return}
    }else mediaURL=URL.createObjectURL(file)
    const slider=$('#scrub')
    const time=()=>{if(alive&&video?.isConnected&&slider.isConnected){
      $('#playTime').textContent=stamp(video.currentTime);slider.value=video.currentTime
      if(trace?.ok)$('#pitchPanel').innerHTML=traceDisplay(trace,video.currentTime)
    }}
    video.ontimeupdate=time
    slider.oninput=()=>{video.pause();video.currentTime=+slider.value;time()}
    function move(dt){
      video.pause();video.currentTime=Math.max(0,Math.min(video.duration-.02,video.currentTime+dt));time()
    }
    let replayEnd=null
    video.addEventListener('timeupdate',()=>{
      if(video && replayEnd!==null && video.currentTime>=replayEnd){video.pause();replayEnd=null}
    })
    bind({
      backFrame:()=>move(-.2),forwardFrame:()=>move(.2),
      playReel:()=>{replayEnd=null;video.play()},pauseReel:()=>video.pause(),
      lookBack:()=>{
        replayEnd=null
        lookBack(video,t=>{
          if(!alive||!video)return
          video.currentTime=t;time()
          if(!$('#describe',root)&&$('[data-act=mark]',root)){
            clearPick?.()
            focusPicture()
          }else tell('At your picture.')
        })
      },
      replay:()=>{
        replayEnd=marker??video.currentTime
        if(replayEnd<.2)replayEnd=Math.min(video.duration,3)
        video.currentTime=Math.max(0,replayEnd-3)
        video.play().catch(()=>tell('Press play to replay.'))
      },
      zoom:()=>{const x=video.currentTime;scan(Math.max(0,x-8),Math.min(video.duration,x+8))},
      stopScan:()=>{abort?.abort();ready('Scan skipped. Choose the moment yourself.')}
    },root)
    video.onerror=fail
    video.onloadedmetadata=()=>{
      clearTimeout(opening)
      if(!video || !Number.isFinite(video.duration)||video.duration<=0||video.duration>=86400)return fail()
      slider.max=Math.max(0,video.duration-.02)
      $('#loading [data-act=stopScan]').disabled=false
      if(livePassage){
        const {rows,index}=livePassage
        video.currentTime=(rows[index].at-rows[0].at)/1000
        picks=[];time()
        ready('At your chosen picture. Only the last few seconds remain in memory.')
        focusPicture()
      }else scan(0,video.duration)
    }
    if(fromReel)video.onloadedmetadata()
    else{
      opening=setTimeout(fail,12000)
      video.src=mediaURL;video.load()
    }
  }

  async function scan(a,b){
    if(!video || blocked)return
    trace=null;retainedAudio=null;$('#pitchPanel').hidden=true
    abort?.abort()
    const ctrl=abort=new AbortController()
    picks=[];video.pause()
    releaseTools()
    $('#controls').hidden=true;$('#loading').hidden=false
    $('#progress').value=0;$('#questions').replaceChildren()
    $('#loadingLabel').textContent='Checking for changes on this device…'
    // The playback controls remain independent of decoding and frame sampling.
    const scanner=video.copyReel?video.copyReel():document.createElement('video')
    try{
      if(!scanner.copyReel)await new Promise((resolve,reject)=>{
        scanner.muted=true;scanner.playsInline=true;scanner.preload='auto'
        const done=err=>{clearTimeout(timer);err?reject(err):resolve()}
        const timer=setTimeout(()=>done(Error('Frame reading took too long.')),10000)
        scanner.onloadedmetadata=()=>{if(scanner.readyState>=2)done()}
        scanner.onloadeddata=()=>done()
        scanner.onerror=()=>done(Error('This clip cannot be scanned.'))
        ctrl.signal.addEventListener('abort',()=>done(Error('Stopped')),{once:true})
        scanner.src=mediaURL;scanner.load()
      })
      const r=await readTake(scanner,scanner.copyReel?null:file,a,b,ctrl.signal,pct=>{if(!ctrl.signal.aborted)$('#progress').value=pct},sound=>{
        retainedAudio=sound
        if(draft.kind==='water' && sound)trace=trackPour(sound.data,sound.rate)
      })
      if(!alive || ctrl.signal.aborted)return
      picks=r.picks
      const source=r.sound?'Picture and sound':'Picture only'
      ready(`${source} · about ${Math.max(.1,r.dt).toFixed(1)} s between frames. ${r.dt>1?'Scan around a shorter moment for more detail.':''}`)
    }catch(err){
      if(alive&&!ctrl.signal.aborted){
        if(!scanner.copyReel&&!draft.moments.length&&canReadMovie(file))return readExcerpt(a)
        ready('Could not finish this scan. Choose a moment by hand or try a shorter recording.')
      }
    }finally{
      scanner.onloadedmetadata=scanner.onloadeddata=scanner.onerror=null;scanner.remove()
      scanner.removeAttribute('src');scanner.load()
    }
  }
  function releaseTools(){
    const tools=$('#momentTools',root)
    if(tools){tools.hidden=true;tools.replaceChildren()}
    const look=$('[data-act=lookBack]',root)
    if(look)look.hidden=true
  }
  function focusPicture(){
    const tools=$('#momentTools',root)
    if(!tools)return
    $('#stageTitle').innerHTML=subtitle('Here’s your moment','Keep it now, or adjust the time below.')
    if(!tools.hidden){top();return}
    for(const key of ['mark',checking?'askClip':'fourClip']){
      const b=$('[data-act="'+key+'"]',root)
      if(!b)continue
      if(b.nextElementSibling?.tagName==='P')b.nextElementSibling.hidden=true
      tools.append(b)
    }
    tools.hidden=false
    if(!picks.length){
      $('#questions h2',root).textContent='More ways to look'
      $('#questions h2',root).nextElementSibling.hidden=true
      $('.picks',root).hidden=true
      const rule=$('#questions hr',root)
      if(rule)rule.hidden=true
    }
    top()
  }
  function ready(msg){
    releaseTools()
    $('[data-act=lookBack]',root).hidden=false
    readout=msg
    $('#loading').hidden=true
    $('#controls').hidden=false
    $('#readout').textContent=readout
    if(draft.kind==='water'){
      $('#pitchPanel').hidden=false
      $('#pitchPanel').innerHTML=traceDisplay(trace,video.currentTime)
    }
    $('#stageTitle').innerHTML=subtitle('Find the change','Replay a suggestion or choose your own moment.')
    const q=$('#questions')
    q.innerHTML=`<div class="sheet stack">
      <h2>${picks.length?'Worth a second look':'You choose the moment'}</h2>
      <p>${picks.length?'These changes might be a pause, a camera movement or a real decision. Check them with the maker.':'Move through the recording until you reach a decision you want to keep.'}</p>
      <div class="picks">${picks.map((p,i)=>`<div class="pick"><button class="secondary" data-pick="${i}">${stamp(p.time)} · ${labels[p.reason]}</button>
        <button class="plain" data-dismiss="${i}" aria-label="Dismiss suggestion at ${stamp(p.time)}">${icon('close')}</button></div>`).join('')}</div>
      ${btn('Use this moment','mark','primary','check')}
      <p class="small">Show a difference or put it into words. You can keep up to eight decisions.</p>
      ${video.duration>=.5?`<hr>${btn(checking?'Check my timing':'Ask with pictures','askClip',checking?'primary':'secondary','film')}
      <p class="small">Choose one move and crop a short sequence. Preserve a maker’s judgment or let someone check your attempt without seeing your choice.</p>`:''}
      ${!checking&&video.duration>=.5?`${btn('Compare four pictures','fourClip','secondary','film')}
      <p class="small">Keep this moment and three others. Let someone find a difference in their own words.</p>
      ${btn('Find another pass','passes','secondary','film')}
      <p class="small">Does a tool cross the same spot twice? Mark one pass and look for the other.</p>`:''}
      ${!checking&&draft.kind==='open'?`${btn('Mark a line','filmLine','secondary','edit')}
      <p class="small">Keep a crease or filling line. Show how it moves when the sheet changes size.</p>`:''}
      ${training?creditBlock():''}
    </div>`
    let selected=null
    clearPick=()=>{
      selected=null
      $$('[data-pick]',q).forEach(k=>k.setAttribute('aria-pressed','false'))
    }
    $$('[data-dismiss]',q).forEach(b=>b.onclick=()=>{picks.splice(+b.dataset.dismiss,1);ready(msg)})
    $$('[data-pick]',q).forEach(b=>b.onclick=()=>{
      selected=picks[+b.dataset.pick]
      video.pause();video.currentTime=selected.time
      $$('[data-pick]',q).forEach(k=>k.setAttribute('aria-pressed',String(k===b)))
    })
    const addMark=editor=>{
      video.pause()
      editor(video,m=>{
        if(!alive)return
        const result=checkedLesson({...draft,moments:[m]})
        draft.moments.push(result.moments[0]);guard(true);review();top()
      })
    }
    const chooseStrip=compareFour=>{
      video.pause()
      const at=video.currentTime
      chooseReplay(video,at,(replay,probe)=>{
        if(!alive)return
        // Detach the working film and draft while another person answers.
        const previous=document.createDocumentFragment(),layout=root.className
        previous.append(...root.childNodes)
        root.className='page narrow'
        const resume=()=>{
          root.replaceChildren(previous);root.className=layout
          video.currentTime=at;top()
        }
        if(compareFour){
          fourView(root,{fromReplay:replay,credited:!!training,exit:resume,working:()=>guard(true)})
          return
        }
        decisionPage(root,replay,{
          probe,checking,example:!!training,move:training?'Begin the next scoop.':'',
          onExit:resume,onWorking:()=>guard(true),
          onKeep:calls=>{
            const moment={at,near:null,reason:'manual',sense:'show',
              cue:'Watch the movement and choose when you’d make the move.',
              action:calls.move,early:'',late:'',change:'unknown',adapt:'',stills:[],replay:{...replay,calls}}
            const result=checkedLesson({...draft,moments:[moment]})
            draft.moments.push(result.moments[0])
            resume();review()
          }
        })
      },true)
    }
    bind({passes:()=>addMark(teachPass),filmLine:()=>addMark(keepLine),askClip:()=>chooseStrip(false),
      fourClip:()=>chooseStrip(true),mark:()=>{
      video.pause()
      marker=video.currentTime
      reason=selected && Math.abs(marker-selected.time)<.12 ? selected.reason : 'manual'
      near=marker>.35 ? Math.max(0,marker-2) : null
      describe()
    }},q)
    if(picks.length)$('[data-pick]',q).click()
  }
  function describe(pair=null){
    releaseTools()
    const q=$('#questions')
    if(video){
      $('[data-act=zoom]').hidden=true
      $('[data-act=setAside]').hidden=true
      $('#mediaActions').hidden=true
    }
    $('#stageTitle').innerHTML=subtitle('What tipped you off?',marker!==null?stamp(marker)+' · '+prompts[reason]:'Think of the instant you changed what you were doing.')
    const rise=video?atPour(trace,marker):null
    const blank={sense:rise!==null||['louder','quieter'].includes(reason)?'sound':'sight',change:'unknown'}
    q.innerHTML=`<form id="describe" class="stack">
      ${video?`<div class="actions">${btn('Pick another moment','again','link','back')}
        ${marker>.35&&!pair?btn('Mark earlier contrast','near','plain'):''}</div><div class="small" id="nearLabel" role="status"></div>
        ${pair?frames({at:marker,near,stills:pair.stills,cue:'At the selected change',early:'Before the selected change'}):marker>.35?btn('I can show it better','point','secondary','film'):''}`:''}
      ${rise!==null?`<label class="check"><input name="rise" type="checkbox"><span>Keep an experimental sound estimate of ${rise}% through this rise. I checked the start and end against the water line.</span></label>`:''}
      ${video?'<details><summary>Keep a short replay</summary><div id="captureReplay"></div></details>':''}
      ${retainedAudio?'<div id="captureAudio"></div>':''}
      <details><summary>Show a fill level</summary><div id="captureGlass"></div></details>
      <details><summary>Keep a color</summary><div id="captureColor"></div></details>
      <details id="movement"><summary>Add the movement</summary><div id="captureMove"></div></details>
      ${momentFields(blank)}
      ${video?`<label class="check"><input name="pictures" type="checkbox"><span>Keep the selected ${near===null?'picture':'two pictures'} with permission
      <small style="display:block">Off by default. You’ll see the stills before saving. These pictures are separate from any silent replay.</small></span></label>`:''}
      ${panelError}<button type="submit" class="primary">Keep this moment</button>
    </form>`
    const form=$('#describe')
    wireMoment(form)
    const paths={}
    if(retainedAudio)offerAudio($('#captureAudio',form),retainedAudio,marker,item=>{
      if(!item){delete paths.sound;delete paths.caption}
      else Object.assign(paths,item)
    })
    if(video)replayEditor($('#captureReplay',form),()=>({video,at:marker}),r=>{
      if(r)paths.replay=r
      else delete paths.replay
    })
    const glassDefaults={}
    glassEditor($('#captureGlass',form),paths,()=>video?{video,at:marker}:null,text=>{
      for(const key of ['cue','action','adapt']){
        const el=form.elements[key]
        if(!el.value||el.value===glassDefaults[key])el.value=text?.[key]||''
        glassDefaults[key]=text?.[key]
      }
      if(text&&form.elements.change.value==='unknown'){form.elements.change.value='other';form.elements.change.onchange()}
      else if(!text&&form.elements.change.value==='other'&&!form.elements.adapt.value){form.elements.change.value='unknown';form.elements.change.onchange()}
    })
    editColor($('#captureColor',form),paths,()=>video?{video,at:marker,near}:null,()=>{
      if(paths.shade&&!form.elements.cue.value)form.elements.cue.value='Watch for the shade in the sample. Compare it under the same light.'
    })
    motionEditor($('#captureMove',form),paths,()=>video?{video,start:near,end:marker}:null,()=>{
      if(!paths.moves)return
      if(!form.elements.cue.value)form.elements.cue.value='Watch the path and where the hand changes direction.'
    })
    const showNear=()=>{if(pair)$('#nearLabel').textContent='The maker separated these two moments. The words below are optional to change.';else if(near!==null)$('#nearLabel').textContent='Before · '+stamp(near)+'   /   At the change · '+stamp(marker)+'. Move the video back and mark an earlier contrast to replace the first time.'}
    showNear()
    if(pair){
      form.elements.pictures.checked=true
      form.elements.sense.value='show'
      form.elements.sense.onchange()
      form.elements.cue.value=visualCue
      form.elements.action.value=pair.action
    }
    bind({point:()=>showChange(video,near,marker,result=>{
      marker=result.ready;near=result.early;reason='manual'
      describe(result)
    }),again:()=>{
      $('[data-act=zoom]').hidden=false;$('[data-act=setAside]').hidden=false
      ready(readout)
    },near:()=>{
      video.pause()
      if(video.currentTime>=marker-.1)return errorAt($('.error',form),'Move the recording back before the change first.')
      near=video.currentTime;showNear();$('.error',form).hidden=true
    }},q)
    form.onsubmit=async e=>{
      e.preventDefault()
      if(blocked)return
      const m={...readMoment(form),at:marker,near,reason,stills:[]}
      Object.assign(m,paths)
      if(pair&&form.elements.pictures.checked)m.judged=true
      if(rise!==null && form.elements.rise?.checked)m.rise=rise
      if(!m.cue||!m.action||(m.change==='other'&&!m.adapt))return errorAt($('.error',form),'Add the sign, your response and any deciding condition.')
      if(m.sense==='show'&&(!form.elements.pictures?.checked||near===null))
        return errorAt($('.error',form),'Showing a contrast needs two pictures. Choose a later moment and allow both pictures, or pick another sense.')
      try{
        blocked=true
        $$('button',form).forEach(b=>b.disabled=true)
        if(pair&&form.elements.pictures.checked)m.stills=pair.stills
        else if(video&&form.elements.pictures.checked){
          video.pause()
          for(const at of [marker,near].filter(x=>x!==null)){
            await seek(video,at,abort?.signal.aborted?undefined:abort?.signal)
            if(!alive)return
            m.stills.push(still(video))
          }
        }
        checkedLesson({...draft,moments:[m]})
        draft.moments.push(m)
        review()
      }catch(err){
        if(alive)errorAt($('.error',form),'Could not keep these pictures. Try a different frame, a shorter replay or words only.')
      }finally{blocked=false;$$('button',form).forEach(b=>b.disabled=false)}
    }
    top()
  }
  function review(){
    releaseTools()
    const copy='The recording will be released when you finish. Only the material shown below goes into your lesson.'
    $('#stageTitle').innerHTML=subtitle('Review your lesson',file?copy:'You can revise the words before you save or share.')
    const q=$('#questions')
    if(video) {
      video.pause()
      $('[data-act=zoom]').hidden=true
      $('[data-act=setAside]').hidden=true
      $('#mediaActions').hidden=true
    }
    q.innerHTML=`<details id="detailsReview" ${draft.title==='A kitchen moment'?'open':''}><summary>${esc(draft.title)} · Change title or instructions</summary>
      <div class="stack tight">${lessonFields(draft)}</div></details>
      ${draft.moments.map((m,i)=>`<section class="sheet stack tight"><h3>${i+1} · ${cueNames[m.sense]} ${stamp(m.at)}</h3>
      ${frames(m)}<p>${esc(m.cue)}</p><p>${esc(m.action)}</p>
      ${m.replay?replayBlock(m.replay,m.cue)+btn('Remove replay','unclip'+i,'link'):''}
      ${m.replay?.calls?`<details><summary>View picture choices</summary><style>${callCss}</style>${callRecord(m.replay)}</details>${btn('Remove picture answers','uncalls'+i,'link')}`:''}
      ${m.place?placeRecord(m.place)+btn('Remove line comparison','stripPlace'+i,'link'):''}
      ${m.approach?passRecord(m.approach)+btn('Remove paired passes','stripPass'+i,'link'):''}
      ${m.sound?audible(m)+btn('Remove sound','mute'+i,'link'):''}
      ${showPalette(m)}
      ${m.glass?glassRecord(m.glass)+btn('Remove comparison','stripGlass'+i,'link'):''}
      ${m.moves?.length?`<p class="small">${m.moves.length} movement ${m.moves.length===1?'path':'paths'} included</p>`:''}
      ${m.rise!==undefined?`<p class="small">Sound estimate · around ${m.rise}% through the rise</p>`:''}
      ${m.replies?.length?`<p class="small">${m.replies.length} what-if answers kept</p>`:''}
      ${btn('Ask a what-if question','interview'+i,'secondary','help')}
      ${[m.early,m.late,m.adapt].filter(Boolean).map(v=>`<p class="small">${esc(v)}</p>`).join('')}
      <div class="actions">${m.stills.length?btn('Remove pictures','strip'+i,'link'):''}
      ${btn('Remove moment','remove'+i,'plain','trash')}</div></section>`).join('')}
      ${draft.moments.length<8?btn('Add another moment','add','secondary','plus'):''}
      ${draft.kind==='yogurt'?'<div class="sheet" id="sampleEditor"></div>':''}
      ${panelError}${btn('Finish lesson','finish','primary','arrow')}
      <p class="small">Nothing is stored until you choose to save.</p>`
    wireReplays(q,draft.moments)
    const revise=$('#detailsReview',q)
    revise.oninput=()=>Object.assign(draft,readFields(revise))
    if(draft.kind==='yogurt')sampleEditor($('#sampleEditor'),draft)
    const add=()=>{
      marker=near=null;reason='manual'
      if(video){
        $('[data-act=zoom]').hidden=false;$('[data-act=setAside]').hidden=false
        ready(readout)
      }else describe()
      top()
    }
    const actions={add,finish:()=>{
      try{
        Object.assign(draft,readFields(revise))
        if(!draft.title||!draft.instruction){revise.open=true;throw Error('Add a title and instruction before finishing.')}
        const result=checkedLesson(draft)
        result.moments.sort((a,b)=>(a.at??Infinity)-(b.at??Infinity))
        finish(result)
      }catch(err){errorAt($('.error[role=alert]',q),err.message)}
    }}
    draft.moments.forEach((m,i)=>{
      actions['interview'+i]=()=>interview(m,review)
      actions['stripPlace'+i]=()=>{delete m.place;review()}
      actions['stripPass'+i]=()=>{delete m.approach;review()}
      actions['stripGlass'+i]=()=>{delete m.glass;review()}
      actions['mute'+i]=()=>{delete m.sound;delete m.caption;review()}
      actions['uncalls'+i]=()=>{delete m.replay.calls;review()}
      actions['unclip'+i]=()=>{delete m.replay;review()}
      actions['strip'+i]=()=>{m.stills=[];delete m.judged;if(m.sense==='show'){m.sense='sight';if(m.cue===visualCue)m.cue='The maker recognized a visual change. Ask them to show the difference.'}review()}
      actions['remove'+i]=()=>{draft.moments.splice(i,1);draft.moments.length?review():add()}
    })
    bind(actions,q)
    top()
  }
  if(training){
    file=training.reel
    Object.assign(draft,{title:'Folding the corn',instruction:training.lesson.instruction,example:true,credit:'captaincook4d'})
    guard(true);stage()
  }else intro()
  return dispose
}
