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
  const dot=(name,x,y)=>{
    const c=$(name),b=c.getBoundingClientRect()
    c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:b.left+b.width*x/c.width,clientY:b.top+b.height*y/c.height}))
  }
  const inDialog=s=>ok($('#dialog').innerText.includes(s),'Missing '+s+' in '+$('#dialog').innerText.slice(0,300))
  const markOnSheet=(x,y)=>dot('#sheetFrame',3*x,3*y)
  const putSheet=key=>{
    const file=$('#sheetFile')
    ok(file.disabled&&!$('#sheetPermission').checked,'no photo permission')
    btn('#sheetPermission')
    const data=new DataTransfer()
    data.items.add(new File([Uint8Array.from(atob(window.photoExamples[key]),c=>c.charCodeAt(0))],key+'.jpg',{type:'image/jpeg'}))
    file.files=data.files;file.dispatchEvent(new Event('change'))
  }
  const submitFold=(mode='truth')=>{
    const root=$('.foldSession')
    const next=root.innerText
    ok(!next.includes('kept')&&!next.includes('Guide')&&!/8 cm|40%|proportion|fit one consistent|matched/.test(next.replace(/Mark \d of 4 · \d+ cm/i,'')),'premature evaluation')
    const who=$('h3',root).textContent.includes('Sam')
    const depth=Number($('.kicker',root).textContent.match(/(\d+) cm/)[1])
    const share=mode==='truth'||mode==='adjust'?who:mode==='swap'?!who:false
    const ticks=mode==='copy'?70:share?4*depth:80
    if($('#paperMark',root)){
      ok(!$('[name=foldDistance]',root).value,'paper response persisted')
      fill('[name=foldDistance]',ticks/10,root);submit('#paperMark')
    }else{
      if(mode!=='adjust')ok(!$('#foldLine',root).getAttribute('d'),'previous mark visible')
      fill('#foldRuler',ticks,root)
      ok($('#foldLine',root).getAttribute('d'),'missing paper mark')
      act('commitFold',root)
    }
  }
  const compareCrop=()=>{
    const canvas=$('#cropView')
    const bytes=()=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    const pixels=bytes(),draw=CanvasRenderingContext2D.prototype.drawImage
    ok(pixels.some((v,i)=>i%4!==3&&v>20),'no decoded input in crop')
    const hits=[]
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      const out=draw.apply(this,args)
      if(this.canvas===canvas){
        const now=bytes()
        hits.push(pixels.length===now.length&&now.every((v,i)=>v===pixels[i]))
      }
      return out
    }
    window.confirmCrop=()=>{
      CanvasRenderingContext2D.prototype.drawImage=draw
      const pos=+$('#stripReview .filmScrub input').value
      const key=$('#stripReview .keyframe')
      const saved=all('.stripGrid img')[pos]
      ok(hits.length===12&&hits[pos]&&saved.src===key.src,'the new grid lost the chosen image '+pos+' '+hits.join())
      return pos
    }
  }
  window.cases={
    cupsguide(){
      window.guideStart=localStorage.getItem('byfeel.notebook.1')
      window.makeCups=(order)=>{
        nav('compare');act('fourStart');act('fourCups')
        const water=all('tbody tr').map(tr=>Number.parseInt(all('td',tr).at(-1).textContent))
        act('cupsHide')
        btn('[name=fourPick][value="'+order[0]+'"]');btn('#fourOK');submit('#fourDetails')
        order.forEach(i=>btn('[data-sort="'+i+'"]'));act('fourOrdered')
        check('Use this in another kitchen')
        return water[order[0]]
      }
      window.measureCup=(size,judgment)=>{
        act('fourMeasure');ok(!$('#gauge [name=y]:checked'),'pre-accepted')
        fill('#gauge [name=a]',size);fill('#gauge [name=b]',size)
        btn('#gauge [name=y][value="'+judgment+'"]');submit('#gauge')
      }
      window.keepCup=(by,words)=>{
        ok(!$('#cupApprove').checked,'permission primed')
        ok(!$('#cupLesson [name=sense]').value,'pre-filled sense')
        fill('#cupLesson [name=by]',by)
        fill('#cupLesson [name=sense]','sight')
        fill('#cupLesson [name=words]',words)
        btn('#cupApprove');submit('#cupLesson')
        check('until the sauce feels right');check(words)
        ok($('[data-act=adapt]'),'adaptation unavailable')
      }
      window.doseOne=makeCups([1,2,3,0])
      measureCup(34,-1)
      check('No target was created.')
      ok(!$('#cupLesson')&&localStorage.getItem('byfeel.notebook.1')===guideStart,'rejection saved')
    },
    cupsaccept(){
      measureCup(34,0);check('Keep the maker’s texture');check('34 and 34 mm')
    },
    cupslesson(){
      keepCup('Aster','The crease stays raised.')
      check('accepted '+doseOne+' g')
      ok(localStorage.getItem('byfeel.notebook.1')===guideStart,'lesson saved before review')
      act('save');act('share')
      const text=$('#jsonView').textContent
      ok(text.includes('The crease stays raised.')&&!text.includes('Aster')&&!text.includes('ranks')&&!text.includes('four-1'),'personal data in lesson')
      btn('#close')
    },
    cupsadapt(){
      act('adapt');check('Try your yogurt')
      for(const size of [25,34]){
        act('measure')
        fill('#gauge [name=a]',size);fill('#gauge [name=b]',size);submit('#gauge')
      }
      check('The sign to compare');check('The crease stays raised.')
      check('2 g')
    },
    cupssecond(){
      act('exit')
      const dose=makeCups([2,1,3,0])
      measureCup(56,0);keepCup('Birch','The crease vanishes.');check('accepted '+dose+' g')
      act('save')
      const [b,a]=JSON.parse(localStorage.getItem('byfeel.notebook.1')).lessons
      ok(a.by==='Aster'&&b.by==='Birch'&&a.instruction===b.instruction&&a.samples[0].a===34&&b.samples[0].a===56,'same-text pairing')
      nav('practice');act('round')
      check('Same written instruction')
      ok($('#cookA').selectedOptions[0].innerText.includes('Birch')&&$('#cookB').selectedOptions[0].innerText.includes('Aster'),'preferred examples to own lessons')
      btn('#otherPlace');act('coldRound')
    },
    cupsmemory(){
      for(let i=0;i<2;i++){
        ok(!story().match(/34 mm|56 mm|raised|vanishes|just right|measurements you|until the sauce/i),'assistance during memory')
        const size=story().includes('Aster')?34:56
        check(size===34?'Make it for Aster':'Make it for Birch')
        act('finishedWay');act('measureWay')
        fill('#gauge [name=a]',size);fill('#gauge [name=b]',size);submit('#gauge')
      }
      check('Did you use an example')
      ok(!story().includes('matched'),'showed early results')
    },
    cupsswitch(){
      act('ownRound');check('Both spreads matched')
      check('Changed setting reported')
      check('Aster');check('Birch')
    },
    cupsclear(){
      act('dropRound');nav('home')
      for(const name of ['Birch','Aster']){
        const entry=all('.entry').find(b=>b.innerText.includes(name))
        ok(entry,'missing test lesson '+name)
        entry.click();act('delete');act('ok',$('#dialog'))
      }
      check('Your notebook is empty')
      const record=JSON.parse(localStorage.getItem('byfeel.notebook.1'))
      ok(!record.lessons.length&&!(record.rounds?.length),'leftover practice records')
    },
    lastvideo(){
      nav('home')
      window.previousBook=localStorage.getItem('byfeel.notebook.1')
      act('tryClip');check('Find the change')
    },
    lastshort(){
      fill('#scrub',0.12);act('lookBack')
      inDialog('Play a little farther')
    },
    lastcancel(){
      act('lastCancel',$('#dialog'))
      ok(!$('#dialog').open,'early close')
    },
    lastindex(){
      fill('#scrub',4.5);act('lookBack')
    },
    lastchoose(){
      inDialog('37 samples')
      ok(all('dialog [data-last]').length===6,'need six choices')
      ok(all('dialog canvas').every(c=>c.width>0&&c.width<=320),'missing thumbnails')
      all('dialog [data-last]')[3].click()
      inDialog('Pick the exact picture')
    },
    lastdetail(){
      act('lastAll',$('#dialog'))
      all('dialog [data-last]')[2].click()
      const cards=all('dialog [data-last]')
      ok(cards.length<=8&&cards.length>=5,'interval size')
      const choice=cards.at(-2)
      window.foundAt=+choice.dataset.last/8
      choice.click()
    },
    lastat(){
      ok(!$('#dialog').open&&Math.abs($('#take').currentTime-foundAt)<.001,'selected frame changed')
      ok(!$('[data-pick][aria-pressed=true]'),'old suggestion selected')
      act('mark');check('What tipped you off?')
    },
    cameraconsent(){
      nav('home')
      if($('#dialog').open)act('ok',$('#dialog'))
      nav('capture')
      window.cameraTest={requests:[],frames:[],stops:0,now:0,pics:[],realDraw:CanvasRenderingContext2D.prototype.drawImage,
        realInterval:window.setInterval,realClear:window.clearInterval,
        clock:Object.getOwnPropertyDescriptor(performance,'now'),hidden:Object.getOwnPropertyDescriptor(document,'hidden'),
        devices:Object.getOwnPropertyDescriptor(navigator,'mediaDevices')}
      const t=window.cameraTest
      const inputs=JSON.parse($('#kitchenExample').textContent).reel.images
      t.pics=inputs.map(src=>{const image=new Image();image.src=src;return image})
      // Never use hardware. The browser receives only previously licensed
      // public frames. An unavailable fixture fails closed before the click.
      t.mock={getUserMedia:async options=>{
        t.requests.push(options)
        const v=t.preview=$('#lastPreview')
        const img=t.pics[0]
        for(const [k,value] of Object.entries({srcObject:null,play:async()=>{},pause:()=>{},readyState:4,videoWidth:img.naturalWidth,videoHeight:img.naturalHeight}))
          Object.defineProperty(v,k,{value,writable:true,configurable:true})
        const track=Object.assign(new EventTarget(),{stop(){t.stops++},kind:'video',readyState:'live'})
        return {getTracks:()=>[track]}
      }}
      Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:t.mock})
      Object.defineProperty(document,'hidden',{configurable:true,value:false})
      ok(navigator.mediaDevices===t.mock,'no isolated media fixture')
      act('openCamera');inDialog('Catch it after it happens')
      ok($('[data-act=lastStart]').disabled&&!$('#cameraConsent').checked&&!t.requests.length,'request before consent')
    },
    camerarun(){
      const t=cameraTest
      ok(t.pics.every(i=>i.complete&&i.naturalWidth)&&navigator.mediaDevices===t.mock,'no isolated input')
      Object.defineProperty(performance,'now',{configurable:true,value:()=>t.now})
      window.setInterval=(f,n,...args)=>{
        if(n===125&&$('#lastPreview')){t.run=f;return -171}
        return t.realInterval.call(window,f,n,...args)
      }
      window.clearInterval=id=>{if(id===-171)t.run=null;else t.realClear.call(window,id)}
      CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
        if(source===t.preview){
          t.frames.push(this.canvas)
          return t.realDraw.call(this,t.pics[(t.frames.length-1)%t.pics.length],...args)
        }
        return t.realDraw.call(this,source,...args)
      }
      btn('#cameraConsent')
      ok(!t.requests.length,'checkbox alone requested camera')
      ok(navigator.mediaDevices===t.mock,'camera fixture replaced')
      act('lastStart',$('#dialog'))
      ok(t.requests.length===1&&t.requests[0].audio===false,'unexpected media request')
    },
    camerabuffer(){
      const t=cameraTest
      ok(t.run&&$('[data-act=lastStop]').disabled,'missing camera tick or stopped too early')
      for(let i=0;i<64;i++){t.now+=125;t.run()}
      ok(t.frames.length===65&&t.frames.slice(0,-48).every(x=>!x.width&&!x.height),'failed to evict')
      ok(t.frames.slice(-48).every(x=>x.width>0),'removed current frames')
      act('lastStop',$('#dialog'))
      ok(t.stops===1&&!t.run&&!t.preview.srcObject&&!$('#lastPreview'),'camera still active')
      inDialog('48 samples')
      ok(all('[data-last]').length===6,'camera index size')
    },
    camerapick(){
      all('dialog [data-last]')[4].click()
      ok(all('[data-last]').length===8,'eight available')
      const t=cameraTest
      t.restore=(obj,key,desc)=>{if(desc)Object.defineProperty(obj,key,desc);else delete obj[key]}
      CanvasRenderingContext2D.prototype.drawImage=t.realDraw
      window.setInterval=t.realInterval
      window.clearInterval=t.realClear
      t.restore(performance,'now',t.clock)
      t.restore(document,'hidden',t.hidden)
    },
    camerause(){
      btn('dialog [data-last="35"]')
      check('At your chosen picture')
      const v=$('#take')
      ok(v.tagName==='CANVAS'&&Math.abs(v.currentTime-35/8)<.001&&v.localSound===null,'wrong silent moment')
      ok(cameraTest.stops===1&&cameraTest.requests.length===1,'camera reactivated')
    },
    cameraopen(){
      check('Here’s your moment')
      ok($('#momentTools [data-act=fourClip]'),'primary action missing')
      act('fourClip')
    },
    cameracrop(){
      compareCrop()
      act('make',$('#dialog'))
    },
    cameraimage(){
      const pos=confirmCrop()
      ok(!$('#permit').checked,'pictures authorized by default')
      window.anchorPicture=all('.stripGrid img')[pos].src
      btn('#permit');act('use',$('#dialog'))
      check('Pick three to compare')
      ok($('[data-frame][disabled] img').src===anchorPicture,'card forgot anchor')
      return {equalCrop:true,selected:pos}
    },
    cameradiscard(){
      act('leaveFour')
      ok(Math.abs($('#take').currentTime-35/8)<.001,'return changed the chosen instant')
      delete window.anchorPicture
      const t=cameraTest
      const view=$('#take')
      act('setAside')
      ok(t.frames.every(c=>!c.width&&!c.height)&&view.width===0,'pixels left after discarding')
      ok(t.stops===1&&!t.run,'camera restarted or not disposed')
      t.restore(navigator,'mediaDevices',t.devices)
      delete window.cameraTest
      nav('home')
      if($('#dialog').open)act('ok',$('#dialog'))
      ok(localStorage.getItem('byfeel.notebook.1')===previousBook,'saved without permission')
    },
    fourcompare(){
      window.beforeFour=localStorage.getItem('byfeel.notebook.1')
      if(!$('#startFour')){
        nav('compare')
        if($('#dialog')?.open&&$('[data-act=ok]'))act('ok',$('#dialog'))
        act('fourStart')
      }
      check('What can you notice?')
      window.pickFour=(...ids)=>ids.forEach(i=>btn('[data-sort="'+i+'"]'))
      window.exitFour=()=>{act('leaveFour');if($('#dialog').open)act('ok',$('#dialog'))}
      window.filterDownloads=()=>{
        window.fourFiles=[]
        window.savedCreator=URL.createObjectURL
        window.savedClick=HTMLAnchorElement.prototype.click
        URL.createObjectURL=function(blob){
          blob.text().then(t=>fourFiles.push(t))
          return savedCreator.call(URL,blob)
        }
        HTMLAnchorElement.prototype.click=function(){window.lastFour=this.download}
      }
      window.restoreDownloads=()=>{URL.createObjectURL=savedCreator;HTMLAnchorElement.prototype.click=savedClick}
    },
    fourdemo(){
      act('fourDemo')
      check('Where is the spoon showing?')
      ok(all('[data-sort]').length===4&&!story().includes('Maker’s pick'),'foil or marked answer leaked')
      ok($('[data-act=fourOrdered]').disabled,'incomplete answer')
    },
    fourorder(){
      pickFour(3,2);act('fourTie');pickFour(1);check('D › C = B')
      act('fourUndo');pickFour(1,0);check('D › C › B › A')
      ok(!$('[data-act=fourOrdered]').disabled,'blocked')
    },
    fourfirst(){
      act('fourOrdered');check('Look at these two');check('The maker picked C')
      ok(all('.pairOnly img').length===2&&$('.pairOnly').innerText.includes('Kernels fill the view'),'shared contrast wrong')
    },
    fourquiz(){
      act('fourQuiz');check('Which did the maker put higher?')
      ok($('[data-side="1"]')&&$('[data-side="2"]')&&!story().includes('More in'),'second answer leaked')
    },
    fourtrap(){
      btn('[data-side="2"]');check('Look at the other one');check('The maker ranked B higher')
      check('Using your sign alone would fail')
    },
    fouragain(){
      act('fourAgain');ok(!$('[data-act=fourBoth]')&&!$('[name=fourSetting][value=new]'),'fictional maker in a real check')
      act('fourAlone');check('Which has more?')
    },
    foursolo(){
      btn('[data-side="0"]');check('Your choice changed');check('Absent')
      ok(!story().includes('Both choices repeated'),'absent maker confirmed')
    },
    fournotes(){
      filterDownloads()
      act('fourNote');check('More “Weight on the spoon” in C')
      check('Maker absent')
      act('fourSaveNote');check('Check permission before saving.')
      ok(!fourFiles.length&&!$('#fourNoteOK').checked,'saved without permission')
      btn('#fourNoteOK');act('fourSaveNote')
    },
    fourhands(){
      ok(lastFour.endsWith('.txt')&&fourFiles.length===1&&fourFiles[0].includes('Learner · A')&&!fourFiles[0].includes('data:image'),'wrong note '+[lastFour,fourFiles.length,fourFiles[0]?.length,fourFiles[0]?.includes('Learner · A')])
      restoreDownloads()
      exitFour()
      nav('compare');act('fourStart');act('fourHands')
      check('What should they remember?')
      fill('[name=fourTask]','Compare the fold <two> & lift.')
      fill('[name=fourSign]','Drag on my spoon')
      ok(!$('#fourOK').checked,'card permission primed')
      btn('[name=fourPick][value="0"]');btn('#fourOK');submit('#fourDetails')
      check('Order the four');ok(!$('.fourFace img'),'photo in hands mode')
    },
    fourmaker(){
      pickFour(0,1,2,3);act('fourOrdered')
      check('Ready for someone else');check('A › B › C › D')
      ok(!$('#fourDownloadOK').checked,'card already approved')
    },
    fourhand(){
      act('fourPass')
      check('Your turn')
      ok(!story().includes('Drag on my spoon')&&!story().includes('Your pick')&&!$('[data-sort]'),'maker information visible')
      check('Compare the fold <two> & lift.')
      fill('[name=mySign]','Higher ridge');act('fourObserver')
      pickFour(3);act('fourTie');pickFour(2);act('fourTie');pickFour(1);act('fourTie');pickFour(0)
    },
    fourtied(){
      act('fourOrdered');check('No clear pair yet');ok(!$('[data-act=fourQuiz]'),'tie led to a quiz')
      act('fourNewSign');act('fourObserver')
      pickFour(3,2,1,0);act('fourOrdered')
      check('Your signs point to different examples')
      ok($('.fourWords').innerText.includes('More in A')&&$('.fourWords').innerText.includes('More in D'),'opposite signs confused')
    },
    fourchoose(){
      act('fourAgain');btn('[name=fourSetting][value=new]');act('fourBoth')
      check('Recreate these two');check('Sample D');check('Sample A')
      ok(!story().includes('More in'),'shown old result')
    },
    fourprivate(){
      act('fourReady');check('Higher ridge')
      btn('[data-side="3"]')
      check('Pass to the maker')
      ok(!story().includes('Sample')&&!story().includes('Higher ridge'),'handoff leaks first response')
    },
    fourdecision(){
      act('fourIsMaker');check('Drag on my spoon')
      ok(!story().includes('Your answer')&&!story().includes('More in'),'maker saw response')
      btn('[data-side="3"]')
      check('Pass back to compare')
    },
    fourchanged(){
      act('fourReveal');check('Something changed')
      ok(all('table tbody td').map(x=>x.innerText).join('|').endsWith('A|D|You · Higher ridge|D|D'),'previous answers overwritten')
    },
    fourbackup(){
      act('fourAnother');check('Sample C')
      act('fourReady');btn('[data-side="2"]')
      act('fourIsMaker');btn('[data-side="0"]');act('fourReveal')
      check('Both choices repeated')
      ok(!$('[data-act=fourAnother]'),'too many contrasts')
      act('fourNote');check('Pair A and D');check('Pair A and C')
      check('Maker · D / Learner · D');check('Maker · A / Learner · C')
    },
    fourrecord(){
      exitFour();nav('home');act('realLesson');act('fourFilm0')
      check('Pick three to compare');ok(all('[data-frame]').length===12,'replay lost')
    },
    fourpictures(){
      check('three suggested views')
      ok(all('[data-frame][aria-pressed=true]').length===4&&$('[data-frame="9"]').disabled,'mark missing')
      act('fourClear');ok($('[data-act=fourUse]').disabled,'incomplete set')
      for(const k of [1,4,10])btn('[data-frame="'+k+'"]')
      act('fourUse')
      ok($('[name=fourPick][value="2"]').checked,'changed original pick')
      ok(!$('#fourOK').checked,'photo permission primed')
      fill('[name=fourTask]','Choose a scoop.');fill('[name=fourSign]','Spoon load')
      btn('#fourOK');submit('#fourDetails')
      pickFour(1,2,3,0);act('fourOrdered')
    },
    fourexport(){
      filterDownloads()
      $('#fourDownloadOK').closest('details').open=true
      act('fourDownload');check('Check permission before saving')
      ok(!fourFiles.length,'card downloaded early')
      btn('#fourDownloadOK');act('fourDownload')
    },
    fourimport(){
      restoreDownloads()
      const c=JSON.parse(fourFiles[0])
      ok(fourFiles.length===1&&lastFour.endsWith('.json')&&c.format==='by-feel/four-1','card file')
      ok(c.target===2&&c.pictures.length===4&&c.ranks.join()==='0,3,2,1','card content')
      ok(Object.keys(c).sort().join()==='credit,format,labels,pictures,ranks,sign,target,task','extra fields')
      exitFour()
      nav('open')
      if($('#dialog').open)act('ok',$('#dialog'))
      const picker=$('#import'),list=new DataTransfer()
      list.items.add(new File([fourFiles[0]],'four.json',{type:'application/json'}))
      picker.files=list.files;picker.dispatchEvent(new Event('change',{bubbles:true}))
    },
    fourreader(){
      check('What can you compare?');check('Choose a scoop.')
      ok(!story().includes('Spoon load')&&all('.fourGrid img').length===4,'answer leak or photo loss')
      fill('[name=mySign]','Seeing metal');act('fourObserver');pickFour(3,2,1,0);act('fourOrdered')
      check('Spoon load');check('Seeing metal')
      ok(localStorage.getItem('byfeel.notebook.1')===beforeFour,'comparison wrote to notebook')
    },
    cupsstart(){
      nav('compare')
      act('fourStart');act('fourCups')
      check('Set out four cups')
      window.doses=()=>all('tbody tr').map(tr=>Number.parseInt(all('td',tr).at(-1).textContent))
      window.oldCups=doses()
      ok(oldCups.slice().sort().join()==='0,2,4,6','portions')
      ok(all('tbody tr th').map(x=>x.textContent).join()==='A,B,C,D','labels')
    },
    cupsmaker(){
      act('cupsHide')
      ok(!story().includes('25 g')&&!$('[name=fourPick]:checked'),'amounts or target visible')
      btn('[name=fourPick][value="0"]');fill('[name=fourSign]','');btn('#fourOK')
      submit('#fourDetails')
      check('Closeness to my usual result')
      pickFour(1,0,2,3);act('fourOrdered');check('Put the example you picked first')
      for(let i=0;i<4;i++)act('fourUndo')
      pickFour(0,1,2,3);act('fourOrdered')
      check('Ready for someone else')
    },
    cupsorder(){
      act('fourPass')
      ok(!story().includes('25 g')&&!story().includes('Closeness to my usual result'),'maker exposed')
      act('fourObserver');check('Closeness to what I’d try')
      pickFour(0,1,2,3);act('fourOrdered');check('The maker picked A')
      check('What went into cup A?')
      act('fourAgain');btn('[name=fourSetting][value=new]');act('fourBoth')
    },
    cupspair(){
      check('Make just two cups')
      window.newCups=doses()
      ok(newCups.length===2&&newCups.slice().sort().join()===[oldCups[0],oldCups[3]].sort().join(),'wrong pair')
      ok(all('tbody tr th').map(x=>x.textContent).join()==='1,2','old letters on test cups')
      ok(!story().includes('Cup A')&&!story().includes('Cup D'),'labels exposed before reveal')
    },
    cupshidden(){
      act('fourReady');check('Cup 1');check('Cup 2')
      ok(!story().includes('25 g')&&!story().includes('Cup A')&&!$('[data-side]'),'answers in first choice')
      window.correctNumber=newCups.indexOf(oldCups[0])+1
      btn('[data-cup="'+correctNumber+'"]')
      act('fourIsMaker');check('Closeness to my usual result')
      ok(!story().includes('25 g')&&!story().includes('Cup D')&&!story().includes('chosen'),'answers in second choice')
    },
    cupsreveal(){
      btn('[data-cup="'+correctNumber+'"]');act('fourReveal')
      check('Both choices repeated')
      check('Cup '+correctNumber+' matched A')
      ok(all('table')[0].innerText.includes('A'),'mapping missed')
      ok(localStorage.getItem('byfeel.notebook.1')===beforeFour,'copied cups to notebook')
      act('fourNote');check('New cups 1 and 2 correspond to '+newCups.map(x=>'ABCD'[oldCups.indexOf(x)]).join(' and '))
    },
    fourend(){
      exitFour();nav('home');ok(localStorage.getItem('byfeel.notebook.1')===beforeFour,'saved a comparison')
    },
    fourdone(){
      exitFour();nav('home')
      ok(localStorage.getItem('byfeel.notebook.1')===beforeFour,'leftover answers')
    },
    foldtest(){
      nav('practice');act('foldTest')
      inDialog('Can you keep both ways distinct?')
      inDialog('32 cm and 51 cm')
      act('chooseFolds')
      inDialog('two saved lessons');act('sampleFolds')
    },
    foldcap(){
      $('#foldLimit').closest('details').open=true
      fill('#foldLimit',30);ok($('#foldModes').hidden,'unfair comparison')
      inDialog('leave room to copy')
      fill('#foldLimit',120);inDialog('whole number')
      fill('#foldUnit','in');inDialog('13 in and 22 in')
      fill('#foldUnit','cm');inDialog('32 cm and 51 cm')
      $('#foldLimit').closest('details').open=false
    },
    foldready(){
      act('drawFolds');inDialog('Mark 1 of 4')
      ok($('dialog').classList.contains('passPrivate'),'trials must cover background')
      act('commitFold');inDialog('Tap the sheet or move')
      window.notesBefore=localStorage.getItem('byfeel.notebook.1')
    },
    foldone(){
      ok(!$('#foldLine').getAttribute('d'),'first mark visible')
      const svg=$('.foldPaper'),p=svg.createSVGPoint()
      p.x=111;p.y=103
      const pos=p.matrixTransform(svg.getScreenCTM())
      svg.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:pos.x,clientY:pos.y}))
      ok($('#foldLine').hasAttribute('d'),'picture tap missed')
      submitFold('adjust');inDialog('Mark 2 of 4')
    },
    foldtwo(){submitFold();inDialog('Mark 3 of 4')},
    foldthree(){submitFold();inDialog('Mark 4 of 4')},
    foldfour(){
      submitFold();inDialog('Both ways stayed distinct')
      ok(all('.foldSession h4').length===2,'no comparisons')
      inDialog('20.4 cm');ok(all('.foldScale i').length===4,'missing estimates')
    },
    foldchange(){
      act('newFolds')
      const s=$('.foldSession .kicker').textContent
      ok(!/32 cm|51 cm/.test(s),'reused test size')
      for(let i=0;i<4;i++)submitFold('swap')
      inDialog('The two ways changed places')
    },
    foldretry(){
      act('reviewFolds')
      act('makeFolds')
      inDialog('Put the screen away')
      ok(!$('#foldRuler')&&!$('.foldPaper'),'paper hint')
    },
    foldcopy(){
      for(let i=0;i<4;i++)submitFold('copy')
      inDialog('One mark for both makers')
      ok(localStorage.getItem('byfeel.notebook.1')===window.notesBefore,'practice answers persisted')
    },
    foldfinish(){
      act('endFolds');delete window.notesBefore
      ok(!$('dialog').open,'answers remained open')
      act('recall');act('foldTest')
      ok(!$('#dialog').innerText.includes('8 cm')&&!$('#dialog').innerText.includes('Review both ways'),'hints before recall')
      btn('#close');nav('home')
    },
    pairphotos(){
      act('closeSheet');nav('capture')
      fill('[name=by]','Sam')
      act('photoLine')
      putSheet('right04')
    },
    pairmarking(){
      for(const i of [0,8,53,45,22])markOnSheet(...window.testPoints[i])
      act('useSheet');fill('#depthSlider',40);act('checkDepth')
      inDialog('Keep the same proportion')
    },
    pairrule(){
      fill('[name=sheetEdge]','the left edge')
      fill('[name=sheetAction]','Press a fold here.')
      btn('#lineConsent');act('saveLine')
      check('Review your lesson');act('finish');act('save')
    },
    pairborn(){
      window.notesBefore=localStorage.getItem('byfeel.notebook.1')
      nav('practice');act('foldTest')
      ok($('#foldFirst').options.length===2,'unrelated line record')
      fill('#foldSecond',0);act('useMakers')
      inDialog('Use two different lessons')
      fill('#foldSecond',1);act('useMakers')
      inDialog('Check the task')
    },
    pairnames(){
      btn('#foldSame');act('useMakers')
      inDialog('Sam and Mira');inDialog('Try ')
      ok(!$('.foldSession details').open,'personal review exposed by default')
      act('makeFolds')
    },
    pairpaper(){
      submitFold();submitFold()
      inDialog('Mark 3 of 4')
    },
    pairwrites(){
      submitFold();submitFold()
      inDialog('Both ways stayed distinct')
      ok(localStorage.getItem('byfeel.notebook.1')===window.notesBefore,'answers went into notebook')
    },
    pairreads(){
      const checks=all('.foldSession h4').map(el=>el.textContent).sort()
      ok(checks.join(' ')==='Mira Sam','maker labels shifted')
      act('reviewFolds');act('drawFolds')
      for(let i=0;i<4;i++)submitFold('start')
      inDialog('One mark for both makers')
    },
    pairpaperend(){
      act('endFolds');delete window.notesBefore;nav('home')
      for(let j=0;j<2;j++){
        const saved=JSON.parse(localStorage.getItem('byfeel.notebook.1')).lessons[0]
        btn('[data-id="'+saved.id+'"]')
        act('delete');act('ok',$('dialog'))
      }
      check('Your notebook is empty')
    },
    guidehands(){
      act('duoFolds')
      inDialog('32 cm and 51 cm');act('drawFolds')
      for(let i=0;i<4;i++)submitFold()
      inDialog('Both ways stayed distinct')
      ok(all('.foldScale i').every(s=>s.offsetWidth>0),'missing bands')
      act('endFolds')
    },
    guidefold(){inDialog('One fold, three ways');ok($('#startFold')&&$('#dialog').open,'missing example')},
    foldbegin(){
      nav('compare');act('pastry')
      inDialog('One fold, three ways')
      ok(!$('#depthSlider'),'second choice leaked')
    },
    folddrawing(){
      act('deeper');inDialog('twice as deep')
      ok(!$('#newDepth').getAttribute('d'),'first guess set')
      act('checkDepth');inDialog('Mark the deeper sheet')
      fill('#depthSlider',20)
      ok(!$('#dialog').innerText.includes('same gap'),'suggestion leaked')
    },
    foldmargin(){
      act('checkDepth');inDialog('Keep the same gap from the starting edge')
      inDialog('40 cm');inDialog('20%')
    },
    foldblank(){
      act('newAngle');inDialog('30 cm')
      ok($('[data-act=useSheet]').disabled,'line already chosen')
      ok(!$('#dialog').innerText.includes('27%'),'target leaked')
    },
    foldchoice(){
      markOnSheet(140,116)
      ok(!$('[data-act=useSheet]').disabled,'placed mark missing')
      inDialog('Your choice is still private')
    },
    foldreveal(){
      act('useSheet');inDialog('farther from the starting edge');inDialog('about 27%')
      ok(!$('#sheetFrame').hasAttribute('tabindex'),'active after reveal')
    },
    foldrepeat(){
      act('changeRecipe');fill('#depthSlider',40);act('checkDepth')
      inDialog('Keep the same proportion');act('newAngle')
      markOnSheet(140,81)
    },
    foldproportion(){
      act('useSheet');inDialog('too close to tell apart');inDialog('about 40%')
    },
    foldspecial(){
      act('changeRecipe');fill('#depthSlider',92);act('checkDepth')
      inDialog('This line changed differently');act('againDepth')
      fill('#depthSlider',70);act('checkDepth')
      inDialog('Keep the same gap from the opposite edge');act('newAngle')
      markOnSheet(140,54);act('useSheet')
      inDialog('nearer the starting edge');inDialog('about 60%')
    },
    folddone(){act('closeSheet');nav('home')},
    linefilm(){this.askvideo()},
    linemark(){
      act('filmLine');inDialog('Tap a corner')
      markOnSheet(14,13);markOnSheet(270,13);markOnSheet(270,145)
      markOnSheet(14,145);markOnSheet(5,10)
      inDialog('Check the corner order')
      ok($('[data-act=useSheet]').disabled,'accepted outside tap')
    },
    linecheck(){
      act('undoSheet')
      const frame=$('#sheetFrame')
      for(const key of ['ArrowDown','Enter'])frame.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
      ok(!$('[data-act=useSheet]').disabled,'keyboard control')
      markOnSheet(136,66);inDialog('Allowing for small slips')
    },
    linedeep(){
      act('useSheet');fill('#depthSlider',40);act('checkDepth')
      inDialog('Keep the same proportion');ok(!$('[name=depth]'),'unnecessary measurements')
      fill('[name=sheetEdge]','the green edge');fill('[name=sheetAction]','Make a crease.')
      act('saveLine');inDialog('Check with the maker')
    },
    linerule(){
      btn('#lineConsent');act('saveLine')
      check('Review your lesson');check('Where the line goes')
      ok(!$('dialog').open,'line dialog remained')
    },
    linekept(){act('finish');act('save');check('Check my line')},
    lineshare(){
      act('share')
      const l=()=>JSON.parse($('#jsonView').textContent).moments[0]
      ok(!$('#withLines').checked&&!l().place,'placement permission')
      ok(l().cue.includes('green edge'),'words did not travel')
      btn('#withLines')
      const p=l().place
      ok(p.rule==='share'&&p.answer===40&&!p.corners&&!p.image&&!p.marks,'extra metadata')
      ok(!$('#jsonView').textContent.includes('data:image'),'frame included')
      btn('#close')
    },
    linepractice(){
      act('start');check('The written instruction');act('start')
      check('Where would the line go?')
      ok(!story().includes('about 40%'),'showed memory cue')
      act('privateLine');inDialog('whole sheet')
      act('byHand');fill('[name=depth]',30);act('measureLine')
      inDialog('30.0 cm sheet');act('doneMeasure')
      act('seeLine');check('Where the line goes');act('exit')
      act('recall');check('Put the screen away')
      ok(!story().includes('Make a crease'),'reveal before attempt')
      act('return');act('reveal');act('tryLine0');inDialog('whole sheet');btn('#close');act('exit')
    },
    lineedit(){
      act('edit')
      ok(!!$('[name=removePlace]'),'cannot remove line')
      fill('[name=action]','Do this instead.')
      submit('#edit')
    },
    linewithout(){
      ok(!$('[data-act=tryLine0]'),'kept stale automatic advice')
      act('save');act('share')
      ok(!$('#withLines'),'kept a removed guide');btn('#close')
    },
    linedone(){this.fastclean()},
    lineupload(){
      nav('capture');fill('[name=by]','Mira');act('photoLine');putSheet('left02')
    },
    linephoto(){
      inDialog('Tap a corner')
      markOnSheet(115,160);markOnSheet(113,35);markOnSheet(243,60)
      markOnSheet(197,178);markOnSheet(154,120)
      inDialog('Allowing for small slips')
    },
    linepermit(){
      act('useSheet');inDialog('twice as deep')
      fill('#depthSlider',20);act('checkDepth')
      inDialog('same gap from the starting edge')
      fill('[name=sheetEdge]','the left edge');fill('[name=sheetAction]','Press a fold here.')
      btn('#lineConsent');act('saveLine');inDialog('Enter the distance')
    },
    linedepth(){
      fill('[name=depth]',20);act('saveLine');check('Review your lesson')
      check('20 cm');check('same gap from the starting edge')
      act('finish');act('save');act('share');btn('#withLines')
      const text=$('#jsonView').textContent
      ok(text.includes('"tenths": 200')&&!text.includes('left02')&&!text.includes('data:image'),'record')
      const {low,mark,high,rule,answer,scale}=JSON.parse(text).moments[0].place
      btn('#close')
      return {low,mark,high,rule,answer,scale}
    },
    placeruler(){
      act('tryLine0');act('byHand')
      fill('[name=depth]',5);act('measureLine');inDialog('may not fit')
      fill('[name=depthUnit]','in');fill('[name=depth]',18);act('measureLine')
      inDialog('from the left edge');inDialog('18.0 in sheet')
      const s=$('#dialog h3').textContent
      ok(/^About 3[.][012] in/.test(s),'inch conversion')
      act('doneMeasure')
      return {ruler:s.split(' ')[1]}
    },
    linesave(){
      act('tryLine0');inDialog('Where would you put the line?')
      putSheet('right04')
    },
    linefile(){
      inDialog('How deep is your sheet?')
      fill('[name=depth]',5);act('myDepth');inDialog('might not fit')
      fill('[name=depth]',30);act('myDepth')
      inDialog('Tap a corner')
      for(const i of [0,8,53,45,40])markOnSheet(...window.testPoints[i])
      inDialog('Your choice is still private')
    },
    linetry(){
      act('useSheet')
      inDialog('farther from the starting edge')
      inDialog('Try moving toward')
      return {guide:$('#dialog').innerText.match(/guide is about (\d+)%/)[1]}
    },
    linecompare(){
      act('againPlace');ok(!$('#dialog').innerText.includes('guide is about'),'answer retained')
      for(const i of [0,8,53,45,13])markOnSheet(...window.testPoints[i])
      act('useSheet');inDialog('too close to tell apart')
    },
    linephotoend(){act('closeSheet');this.fastclean()},
    linezoom(){nav('capture');act('photoLine');putSheet('cover')},
    linefine(){
      const h=$('#sheetFrame').height/3
      for(const p of [[22,19],[262,19],[262,h-20],[22,h-20],[142,Math.round(h*.5)]])markOnSheet(...p)
      ok(!$('[data-act=fineSheet]').hidden,'no magnified request')
      act('fineSheet');inDialog('Closer look · your line')
      ok($('[data-act=useFine]').disabled,'zoom complete before new mark')
      markOnSheet(144,h/2)
    },
    lineexact(){
      act('useFine');inDialog('Allowing for small slips')
      act('fineSheet');inDialog('corner')
      act('cancelFine');inDialog('Check the marks')
    },
    linezoomend(){btn('#close');nav('home')},
    twins(){nav('practice');act('passes');check('Which pass would you choose?');ok(!story().includes('closer to the left edge'),'leaked answer')},
    backbeat(){act('wind');check('A moment earlier');ok(all('#choices img').length===2,'need both passes')},
    passanswer(){
      act('wind');check('At the decision')
      act('passBoth');check('The example uses a different pass')
      check('the spoon came closer to the left edge')
      ok(all('.passRecord img').length===4,'expected four')
    },
    mirrored(){
      act('anotherScoop');check('The bowl is mirrored')
      check('the right edge')
      ok(getComputedStyle($('#choices img')).transform!=='none','exercise still faces the same way')
      const rightReference=all('#choices rect').every(el=>+el.getAttribute('x')>220)
      ok(rightReference,'reference did not move to other side')
    },
    mirrortest(){
      act('wind');check('A moment earlier')
      const dots=()=>all('#choices circle').map(el=>+el.getAttribute('cx'))
      const before=dots()
      act('wind')
      const later=dots()
      ok((before[0]-later[0])*(before[1]-later[1])<0,'two strokes need opposite motion')
      act(later[0]>before[0]?'passA':'passB')
      check('You followed the change')
      check('rule picks')
    },
    mirrorback(){act('backScoop');check('the spoon came closer to the left edge')},
    freshstart(){if(!$("[data-act=testPass0]")){this.twins();this.backbeat();this.passanswer()}this.myvideo(true)},
    freshdots(){
      inDialog('Tap the spoon')
      dot('#passFrame',124,133);dot('#passFrame',37,110)
    },
    freshearlier(){
      fill('#leadTime',19);dot('#earlier',173,102)
      act('verifyPass',$('dialog'))
    },
    freshother(){
      if($('[data-act=byHand]'))act('byHand',$('dialog'))
      fill('#landingTime',26);dot('#landing',140,117)
      fill('#leadTime',25);dot('#earlier',94,158)
      act('verifyPass',$('dialog'))
      inDialog('Before you pass the phone')
      ok(!$('#showPair').checked,'prechecked permission')
      act('hideMyPass',$('dialog'));inDialog('Check permission')
    },
    freshcheck(){
      btn('#showPair');act('hideMyPass',$('dialog'));inDialog('Pass the phone')
      ok($('dialog').classList.contains('passPrivate'),'original page uncovered')
      act('makerReady',$('dialog'))
      inDialog('Which pass')
      ok(!$('dialog').innerText.includes('closer to')&&!$('dialog').innerText.includes('predicted'),'prediction shown')
      ok(all('#choices img',$('dialog')).length===2,'passes missing')
    },
    freshblind(){
      act('wind',$('dialog'));act('passBoth',$('dialog'))
      inDialog('old rule missed');inDialog('Both passes')
      ok(!$('#pauseAgree').checked,'prechecked revision')
      act('pauseRule',$('dialog'));inDialog('Check with the maker')
    },
    freshrevise(){
      fill('[name=changeCue]','Feel the weight on the spoon first.',$('dialog'))
      btn('#pauseAgree');act('pauseRule',$('dialog'))
      check('A later example');check('Feel the weight');check('Revised');check('Back to the original')
      ok(!$('[data-act=testPass0]'),'withdrawn direction still coaches')
      ok(all('.passRecord img').length===4,'new photos leaked')
    },
    freshresult(){
      act('save');act('share')
      ok(!$('#withPasses').checked,'prechecked share')
      const outgoing=()=>$('#jsonView').textContent
      ok(!outgoing().includes('approach')&&outgoing().includes('A later example'),'text lost warning')
      btn('#withPasses')
      ok(outgoing().includes('paused')&&outgoing().includes('Feel the weight'),'pause lost')
      ok(!outgoing().includes('attempt.byfeelclip')&&!outgoing().includes('Both passes'),'attempt leaked')
      btn('#close')
    },
    freshexception(){
      act('start')
      check('This move has an exception')
      ok(!$('#choices')&&!$('[data-act=testPass0]'),'paused rule tested')
      act('reviewException');check('Feel the weight')
      act('exit')
    },
    freshclear(){this.fastclean()},
    myvideo(together=false){
      act('testPass0')
      if(together)btn('#withMaker')
      ok(!$('#passConsent').checked&&$('#passFile').disabled,'skipped permission')
      btn('#passConsent')
      const data=new DataTransfer()
      const {reel}=JSON.parse($('#kitchenExample').textContent)
      data.items.add(new File([JSON.stringify(reel)],'attempt.byfeelclip',{type:'application/json'}))
      const file=$('#passFile')
      file.files=data.files;file.dispatchEvent(new Event('change'))
    },
    ownmark(){
      inDialog('Tap the spoon')
      fill('#passAt',3.25)
    },
    owncheck(){
      dot('#passFrame',140,117);inDialog('Tap the left edge');dot('#passFrame',37,110)
    },
    markoptions(){
      $('#otherInstants').open=true
      ok(!$('#otherInstants').hidden,'manual options withheld')
      const pictures=all('#timeChoices canvas')
      ok(pictures.length===3,'missing earlier views')
      dot('#timeChoices figure:last-child canvas',94,158)
      ok(!$('#otherInstants').open&&+$('#leadTime').value===25,'tap not applied')
      inDialog('Check the marks before seeing the direction')
    },
    ownresult(){
      fill('#leadTime',25)
      ok($('[data-act=verifyPass]').disabled,'filled a missing point')
      dot('#earlier',94,158)
      inDialog('Check the marks before seeing the direction')
      act('verifyPass',$('dialog'));inDialog('The direction is reversed')
      ok(!!$('[data-act=findReturn]'),'missing recheck')
    },
    passclose(){act('done',$('dialog'));act('exit');check('Two passes')},
    twinvideo(){this.askvideo()},
    phonebegin(){
      ok($('#take').videoWidth>0,'no phone reader')
      fill('#scrub',2.5);act('passes')
    },
    phonedots(){
      const canvas=$('#passFrame')
      ok(canvas&&canvas.width>=32,'missing camera canvas')
      dot('#passFrame',canvas.width*.47,canvas.height*.60)
      dot('#passFrame',canvas.width*.14,canvas.height*.50)
    },
    phoneproof(){
      ok($('#leadTime')&&$('#landing').width>0&&$('#earlier').width>0,'failed to read a movie pair')
      const data={width:$('#landing').width,height:$('#landing').height}
      btn('#close')
      return data
    },
    pairbegin(){
      ok($('#take').duration===5,'sample input')
      fill('#scrub',2.5)
      act('passes')
    },
    pairdots(){
      inDialog('Tap the moving part')
      dot('#passFrame',124,133);inDialog('Tap a fixed')
      act('untap',$('dialog'))
      const c=$('#passFrame')
      c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
      c.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))
      inDialog('Tap a fixed');act('untap',$('dialog'))
      dot('#passFrame',124,133);dot('#passFrame',37,110)
    },
    betweenframes(){
      fill('#leadTime',16)
      ok(!$('#seePass').hidden,'missing intervening pictures')
      $('#seePass').open=true
      fill('#betweenPass',18)
      act('selectBefore',$('dialog'))
      ok(+$('#leadTime').value===18&&$('[data-act=verifyPass]').disabled,'earlier mark was retained')
    },
    pairearly(){
      fill('#leadTime',19);dot('#earlier',124,133)
      ok($('[data-act=verifyPass]').disabled,'no change accepted')
      inDialog('barely changes')
      dot('#earlier',173,102);inDialog('closer to')
      act('verifyPass',$('dialog'))
    },
    pairreturn(){
      if($('[data-act=byHand]')){
        const c=$('#otherChoices canvas')
        ok(c,'no visual alternatives')
        act('checkArrival',$('dialog'));inDialog('Return to the landing')
        act('checkArrival',$('dialog'))
        dot('#otherChoices canvas',138,117)
      }
      inDialog('Other pass')
      fill('#landingTime',26);dot('#landing',140,117)
      fill('#leadTime',25);dot('#earlier',94,158)
      inDialog('farther');act('verifyPass',$('dialog'))
      ok(!$('#passAgree').checked,'photo permission')
      ok(all('.passEditor img').length===4,'all four photos')
    },
    pairlater(){
      fill('[name=move]','Lift the spoon.')
      fill('[name=part]','the spoon')
      fill('[name=landmark]','the left edge')
      btn('[name=rule][value=direction]')
      submit('#passForm');ok($('#dialog').open,'accepted without permission')
      btn('#passAgree');submit('#passForm')
      check('Review your lesson')
    },
    pairproof(){
      act('finish');act('save');act('share')
      ok(!$('#withPasses').checked&&!$('#jsonView').textContent.includes('approach'),'paired marks exposed')
      btn('#withPasses')
      ok($('#sharing').innerText.includes('4 pictures'),'wrong count')
      ok($('#jsonView').textContent.includes('approach'),'marks withheld')
      btn('#close')
    },
    pairkept(){act('edit');ok(!!$('[name=removePass]'),'missing pass removal');fill('[name=action]','A different move.');submit('#edit')},
    pairredact(){ok(!$('.passRecord')&&!$('[data-act=testPass0]'),'stale approval');act('save');act('share');ok(!$('#withPasses'),'still included');btn('#close')},
    pairclear(){this.fastclean()},
    boardstart(){
      nav('compare');act('board');check('Which mark is closer?')
      ok($('.edgeBoard')&&!$('#boardRow')&&!story().includes('three rows'),'grid answer visible')
    },
    boardview(){
      act('leftDot');check('Mark 1 appears 65 pixels')
      check('4 and 3 rows')
      act('tilted');check('65 and 78 pixels');check('gap closing')
    },
    boardside(){
      fill('#boardRow',4)
      check('65 and 104 pixels');check('leaves this open')
      act('flat');check('4 and 4 rows')
    },
    edgevideo(){act('closeBoard');this.askvideo()},
    edgeopen(){
      this.pairbegin()
    },
    edgetap(){
      fill('#passKind',3);inDialog('parallel in real life')
      dot('#passFrame',124,133);inDialog('Tap one end of the edge')
      dot('#passFrame',37,22);dot('#passFrame',40,27)
      inDialog('farther apart')
      dot('#passFrame',37,190);inDialog('opposite edge')
      dot('#passFrame',232,25);inDialog('Finish the opposite')
      dot('#passFrame',28,180);inDialog('lines overlap')
      dot('#passFrame',232,191)
    },
    edgelead(){
      fill('#leadTime',19);dot('#earlier',236,126)
      ok($('[data-act=verifyPass]').disabled,'outside edge accepted')
      dot('#earlier',173,102);inDialog('closer to the solid line')
      act('verifyPass',$('dialog'))
    },
    edgeother(){
      if($('[data-act=byHand]'))act('byHand',$('dialog'))
      fill('#landingTime',26);dot('#landing',140,117)
      fill('#leadTime',25);dot('#earlier',94,158)
      inDialog('farther away from the solid line')
      act('verifyPass',$('dialog'))
      ok(all('.passEditor .passPhoto svg [stroke-dasharray]').length===4,'missing edges')
    },
    edgekeep(){
      fill('[name=move]','Lift the spoon.')
      fill('[name=part]','the spoon')
      fill('[name=landmark]','the left guide')
      btn('[name=rule][value=direction]')
      btn('#passAgree');submit('#passForm');check('Review your lesson')
      check('parallel edges');act('finish');act('save')
    },
    edgeshare(){
      act('share')
      ok(!$('#withPasses').checked&&!$('#jsonView').textContent.includes('"far"'),'edge data shared by default')
      btn('#withPasses')
      ok($('#jsonView').textContent.includes('"far"'),'no edge data')
      btn('#close')
    },
    edgeattempt(){this.myvideo()},
    edgemark(){
      ok($('#passKind').value==='3'&&$('#passKind').options.length===2,'edge became point')
      fill('#passKind',2);dot('#passFrame',124,133)
      dot('#passFrame',36,18);dot('#passFrame',36,186)
    },
    edgecheck(){
      fill('#leadTime',19);dot('#earlier',173,102)
      act('verifyPass',$('dialog'));inDialog('The direction matches')
    },
    edgefeedback(){
      ok(all('.passEditor .passPhoto').length===4,'no visible comparison')
      act('done',$('dialog'))
    },
    edgedone(){this.fastclean()},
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
    clipfour(){
      window.fourBeforeMovie=localStorage.getItem('byfeel.notebook.1')
      window.matchThisCrop=true
      fill('#scrub',2.55);act('fourClip')
      check('Find the change')
    },
    fourallow(){
      const at=confirmCrop()
      ok(!$('#permit').checked,'preauthorized frames')
      act('use',$('dialog'));inDialog('Confirm permission')
      window.fourBeforeStrip=all('.stripGrid img').map(x=>x.src)
      ok(fourBeforeStrip.length===12,'missing original pictures')
      btn('#permit');act('use',$('dialog'))
      check('Pick three to compare')
      ok(!$('#take')&&!$('#stageTitle'),'original film remained visible')
      return {equalCrop:true,selected:at}
    },
    fourfrommovie(){
      check('three suggested views')
      const selected=all('[data-frame][aria-pressed=true]')
      const original=all('[data-frame]').find(b=>b.disabled)
      ok(selected.length===4&&selected.includes(original),'missing marker')
      const photos=selected.map(b=>$('img',b).src)
      ok(photos.every(x=>fourBeforeStrip.includes(x))&&new Set(photos).size===4,'unexpected views')
      act('fourUse')
      const mark=Number($('[name=fourPick]:checked').value)
      ok(photos[mark]===$('img',original).src,'mistaken marked picture')
      ok(all('.fourEdit img').every((im,i)=>im.src===photos[i]),'extra frame on card')
      fill('[name=fourTask]','Choose the scoop.');fill('[name=fourSign]','Motion')
      btn('#fourOK');submit('#fourDetails')
      for(const i of [2,3,1,0])btn('[data-sort="'+i+'"]')
      act('fourOrdered');act('fourPass')
      ok(!story().includes('Motion')&&!story().includes('More in'),'card answers leaked')
      ok(all('.fourGrid img').length===4,'more than four frames')
      return {selected:selected.map(b=>Number(b.dataset.frame)),mark}
    },
    fourresume(){
      act('leaveFour');act('ok',$('#dialog'))
      check('Find the change')
      ok($('#take')&&Math.abs($('#take').currentTime-2.55)<.2,'comparison lost film position')
      ok(localStorage.getItem('byfeel.notebook.1')===fourBeforeMovie,'card wrote the notebook')
      delete window.fourBeforeStrip
    },
    fastcrop(){
      fill('#scrub',2.55);act('askClip')
      check('Find the change')
    },
    faststrip(){
      fill('#span','5.5',$('#dialog'))
      ok($('#windowLabel').textContent.includes('0:00.0'),'wider interval')
      if(window.matchThisCrop){compareCrop();delete window.matchThisCrop}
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
