// Optional, private local installation. This data block exists only in
// the expanded build. A learner file contains neither the binary nor a
// network path to it. Only user-selected data goes to the temporary reader.
export function readerInstalled(){
  return !!document.getElementById('localDecoder')&&typeof Worker==='function'&&
    typeof WebAssembly==='object'
}
export function canReadMovie(file){
  return readerInstalled()&&!!file&&file.size>0&&file.size<=72*1024*1024&&
    (/\.(mp4|mov|m4v)$/i.test(file.name)||/^video\/(mp4|quicktime)$/i.test(file.type))
}
export function readMovie(file,start,signal,status){
  return new Promise((resolve,reject)=>{
    if(signal.aborted||!canReadMovie(file)||!Number.isFinite(start)||start<0||start>=86400)
      return reject(Error('Choose an MP4 or MOV up to 72 MB and a start time in seconds.'))
    let worker=null,url='',clock,settled=false
    function done(err,result){
      if(settled)return
      settled=true
      worker?.terminate()
      clearTimeout(clock)
      if(url)URL.revokeObjectURL(url)
      signal.removeEventListener('abort',cancel)
      if(err)reject(err)
      else resolve(result)
    }
    const cancel=()=>done(new DOMException('Stopped','AbortError'))
    const failure=()=>done(Error('The built-in reader could not open this part. Try a shorter MP4 or choose another start.'))
    let last=-1
    const watch=()=>{clearTimeout(clock);clock=setTimeout(failure,180000)}
    signal.addEventListener('abort',cancel,{once:true})
    try{
      const unbase64=s=>{
        if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s)
        const data=atob(s),v=new Uint8Array(data.length)
        for(let i=0;i<data.length;i++)v[i]=data.charCodeAt(i)
        return v
      }
      const payload=JSON.parse(document.getElementById('localDecoder').textContent)
      url=URL.createObjectURL(new Blob([unbase64(payload.worker)],{type:'text/javascript'}))
      worker=new Worker(url)
      watch()
      worker.onerror=event=>{console.warn('Local video reader could not start',event.lineno);failure()}
      worker.onmessage=({data})=>{
        if(data.reel)done(null,data.reel)
        else if(data.error){console.warn('Local video reader stopped at',data.phase);failure()}
        else if(data.phase){watch();status(data.phase)}
        else if(Number.isInteger(data.step)&&data.step>last){last=data.step;watch();status(data.step)}
      }
      worker.postMessage({file,wasm:payload.wasm,start})
    }catch{failure()}
  })
}
