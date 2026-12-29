// Optional local fallback for a phone MP4 or MOV the browser cannot play.
// Only the named source file is read. No image, audio or filename leaves here.
import {spawnSync} from 'node:child_process'
import {writeFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {checkedReel,clipFormat} from './app/film.mjs'
const args=process.argv.slice(2)
const includeSound=args.at(-1)==='--sound'
if(includeSound)args.pop()
const [input,out,from='0',duration='20']=args
if(args.length>4||!input||!out||!out.endsWith('.byfeelclip')||!Number.isFinite(+from)||+from<0||
   !(+duration>=.5&&+duration<=20)||!statSync(input).isFile()){
  console.error('Use node clip.mjs video.mov private.byfeelclip [start in seconds] [length from 0.5 to 20 seconds] [--sound]')
  process.exit(2)
}
const result=spawnSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file,pipe',
  '-ss',String(+from),'-f','mov','-i',resolve(input),'-t',String(+duration),'-map','0:v:0','-an','-sn','-dn',
  '-vf','fps=8,scale=320:320:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,setsar=1',
  '-frames:v','160','-flags','+bitexact','-map_metadata','-1','-q:v','4','-f','image2pipe','-vcodec','mjpeg','pipe:1'],
  {maxBuffer:9e6,timeout:60000})
if(result.status!==0)throw Error(result.error?.code==='ENOENT'?'Install FFmpeg or set FFMPEG to its location.':'Could not open this recording locally. Try a shorter MP4 or MOV.')
const bytes=result.stdout,images=[]
for(let p=0;p<bytes.length;){
  if(bytes[p]!==255||bytes[p+1]!==216)throw Error('Expected a complete frame.')
  const last=bytes.indexOf(Buffer.from([255,217]),p+2)
  if(last<0)throw Error('Incomplete frame.')
  images.push('data:image/jpeg;base64,'+bytes.subarray(p,last+2).toString('base64'))
  p=last+2
}
const soundtrack={}
if(includeSound){
  const raw=spawnSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file,pipe',
    '-ss',String(+from),'-f','mov','-i',resolve(input),'-t',String(images.length/8),
    '-map','0:a:0','-vn','-sn','-dn','-ar','16000','-ac','1','-f','s16le','pipe:1'],
    {maxBuffer:655360,timeout:60000})
  if(raw.status!==0||Math.abs(raw.stdout.length/32000-images.length/8)>.15)
    throw Error('No matching audio stream. Leave off --sound for a silent frame file.')
  soundtrack.pcm16=raw.stdout.toString('base64')
}
const reel=checkedReel({format:clipFormat,fps:8,images,...soundtrack})
writeFileSync(out,JSON.stringify(reel),{flag:'wx',mode:0o600})
console.log('Saved',images.length,(includeSound?'frames including recorded audio (':'silent frames (')+images.length/8+' s). Keep this file as private as the original. Open it in Capture.')
