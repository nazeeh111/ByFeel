// BY FEEL compatibility reader. Runs only inside a throwaway worker in
// the optional local build. FFmpeg's filesystem is memory-only.
// It reads one user-selected File. There are no user-supplied commands.
;(() => {
  function encodeBytes(bytes) {
    let str=''
    for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
    return btoa(str)
  }
  let phase='input'
  function stageReader(name){phase=name;postMessage({phase})}
  async function run({wasm,file,start}){
    if(!Number.isFinite(start)||start<0||start>86400||!file?.size||file.size>72*1024*1024)
      throw Error('input')
    stageReader('unpacking')
    if(typeof wasm==='string'){
      if(Uint8Array.fromBase64)wasm=Uint8Array.fromBase64(wasm)
      else{
        const s=atob(wasm)
        wasm=new Uint8Array(s.length)
        for(let i=0;i<s.length;i++)wasm[i]=s.charCodeAt(i)
      }
    }
    if(wasm.byteLength!==34716119)throw Error('module')
    // Serve the module from this worker's private bytes. The core's loader
    // receives a local Response, with no request, service worker or network.
    const key='byfeel:local-decoder'
    globalThis.fetch=async url=>{
      if(url!==key)throw Error('No external resources')
      return new Response(wasm,{headers:{'Content-Type':'application/wasm'}})
    }
    stageReader('starting')
    const core=await createFFmpegCore({mainScriptUrlOrBlob:'local#'+btoa(JSON.stringify({wasmURL:key}))})
    core.setLogger(()=>{})
    core.setProgress(({time})=>{
      if(Number.isFinite(time))postMessage({step:Math.min(20,Math.max(0,Math.round(time/1e6)))})
    })
    stageReader('reading')
    const bytes=new Uint8Array(await file.arrayBuffer())
    core.FS.writeFile('/source.mov',bytes,{canOwn:true})
    const input=['-hide_banner','-loglevel','error','-protocol_whitelist','file,pipe','-threads','1',
      '-ss',String(start),'-f','mov','-max_pixels','11000000','-i','/source.mov']
    // On a slow host even a progressing decode can reach the old 20 minute
    // ceiling near the final frame. Keep a hard cap on each pass as well
    // as the independent stall timer and explicit cancel in software.mjs.
    const decodeLimit=40*60*1000
    core.setTimeout(decodeLimit)
    stageReader('decoding')
    const result=await core.exec(...input,'-map','0:v:0','-t','20','-an','-sn','-dn','-vf',
      'fps=8,scale=320:320:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=fast_bilinear,setsar=1',
      '-frames:v','160','-map_metadata','-1','-flags','+bitexact','-c:v','mjpeg','-threads','1','-q:v','5','/clip%03d.jpg')
    if(result!==0)throw Error('unsupported')
    stageReader('frames')
    const files=core.FS.readdir('/').filter(s=>/^clip\d{3}\.jpg$/.test(s)).sort()
    if(files.length<4||files.length>160)throw Error('length')
    const reel={format:'by-feel/clip-1',fps:8,images:[]}
    let total=0
    for(const name of files){
      const frame=core.FS.readFile('/'+name)
      if((total+=frame.byteLength)>6650000)throw Error('size')
      reel.images.push('data:image/jpeg;base64,'+encodeBytes(frame))
    }
    // An absent or incompatible audio stream never blocks a visual lesson.
    try{
      core.reset()
      // Use the same bounded decode budget as the video. The visual pass
      // may already have used several minutes on a low-power device.
      // Keep the parent watchdog informed while audio is still progressing.
      let second=-1
      core.setProgress(({time})=>{
        if(!Number.isFinite(time))return
        const now=Math.min(20,Math.floor(time/1e6))
        if(now>second){second=now;stageReader('frames')}
      })
      core.setTimeout(decodeLimit)
      const code=await core.exec(...input,'-map','0:a:0','-t',String(files.length/8),
        '-vn','-sn','-dn','-ac','1','-ar','16000','-f','s16le','/cue.pcm')
      if(code===0){
        const pcm=core.FS.readFile('/cue.pcm')
        if(pcm.length<=640000&&Math.abs(pcm.length/32000-files.length/8)<=.15)reel.pcm16=encodeBytes(pcm)
      }
    }catch{}
    return reel
  }
  globalThis.onmessage=async event=>{
    try{postMessage({reel:await run(event.data)})}
    catch(err){postMessage({error:'decode',phase})}
  }
})()
