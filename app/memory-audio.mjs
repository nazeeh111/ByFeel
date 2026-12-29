// A deliberately narrow audio format. Only a contiguous selection is retained.
// Mono, signed 16 bit samples at 16 kHz. No file names, tags, recording headers,
// hidden channels or audio URLs are copied from the source.
const cueRate=16000
const cueMax=cueRate*8
export function checkedAudio(s){
  if(typeof s!=='string'||s.length>341336||s.length<10668||s.length%4||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('Invalid sound sample.')
  const n=atob(s).length
  if(n<8000||n>2*cueMax||n%2)throw Error('Invalid sound duration.')
  return s
}
export function soundCut(pcm,from,to,rate=cueRate) {
  if(!(Number.isFinite(from)&&Number.isFinite(to)&&Number.isInteger(rate)&&rate>=8000&&rate<=96000&&
    from>=0&&to<=pcm.length/rate+.00001&&to-from>=.249999&&to-from<=8.00001))throw Error('Select between a quarter second and eight seconds.')
  const n=Math.round((to-from)*cueRate)
  const bytes=new Uint8Array(n*2),view=new DataView(bytes.buffer)
  let energy=0
  for(let i=0;i<n;i++){
    const value=pcm[Math.min(pcm.length-1,Math.floor((from+i/cueRate)*rate))]
    if(!Number.isFinite(value))throw Error('Unreadable audio sample.')
    view.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,value))*32767),true)
    energy+=value*value
  }
  if(energy/n<1e-10)throw Error('This part sounds silent. Choose another moment.')
  let binary=''
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return checkedAudio(btoa(binary))
}
export function waveBytes(s){
  const data=atob(checkedAudio(s))
  const u=new Uint8Array(44+data.length),v=new DataView(u.buffer)
  const text=(i,x)=>{for(let j=0;j<x.length;j++)u[i+j]=x.charCodeAt(j)}
  text(0,'RIFF');v.setUint32(4,36+data.length,true);text(8,'WAVEfmt ')
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
  v.setUint32(24,cueRate,true);v.setUint32(28,2*cueRate,true)
  v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,data.length,true)
  for(let i=0;i<data.length;i++)u[i+44]=data.charCodeAt(i)
  return u
}
export function waveUri(s){
  const u=waveBytes(s)
  let str=''
  for(let i=0;i<u.length;i+=8192)str+=String.fromCharCode(...u.subarray(i,i+8192))
  return 'data:audio/wav;base64,'+btoa(str)
}
