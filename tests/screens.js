// Tests for the packaged application inside a private native test WebView.
// All input is synthetic or from the licensed sample already in the package.
(() => {
  const $ = (s,root=document) => root.querySelector(s)
  const all = (s,root=document)=>Array.from(root.querySelectorAll(s))
  const ok=(v,msg)=>{if(!v)throw Error(msg)}
  const story=()=> $('main').innerText
  const check=s=>ok(story().includes(s),'Missing '+s+' in '+story().slice(0,110))
  const btn=(s,root=document)=>{
    const b=$(s,root)
    ok(b&&!b.disabled,'Missing or disabled '+s)
    b.click()
  }
  const act=(name,root)=>btn('[data-act="'+name+'"]',root)
  const nav=key=>{
    if($('#menu').getBoundingClientRect().width>0)btn('#menu')
    btn('nav [data-go="'+key+'"]')
  }
  const fill=(sel,val,root=document)=>{
    const el=$(sel,root)
    ok(el,'Missing input '+sel)
    el.value=val
    el.dispatchEvent(new Event('input',{bubbles:true}))
    el.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const submit=s=>$(s).requestSubmit()
  window.errorsForTest=[]
  window.readerMessages=[]
  const note=console.warn
  console.warn=(...args)=>{if(String(args[0]).startsWith('Local video reader'))readerMessages.push(args.join(' '));else note(...args)}
  window.addEventListener('error',e=>errorsForTest.push(e.message||'error'))
  window.addEventListener('unhandledrejection',e=>errorsForTest.push(String(e.reason)))
  window.cases={
    guidepick(){nav('practice');act('timingExample')},
    guideenter(){check('When would you do it?');btn('[data-position="8"]');act('setChoice');act('typeReturn')},
    guidefirst(){fill('[name=number]','267 561 918');submit('#readReply')},
    guidepour(){
      check('Where would you stop?')
      for(const level of [86,28,57]){fill('#level',level);act('stop')}
      check('Does this sound right?');check('Keep the same mix')
    },
    guideheight(){
      nav('glass');act('ok',$('dialog'))
      for(const level of [86,53,44]){fill('#level',level);act('stop')}
      check('Does this sound right?');check('Fill to the same fraction of the height')
    },
    guidefail(){
      nav('glass');act('ok',$('dialog'))
      for(const level of [86,28,38]){fill('#level',level);act('stop')}
      check('Keep the difference')
      ok(!$('[data-act=choose_balance]'),'unresolved suggestion')
    },
    guidecompare(){check('When would you make the move?');act('myCall')},
    guideswitch(){check('Can you switch cooks?');check('Same written instruction')},
    guidecorn(){check('Folding the corn');check('Watch the bowl of the spoon reappear')},
    guiderhythm(){check('Watch the pace');ok(all('.twinPads svg').length===2,'pair missing')},
    guideyogurt(){check('Yogurt sauce');check('Practice this move')},
    guideshade(){check('My morning toast');check('Compare a photo')},
    home(){
      check('What do you notice?')
      ok(all('img').every(i=>i.complete&&i.naturalWidth),'image missing')
      ok(document.fonts.check('16px "Instrument Sans"')&&document.fonts.check('52px "Instrument Serif"'),'font missing')
    },
    glass(){act('glass');check('Where would you stop?');ok($('[data-act=stop]').disabled,'answer primed')},
    line(){
      const area=$('#tapGlass')
      const rect=$('svg',area).getBoundingClientRect()
      ok(rect.width>150,'missing illustration')
      fill('#level',82);ok($('#lineReadout').textContent==='8.2 cm up','wrong level')
    },
    secondglass(){act('stop');check('Try it once more');ok($('#level').max==='82','unexpected question');fill('#level',28)},
    blindline(){
      act('stop');check('One last glass')
      ok(!$('#prediction')&&!story().includes('mix')&&!$('#tapGlass svg').getAttribute('aria-label').includes('5.7 cm'),'line leaked before checking')
      ok($('[data-act=stop]').disabled,'automatic approval')
      fill('#level',57)
    },
    matched(){act('stop');check('Does this sound right?');ok($('#prediction svg'),'no new context');check('Keep the same mix');$('.glassWhy').open=true},
    story(){act('choose_balance');check('Pass on this pour')},
    mylesson(){submit('#keepGlass');check('Lime cordial');check('Maker’s choice')},
    demo(){act('adaptGlass0');fill('#glassWidth',99);fill('#glassHeight',134);ok($('#glassTarget').innerText.includes('From the inside bottom'),'no target')},
    measureglass(){
      act('measureGlass',$('dialog'))
      for(const [k,x] of Object.entries({inside:12,base:6,first:2,knownY:6,knownV:169}))fill('[name='+k+']',x,$('dialog'))
      submit('#myGlass')
      ok($('#myLine').innerText.includes('estimated addition'),$('dialog').innerText.slice(-200))
    },
    savedglass(){act('done',$('dialog'));act('save');nav('home');btn('.entry');check('Keep the same mix')},
    rehearsal(){
      act('start');act('start')
      check('Where would the maker stop?')
      ok(!story().includes('Keep the same mix'),'premature explanation')
      fill('#level',49);act('stop')
      check('Your line is solid.');check('Keep the same mix')
    },
    without(){
      act('blindPour');check('Try it from memory')
      ok(!$('#tapGlass').innerHTML.includes('Original')&&!story().includes('Keep the same mix'),'reference leaked')
      fill('#level',53);act('stop');act('endRound');act('exit')
    },
    clearglass(){act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
    falseguess(){act('glass');fill('#level',138);act('stop');check('The lines tell a different story');act('uncertain');submit('#keepGlass');check('Left open by the maker');ok(!$('[data-act=adaptGlass0]'),'unconfirmed direction');nav('home');act('ok',$('dialog'))},
    offtarget(){
      act('glass');fill('#level',86);act('stop');fill('#level',28);act('stop');fill('#level',38);act('stop')
      check('Keep the difference')
      ok($('.glassWhy').textContent.includes('within 4%')&&$('.glassWhy svg').getAttribute('aria-label').includes('3.8 cm'),'earlier glass in verification')
      ok(!$('[data-act=choose_balance]'),'failed check still led to a rule')
    },
    keepdifference(){
      act('uncertain');submit('#keepGlass');check('This idea missed the mark')
      ok(!$('[data-act=adaptGlass0]'),'disagreement led to a suggestion')
      act('save');act('start');act('start')
      check('What did the maker choose?')
      ok(!$('#tapGlass svg').getAttribute('aria-label').includes('3.8 cm')&&!story().includes('3.8 cm'),'answer visible early')
    },
    learnexception(){
      fill('#level',39);act('stop');check('Two marks on one glass');check('The maker marked 3.8 cm')
    },
    leaveexception(){act('endRound');act('exit');act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
    lesson(){act('realLesson');check('Watch the bowl of the spoon');act('slow');act('slow');act('jump')},
    share(){act('share');ok($('#dialog').open,'cannot show dialog');ok(!$('#withReplay').checked&&!$('#withImages').checked,'sharing defaults')},
    privacy(){btn('#close');nav('privacy');check('On this device')},
    compare(){nav('compare');act('who1');fill('#scenario','2');check('54 mm');act('who0');check('too loose')},
    yogurt(){act('open');check('Mira’s dip');act('signs0');btn('dialog input[value="1"]');ok($('#reply').innerText.includes('move now'),'response')},
    spoonmeasure(){btn('#close');act('adapt');check('Try your yogurt');act('measure')},
    calibration(){
      for(const [i,v] of [28,44,36].entries()){
        if(i)act('measure')
        fill('[name=a]',v);fill('[name=b]',v)
        submit('#gauge')
      }
      check('Check the maker’s sign at 1 g')
    },
    recall(){
      nav('practice');act('recall');btn('[data-id=fold]')
      check('Put the screen away')
      ok(!story().includes('ribbon')&&!story().includes('36 mm'),'recall disclosure')
    },
    reflect(){
      act('return');fill('[name=noticed]','One breath');act('reveal')
      check('One breath');check('crease')
      btn('[name=result][value=different]');act('exit')
    },
    swirl(){nav('home');act('swirl');act('out');check('Start at the center')},
    correction(){
      act('points')
      const svg=$('svg.motionPad')
      for(const key of ['ArrowLeft','Enter','ArrowRight','ArrowRight','Enter','ArrowDown','ArrowDown','Enter']){
        svg.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
      }
      act('acceptMove');check('Attempt 1')
    },
    noguide(){act('blind');check('Work from memory');ok(!$('.reference polyline'),'hint leak')},
    capture(){nav('capture');check('Keep a skill')},
    memory(){
      fill('[name=title]','The soft fold');fill('[name=by]','Example');submit('#setup')
      fill('[name=cue]','The spoon leaves a line.')
      fill('[name=action]','Stop folding.')
      fill('[name=change]','wait');submit('#describe')
      check('Review your lesson')
    },
    interview(){act('interview0');ok($('#interview'),'interview missing');act('yes',$('dialog'));act('done',$('dialog'));act('finish');check('The soft fold')},
    save(){act('save');ok(!$('[data-act=save]'),'save failed '+story().slice(0,250));nav('home');check('The soft fold')},
    edit(){btn('.entry');act('edit');fill('[name=cue]','The spoon leaves a shallow line.');submit('#edit');act('save');check('shallow')},
    erase(){act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
    worker(){
      window.workerState='new'
      const url=URL.createObjectURL(new Blob(['onmessage=e=>{postMessage([typeof WebAssembly,typeof DecompressionStream,typeof document,typeof WorkerGlobalScope,e.data])}'],{type:'text/javascript'}))
      window.shortWorker=new Worker(url)
      shortWorker.onerror=e=>{workerState='failure '+e.message}
      shortWorker.onmessage=e=>{workerState=e.data}
      shortWorker.postMessage(52)
    },
    workercheck(){
      shortWorker.terminate()
      return {workerState}
    },
    momentdemo(){
      nav('compare');act('windows')
      check('Catch the moment')
      ok(!story().includes('I turn just as'),'maker text shown')
    },
    readytest(){act('practiceWindow');check('1 of 3');act('inWindow');act('undoWindow');check('1 of 3')},
    readnow(){
      act('beforeWindow');act('inWindow');act('afterWindow')
      check('I turn just as');check('You chose')
      ok(all('.whenExamples figure').length===3,'three different judgments')
      act('finishWindow');act('pictureCall0')
    },
    windowsetup(){act('editWindow');ok($('#questionType').value==='window','question type');check('single stretch')},
    windowask(){submit('#setMove');check('Is this the moment?');act('passWindow');check('Pictures alone may miss');act('redoWindow');act('beforeWindow');act('inWindow');act('inWindow');act('afterWindow');act('inWindow')},
    ingap(){check('Check the whole sequence');ok(all('.callSequence img').length===12,'Missing sequence');check('Unasked');fill('[name=windowSign]','Just a glint');btn('[name=windowShape][value=once]')},
    checkearly(){act('probeWindow');check('One extra check')},
    earlyanswer(){act('afterWindow');check('go back and forth');ok(!$('[data-act=probeWindow]'),'multiple tests');ok($('[name=windowSign]').value==='Just a glint','observation lost')},
    contradict(){act('approveWindow');check('Check permission');btn('#keepWindow');act('approveWindow');act('save');act('pictureCall0');act('showWindow');check('go back and forth')},
    certainly(){act('finishWindow');act('share');ok($('#withCalls').disabled&&!$('#jsonView').textContent.includes('Just a glint'),'answers exposed');btn('#withReplay');btn('#withCalls');ok($('#jsonView').textContent.includes('Just a glint'),'approval not honored')},
    keepwindow(){btn('#close');nav('home');btn('.entry');act('start');act('start');check('Would you act here?');ok(!story().includes('Just a glint'),'guided reveal')},
    reopenwindow(){
      for(let t=0;t<3&&$('[data-act=passWindow]');t++)act('passWindow')
      check('go back and forth');check('Just a glint');act('finishWindow');act('exit')
    },
    erasewindow(){act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
    assigned(){
      nav('home');act('tryCalls');act('answers');act('seeCallLesson');act('start');act('start')
      check('Choice 1 of up to 5')
      ok(!story().includes('one full fold'),'guided answers leaked')
    },
    revealchoice(){
      for(let n=0;n<5;n++)act('waitCall')
      ok(!story().includes('One last picture'),'repeated picture')
      check('Here’s where the answers split');act('seeCallLesson');check('Watch the bowl of the spoon')
      act('exit');nav('home')
    },
    lockprobe(){act('realLesson');act('share');return {available:!!$('[data-act=lock]'),secure:isSecureContext,subtle:!!window.crypto.subtle}},
    protect(){
      ok($('[data-act=lock]'),'Web Crypto required for this check')
      btn('#withReplay');act('lock',$('dialog'))
      ok($('#shareOptions').hidden&&!$('#lockPanel').hidden,'lock options')
      // Capture only this trusted test page’s download before filesystem access.
      const previous=URL.createObjectURL.bind(URL)
      URL.createObjectURL=blob=>{
        if(blob.type==='application/octet-stream')window.protectedBlob=blob
        return previous(blob)
      }
      HTMLAnchorElement.prototype.click=function(){window.lockOut=this.download}
      window.fakePhrase='For a disposable test '+crypto.getRandomValues(new Uint32Array(4)).join(' ')
      fill('#makeLock [name=secret]',fakePhrase)
      fill('#makeLock [name=repeat]','different')
      submit('#makeLock');ok($('#makeLock .error').innerText.includes('differ'),'unmatched passphrase')
    },
    makelock(){fill('#makeLock [name=repeat]',fakePhrase);submit('#makeLock')},
    importlock(){
      ok(window.protectedBlob&&lockOut.endsWith('.byfeel'),'download missing '+$('#dialog .error')?.textContent)
      ok(!$('#dialog').open,'lock still open')
      nav('open')
      const picker=$('#import'),data=new DataTransfer()
      data.items.add(new File([protectedBlob],'Private lesson.byfeel',{type:'application/octet-stream'}))
      picker.files=data.files;picker.dispatchEvent(new Event('change',{bubbles:true}))
      return {encryptedBytes:protectedBlob.size}
    },
    passwrong(){
      check('Protected lesson')
      fill('#readLock [name=secret]',fakePhrase+' wrong');submit('#readLock')
    },
    passright(){
      check('Nothing was saved.')
      ok(!$('#readLock [name=secret]').value,'input after failed unlock')
      fill('#readLock [name=secret]',fakePhrase);submit('#readLock')
    },
    readable(){
      check('Unlocked preview');check('Watch the bowl of the spoon')
      ok(!$('.frames img')&&$('.filmStrip img'),'replay, no stills')
      act('save');ok($('#dialogTitle').textContent.includes('readable'),'missing local warning');act('cancel',$('dialog'))
      ok($('[data-act=save]'),'unwanted save')
    },
    lockclear(){
      act('save');act('ok',$('dialog'));ok(!$('[data-act=save]'),'no save after consent')
      act('delete');act('ok',$('dialog'));check('Your notebook is empty')
      window.fakePhrase='';window.protectedBlob=null
    },
    capabilities(){
      return {worker:typeof Worker,zip:typeof DecompressionStream,wasm:typeof WebAssembly,video:typeof VideoDecoder,reader:!!$('#localDecoder'),blob:typeof Blob,web:typeof Response,origin:isSecureContext}
    },
    upload(){
      nav('capture')
      const data=new DataTransfer()
      const mime={mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',byfeelclip:'application/json'}[formatForTest]
      data.items.add(new File([Uint8Array.from(atob(uploadBytes),c=>c.charCodeAt(0))],'public-test.'+formatForTest,{type:mime}))
      const clip=$('#clip')
      clip.files=data.files;clip.dispatchEvent(new Event('change',{bubbles:true}))
      ok(!$('#consent').checked&&$('#consent').required,'no permission')
      btn('#consent')
      if(window.signalTest)fill('[name=kind]','water')
      fill('[name=title]','Practice clip')
      const builtIn=!!$('#forceReader')
      if(window.forceCompatibility){
        ok(builtIn,'reader not detected')
        btn('#forceReader')
      }
      submit('#setup')
      ok($('#take')||$('#reading'),'no movie stage')
      return {builtIn}
    },
    soundcheck(){
      const pitch=$('#pitchPanel')
      ok(pitch&&!pitch.hidden&&$('svg',pitch),'no water trace')
      fill('#scrub',7.5)
      return {timing:pitch.innerText.slice(0,185)}
    },
    pourframe(){
      fill('#scrub',7.5);act('mark')
      if(window.signalTest){
        ok($('[name=rise]')&&!$('[name=rise]').checked,'no estimate or unapproved sharing')
        ok($('#captureAudio')&&$('#captureAudio [data-act=cut]'),'no sound editor')
      }
      $('#captureGlass').parentElement.open=true;act('setGlass')
      const d=$('dialog')
      fill('[name=inside]',19.7,d);fill('[name=base]',5.7,d)
      $('[name=rim]',d).closest('details').open=true;fill('[name=rim]',6.3,d)
      fill('[name=first]',0,d)
      $('#glassPhoto').open=true;act('readFrame',d)
    },
    rim(){
      const canvas=$('#glassPhotoView')
      ok(canvas.width===180&&canvas.height===320,'expected resized real frame')
      const r=canvas.getBoundingClientRect()
      for(const y of [217,462])canvas.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*.496,clientY:r.top+y*r.height/480,bubbles:true}))
      act('suggestLine',$('dialog'))
      ok(!$('[name=finish]',$('dialog')).value,'unapproved suggestion entered')
      return {offered:$('#lineChoices').innerText}
    },
    levelmark(){
      const canvas=$('#glassPhotoView')
      const r=canvas.getBoundingClientRect()
      canvas.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*.496,clientY:r.top+330*r.height/480,bubbles:true}))
      const mm=Number($('[name=finish]',$('dialog')).value)*10
      ok(Math.abs(mm-106)<=3,'wrong mark '+mm)
      window.observed=mm
      submit('#sourceGlass')
    },
    answerone(){window.fillFraction()},
    answertwo(){window.fillFraction()},
    markfirst(){
      const d=$('dialog')
      ok(!$('[data-act=choose_fraction]',d)&&!$('#prediction',d),'rule leaked')
      window.fillFraction()
    },
    confirmed(){
      act('choose_fraction',$('dialog'))
      ok(!$('dialog').open,'still open')
      ok($('[name=cue]').value.includes('from the bottom'),'no cue from glass')
      ok(!$('[name=pictures]').checked,'kept image')
      submit('#describe')
    },
    glassdone(){
      check('Review your lesson')
      ok(!$('.frames img')&&!$('#glassPhotoView'),'source escaped')
      act('finish');act('share')
      ok($('#jsonView').textContent.includes('fraction')&&!$('#jsonView').textContent.includes('byfeelclip')&&!$('#withImages'),'measurement transfer')
      return {testMarkMm:window.observed}
    },
    uploaded(){
      const v=$('#take')
      ok(v,[...readerMessages,story().slice(0,205)].join(' '))
      return {element:v.tagName,duration:v.duration,picks:all('[data-pick]').length,ready:v.readyState,width:v.videoWidth,err:v.error?.code||0,scan:$('#readout')?.textContent,message:$('#mediaError')?.textContent}
    },
    video(){nav('home');act('tryClip');check('Find the change')},
    media(){
      ok($('#take').duration===5&&$('#take').videoWidth>0,'sample input')
      ok(all('[data-pick]').length>0,'no candidate times')
      return {seconds:$('#take').duration,picks:all('[data-pick]').map(b=>b.textContent)}
    },
    decision(){
      const picks=all('[data-pick]')
      ok(picks.length,'no detected changes')
      picks.at(-1).click()
      act('mark')
      check('What tipped')
    },
    pictures(){btn('[name=pictures]');fill('[name=cue]','Look for the spoon.');fill('[name=action]','Turn it back.');submit('#describe')},
    kept(){
      ok(!$('#describe .error:not([hidden])'),$('#describe .error')?.textContent);check('Review your lesson')
      const frames=all('.frames img')
      ok(frames.length===2&&frames[0].src!==frames[1].src&&frames.every(x=>x.naturalWidth>0),'pictures must be distinct and decoded')
      act('add');fill('#scrub',2.6);act('mark');act('point')
    },
    point(){act('yes',$('dialog'))},
    before(){act('no',$('dialog'))},
    middle(){act('no',$('dialog'))},
    after(){act('yes',$('dialog'))},
    end(){act('no',$('dialog'))},
    pair(){
      ok(!!$('#agreePair')&&!$('#agreePair').checked,'pair permission')
      act('use',$('dialog'));ok($('#dialog').open,'accepted without permission')
      btn('#agreePair');act('use',$('dialog'))
      ok($('[name=sense]').value==='show'&&$('[name=action]').value==='Stop here.','contrast did not survive')
      $('#captureReplay').parentElement.open=true
      act('clip')
    },
    crop(){fill('[name=zoom]','2');act('make',$('dialog'))},
    preview(){
      const pics=all('.stripGrid img')
      ok(pics.length===12&&pics.every(p=>p.complete&&p.naturalWidth),'decode all 12 frames '+$('dialog').innerText.slice(-170))
      ok(new Set(pics.map(i=>i.src)).size>6,'repeated frame')
      ok(!$('#permit').checked,'replay permission')
      btn('#permit');act('use',$('dialog'))
    },
    replay(){submit('#describe')},
    finish(){check('Review your lesson');ok(all('.frames img').length===4,'4 pictures');act('finish');act('save');nav('home')},
    resend(){
      btn('.entry');ok(all('.frames img').length===4&&!$('[data-act=save]'),'reopen recorded lesson')
      act('share');ok(!$('#withImages').checked&&!$('#withReplay').checked,'consent must remain separate')
    },
    fastcrop(){
      fill('#scrub',2.55);act('askClip')
      check('Find the change')
    },
    faststrip(){
      fill('#span','5.5',$('#dialog'))
      ok($('#windowLabel').textContent.includes('0:00.0'),'wider interval')
      act('make',$('#dialog'))
    },
    trytiming(){
      btn('#permit');act('use',$('dialog'));fill('#questionType','return')
      fill('[name=callMove]','Tip the spoonful back.');submit('#setMove')
      check('When would you do it?')
      btn('[data-position="8"]');act('setChoice');act('handOver');act('beginReturn')
      act('replyWait');act('replyYes');act('replyWait');act('replyYes');act('replyPast');act('replyYes')
      btn('[name=replyShape][value=once]');btn('#replyConsent');act('replyFinish');act('viewReturn')
      check('Your choice · 9');check('Right now')
    },
    tryresume(){act('closeReturn');check('Find the change');ok($('#take'),'video not resumed')},
    tryinside(){
      btn('#permit');act('use',$('dialog'));fill('#questionType','window')
      fill('[name=callMove]','Begin to scoop.');submit('#setMove')
      act('beforeWindow');act('afterWindow');act('afterWindow')
      window.basePictures=all('.callSequence img').map(i=>i.src)
      check('Look between them')
    },
    tryback(){
      check('What about this moment?')
      ok(![...basePictures,halfPhoto].includes($('.callPhoto img').src),'no second view')
      act('inWindow');check('Closer view 2')
      act('removeCloser');ok(!story().includes('Closer view 1'),'closer frame retained')
      act('leaveWindow');check('Find the change')
    },
    fastask(){
      ok(all('.stripGrid img').length===12&&new Set(all('.stripGrid img').map(i=>i.src)).size>9,'strip failed')
      btn('#permit');act('use',$('dialog'))
      check('One clip, two ways')
      ok(!$('#take')&&!$('#stageTitle'),'other footage visible')
      fill('[name=callMove]','Tip the spoonful back into the bowl.')
      submit('#setMove')
      act('waitCall');act('waitCall');act('actCall');act('actCall');act('waitCall')
    },
    oneturn(){
      check('What caught your eye?')
      fill('[name=callSign]','The spoon crossed the rim')
      btn('[name=callShape][value=again]');act('showCalls')
      check('The sign comes and goes')
      btn('#keepPermission');act('keepCalls');check('Review your lesson')
      ok($('#take')&&$('.filmStrip'),'review film')
    },
    fastkeep(){act('finish');check('Make my call');act('save');act('pictureCall0');check('When would you make the move')},
    fastlesson(){
      act('myCall');act('skipCall');act('skipCall')
      check('No clear picture in common');check('The spoon crossed the rim')
      ok(!story().includes('would act earlier'),'ordered repeating action')
    },
    fasttest(){
      act('seeCallLesson');act('share')
      ok(!$('#jsonView').textContent.includes('crossed the rim'),'default exposed private sign')
      btn('#withReplay');btn('#withCalls')
      ok($('#jsonView').textContent.includes('crossed the rim'),'authorized sign missing')
      btn('#close')
    },
    fastclean(){act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
    returnstart(){
      nav('practice');act('timingExample')
      check('When would you do it?');ok(all('.backGrid button').length===12,'missing choice')
      ok($('[data-act=setChoice]').disabled,'preselected picture')
      window.qText=[]
      window.prevCreate=URL.createObjectURL
      window.prevClick=HTMLAnchorElement.prototype.click
      URL.createObjectURL=function(blob){
        if(blob.type==='application/json')blob.text().then(s=>qText.push(s))
        return prevCreate.call(URL,blob)
      }
      HTMLAnchorElement.prototype.click=function(){window.questionName=this.download}
    },
    returnmake(){
      btn('[data-position="3"]');act('setChoice');act('sendReturn')
      check('Review the pictures');ok(!qText.length,'permission skipped')
      btn('#permissionReturn');act('sendReturn');check('Your private choice · 4')
    },
    rechoose(){
      ok(questionName==='BY FEEL question.json','wrong download')
      ok(Object.keys(JSON.parse(qText[0])).sort().join(',')==='credit,format,images,move','extra fields')
      act('chooseAgain');btn('[data-position="8"]');act('setChoice')
      ok(!$('#permissionReturn').checked,'permission retained')
      btn('#permissionReturn');act('sendReturn')
    },
    returnpass(){
      ok(qText[0]===qText[1],'learner choice altered a single byte of the question')
      URL.createObjectURL=prevCreate;HTMLAnchorElement.prototype.click=prevClick
      act('handOver');check('A question for the maker')
      ok(!story().includes('9 of 12')&&!$('[data-position]'),'mark leaked to maker')
    },
    returnjudge(){
      act('beginReturn');act('replySkip');check('Check your answers')
      act('replyRedo');act('replyYes');act('replyWait');act('replyUndo')
      act('replyWait');act('replyWait');act('replyPast')
    },
    returnreview(){
      act('replyYes');act('replyWait');act('replyYes');check('5 pictures still have')
      act('replyFinish');check('confirm permission')
    },
    returnmore(){
      act('replyMore');act('replyWait');act('replyWait');act('replyPast');act('replyPast');act('replyPast')
      check('You saw every picture')
      btn('[name=replyShape][value=once]');btn('#replyConsent');act('replyFinish')
    },
    returnfirst(){
      check('Pass it back');act('againReturn');act('beginReturn')
      ok(!story().includes('Too late ·')&&!$('.callSequence'),'previous answers visible')
      act('replyWait');act('replyYes');act('replyWait');act('replyYes');act('replyPast');act('replyYes')
      btn('[name=replyShape][value=once]');btn('#replyConsent');act('replyFinish')
    },
    returnsecond(){check('Pass it back');act('viewReturn')},
    returnpair(){
      check('Where they differed');check('Your choice · 9');check('First reply · Too late')
      check('Second reply · Right now');act('closeReturn')
    },
    returnopen(){
      act('readQuestion')
      window.putQuestion=()=>{
        const picker=$('#import'),data=new DataTransfer()
        data.items.add(new File([qText[0]],questionName,{type:'application/json'}))
        picker.files=data.files;picker.dispatchEvent(new Event('change',{bubbles:true}))
      }
      putQuestion()
    },
    replyfile(){
      act('beginReturn');act('replyYes');act('replyWait');act('replyWait');act('replyPast')
      act('replyYes');act('replyWait');act('replyYes')
      btn('[name=replyShape][value=once]');btn('#replyConsent');act('replyFinish')
    },
    replydigits(){
      check('Your reply')
      window.theNumber=$('#answerNumber').textContent
      ok(theNumber==='267 561 918','unexpected reply '+theNumber)
    },
    replyrepeat(){act('leaveReturn');putQuestion()},
    replyincorrect(){
      act('typeReturn');fill('[name=picture]',9);fill('[name=number]','267 561 910');submit('#readReply')
    },
    replycorrect(){
      check('original question');ok(!story().includes('Their reply ·')&&!$('.sideChoices'),'wrong number accepted')
      fill('[name=number]',theNumber);submit('#readReply')
    },
    replyanother(){
      check('Your choice · 9');check('Too late');act('anotherReply')
      ok(!$('[name=picture]'),'mark changed between makers')
      fill('[name=number]','096503203');submit('#readReply')
    },
    replyboth(){
      check('Where they differed');check('Both judged your choice');check('First reply · Too late');check('Second reply · Right now')
      ok(!$('[data-act=anotherReply]'),'unexpected third maker')
    },
    replydone(){
      act('closeReturn');nav('home');check('Your notebook is empty')
      delete window.prevClick;delete window.prevCreate;delete window.qText;delete window.putQuestion;delete window.theNumber
    },
    closervideo(){this.askvideo()},
    closercrop(){this.fastcrop()},
    closerstrip(){this.faststrip()},
    closerask(){
      ok(new Set(all('.stripGrid img').map(i=>i.src)).size===12,'missing pictures')
      window.basePictures=all('.stripGrid img').map(i=>i.src)
      btn('#permit');act('use',$('dialog'))
      fill('#questionType','window');submit('#setMove')
      act('beforeWindow');act('afterWindow');act('afterWindow')
      check('between pictures 6 and 7')
      fill('[name=windowSign]','At the edge of a fold')
    },
    midpoint(){act('insideWindow')},
    quarter(){
      check('What about this moment?')
      window.halfPhoto=$('.callPhoto img').src
      ok(!basePictures.includes(halfPhoto),'repeat passed off as new')
      act('beforeWindow')
      check('Look once more')
      ok(!$('[data-act=probeWindow]'),'choice after extra frame')
      act('insideWindow')
    },
    onehit(){
      check('What about this moment?')
      const p=$('.callPhoto img').src
      ok(![...basePictures,halfPhoto].includes(p),'not a fresh closer frame')
      window.finalFrame=p
      act('inWindow')
      check('Closer view 2');check('2 extra pictures')
      ok(!$('[data-act=insideWindow]')&&$('[name=windowSign]').value==='At the edge of a fold','unexpected next question')
    },
    insidereview(){
      btn('[name=windowShape][value=once]');act('approveWindow')
      check('Check permission')
      btn('#keepWindow');act('approveWindow')
      check('Review your lesson');act('finish');act('save');act('pictureCall0');act('practiceWindow')
      const tested=[]
      for(let j=0;j<3;j++){
        tested.push($('.callPhoto img').src)
        ok(!story().includes('At the edge of a fold'),'sign leaked before choice')
        act('passWindow')
      }
      ok(tested.includes(finalFrame)&&tested.includes(halfPhoto),'extra frames missing from practice')
      check('Closer view 2');check('At the edge of a fold')
    },
    insidekeep(){
      act('finishWindow');act('share')
      ok($('dialog').innerText.includes('including 2 extra pictures'),'missing permission')
      ok(!$('#withReplay').checked&&!$('#withCalls').checked&&!$('#jsonView').textContent.includes('closer'),'default shared')
      btn('#withReplay')
      ok(!$('#jsonView').textContent.includes('closer'),'replay alone shares answers')
      btn('#withCalls')
    },
    insideprint(){
      ok($('#sharing').textContent.includes('2 pictures')&&$('#jsonView').textContent.includes('(closer view)'),'missing closer view')
      ok(!$('#jsonView').textContent.includes('base64'),'binary preview')
      btn('#withReplay')
      ok(!$('#withCalls').checked&&!$('#jsonView').textContent.includes('closer'),'permission retained')
      btn('#close')
    },
    insideclean(){this.fastclean();delete window.basePictures;delete window.halfPhoto;delete window.finalFrame},
    askvideo(){nav('home');act('tryClip');check('Find the change')},
    rounds(){nav('practice');act('round');check('Can you switch cooks?');check('Same written instruction')},
    samecook(){
      fill('#cookB',0);check('different lessons')
      ok($('[data-act=coldRound]').disabled,'same author allowed twice')
      fill('#cookB',1);fill('#cookA',1);fill('#cookB',0);check('Same written instruction')
    },
    helped(){act('helpRound');check('With hints');check('until the sauce feels right')},
    samplesigns(){act('showSigns');check('What the maker noticed');check('spoon');act('backToWay')},
    dipprobe(){
      act('portion');check('Check a spoonful');act('exit');act('endRound');act('ok',$('dialog'));check('Can you switch cooks?')
    },
    unaided(){
      btn('#otherPlace');act('coldRound');check('From memory')
      ok(!story().match(/36 mm|54 mm|spoon|ribbon|until the sauce|crease/),'memory contained the answer')
      window.firstName=story().includes('Mira')?'Mira':'Sam'
      check('Make it for '+firstName)
    },
    firstmeasure(){
      act('finishedWay');fill('[name=noticedHere]','First private words')
      act('measureWay')
      const v=firstName==='Mira'?36:54
      fill('[name=a]',v);fill('[name=b]',v);submit('#gauge')
    },
    nextcook(){
      check('Make it for '+(firstName==='Mira'?'Sam':'Mira'))
      ok(!story().match(/First private words|36 mm|54 mm|ribbon|crease|matched/),'first result disclosed')
      act('finishedWay');act('measureWay')
      const v=firstName==='Mira'?54:36
      fill('[name=a]',v);fill('[name=b]',v);submit('#gauge')
    },
    latercheck(){check('Did you use an example');ok(!story().match(/36 mm|54 mm|ribbon|matched/),'early unmasking')},
    roundresult(){
      act('ownRound');check('Both spreads matched');check('First private words');check('Changed setting reported')
      ok(all('.switchRound .sheet').length===2,'paired review')
    },
    logging(){
      act('keepRound');check('1 private round saved');act('round')
      $('#switchLog').open=true;check('36 mm')
      ok(!story().includes('First private words'),'private answer stored')
    },
    crossed(){
      act('coldRound')
      for(let j=0;j<2;j++){
        const v=story().includes('Mira')?54:36
        act('finishedWay');act('measureWay')
        fill('[name=a]',v);fill('[name=b]',v);submit('#gauge')
      }
      act('gotHelp');check('The two spreads crossed over');check('With help');check('since the last measured round')
    },
    noscore(){
      act('dropRound');act('round');act('coldRound');act('requestHint');check('With hints')
      for(let j=0;j<2;j++){act('finishedWay');act('noWidth')}
      check('The widths leave a question');check('No measurement')
    },
    wipe(){act('dropRound');act('round');$('#switchLog').open=true;act('deleteRound0');act('ok',$('dialog'));ok(!$('#switchLog'),'round deletion')},
    rhythms(){
      nav('compare');act('tryWays');check('Watch the pace')
      ok(all('.twinPads svg').length===2,'two demonstrations')
      check('Less time on this stretch');check('More time on this stretch')
      act('bothWays')
      ok(all('.movingTip').length===2,'moving dots')
      act('pauseWays')
    },
    tryrhythm(){act('firstWay');check('Take your time at the rim')},
    switchrhythm(){act('compareWays');act('secondWay');check('linger in the center')},
    checkrhythm(){
      act('points')
      const svg=$('svg.motionPad')
      for(const key of ['Enter','ArrowLeft','ArrowDown','Enter','ArrowDown','ArrowRight','Enter']){
        svg.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
      }
      act('acceptMove');check('Your taps show a path')
    },
    blindrhythm(){
      act('tryHidden');check('Work from memory')
      ok(!$('.reference polyline')&&!story().includes('linger in the center'),'memory prompt disclosed the cue')
    },
    buildways(){
      act('exitPair');act('save');nav('home');act('pairMove');check('Two ways to do it')
      fill('[name=title]','Two spoon movements')
      fill('[name=instruction]','Draw the spoon toward you.')
    },
    firstpath(){fill('#source0',0);ok(all('#pairMotion0 .miniMove').length===3,'first traces')},
    secondpath(){
      fill('#source1',1)
      ok(all('#pairMotion1 .miniMove').length===3,'second traces')
      check('Near the end')
      ok(!$('#agreePairMotion').checked,'permission should start off')
    },
    paired(){
      btn('#agreePairMotion');submit('#buildPair');check('Two versions of the same move')
      act('tryWays');check('Watch the pace')
      act('exitPair');act('save')
    },
    pairfile(){
      act('share')
      ok(!$('#withMoves').checked&&!$('#jsonView').textContent.includes('"points"'),'paths leaked')
      btn('#withMoves')
      const data=$('#jsonView').textContent
      ok(data.includes('"points"')&&!data.includes('linger in the center')&&!data.includes('One line, two rhythms'),'source data mixed')
    },
    clearpair(){
      btn('#close');act('delete');act('ok',$('dialog'));btn('.entry');act('delete');act('ok',$('dialog'))
      check('Your notebook is empty')
    },
    spoon(){nav('home');act('tryCalls');check('When would you make the move');ok(!story().includes('small folds'),'Answer visible on opening')},
    choosecall(){act('myCall');check('By this point');act('skipCall');act('undoCall');check('Choice 1');ok(!story().includes('Picture 6'),'No time hints')},
    tellcalls(){
      for(let j=0;j<5;j++)act('actCall')
      check('One last picture')
      act('actCall')
      check('answers split');check('small folds');check('one full fold')
      ok(all('.lookHere').length===2&&all('.callMarks strong').length===3,'paired marks')
      ok($('.callMarks strong:last-of-type')&&all('.callMarks strong')[2].innerText==='By now','choice should be explicit')
    },
    tryrecord(){act('seeCallLesson');act('pictureCall0');act('record');check('One clip, two ways');fill('[name=callMove]','Turn the spoon into the bowl.');submit('#setMove')},
    firstcall(){
      act('actCall');act('actCall');act('waitCall');act('actCall');act('waitCall')
      check('What caught your eye?')
      ok(all('.callSequence img').length===12,'missing frames to check')
      btn('.pointCall')
      $('.pointCall').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
      ok($('.lookHere'),'keyboard mark')
      check('53% across')
    },
    firstlook(){
      fill('[name=callSign]','Edge just free')
      act('passCall');check('Tell us whether')
      btn('[name=callShape][value=once]')
    },
    passphone(){act('passCall');check('Pass the phone');ok(!story().includes('Edge just free')&&!$('.lookHere')&&!$('main img'),'handoff disclosed answers')},
    secondcall(){
      act('secondCall');check('Second cook')
      ok(!story().includes('Edge just free')&&!$('.lookHere'),'disclosure to second cook')
      act('actCall');act('waitCall');act('waitCall');act('actCall');act('actCall')
    },
    secondlook(){
      check('What caught your eye?');ok(!story().includes('Edge just free'),'leak after second turn')
      fill('[name=callSign]','A full scoop')
      btn('[name=callShape][value=once]')
    },
    bothcalls(){
      act('showCalls');check('answers split');check('Edge just free');check('A full scoop')
      check('first cook would act earlier');check('Picture 4 of 12')
      ok(!$('#keepPermission').checked,'keep answers opt in')
    },
    checkcalls(){act('keepCalls');check('Check permission first');btn('#keepPermission');act('keepCalls');act('save')},
    keepcalls(){nav('home');btn('.entry');act('pictureCall0');check('Turn the spoon into the bowl.');act('answers');check('A full scoop');act('seeCallLesson')},
    sendcalls(){
      act('share')
      ok($('#withCalls').disabled&&!$('#withCalls').checked,'share before permission')
      btn('#withReplay');ok(!$('#withCalls').disabled&&!$('#withCalls').checked,'separate choice')
      ok(!$('#jsonView').textContent.includes('Edge just free'),'share selection leaked')
      btn('#withCalls');ok($('#jsonView').textContent.includes('Edge just free'),'missing authorized choice')
      btn('#withReplay');btn('#withReplay')
      ok(!$('#withCalls').checked&&!$('#jsonView').textContent.includes('Edge just free'),'revocation')
    },
    removechoices(){
      btn('#close');act('edit');btn('[name=removeCalls]');submit('#edit');act('save')
      check('Teach this decision');ok($('.filmStrip')&&!story().includes('Edge just free'),'remove calls')
    },
    clearcalls(){act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
    clean(){btn('#close');act('delete');act('ok',$('dialog'));check('Your notebook is empty')},
  }
  window.fillFraction=()=>{
    const d=$('dialog')
    const display=$('.glassLabels span:last-child small',d).textContent
    const h=Math.round(parseFloat(display)*10)
    fill('#level',Math.round(window.observed*h/197),d)
    act('stop',d)
  }
  window.checkScreen=name=>{
    try {
      const result=window.cases[name]()
      return JSON.stringify({name,pass:true,result,errors:errorsForTest})
    }catch(err){return JSON.stringify({name,pass:false,error:err.message,stack:err.stack?.slice(0,280),errors:errorsForTest.slice(-3)})}
  }
  window.layoutFacts=()=>{
    const visible=s=>all(s).filter(el=>el.getBoundingClientRect().width>0&&(!el.closest('details:not([open])')||el.tagName==='SUMMARY')&&(!el.closest('dialog')||el.closest('dialog').open))
    return JSON.stringify({
      title:$('h1')?.textContent,headings:all('h1').length,viewport:innerWidth,width:document.documentElement.scrollWidth,images:visible('img').map(el=>el.naturalWidth),
      small:visible('button,summary,select').filter(el=>el.getBoundingClientRect().height<43).map(el=>el.textContent.slice(0,20)),
      unnamed:visible('button,input,select,textarea').filter(el=>!el.labels?.length&&!el.getAttribute('aria-label')&&!el.textContent?.trim()).map(el=>el.outerHTML.slice(0,70)),
      errors:errorsForTest
    })
  }
})()
