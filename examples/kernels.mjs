// Re-create the illustrated demo from the licensed five-view video. Read
// only the inside of the bowl. No participant audio, raw film, names, wall
// times or image metadata are in the lesson. Output stays in work for review.
import {spawnSync} from 'node:child_process'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {transfer} from '../app/book.mjs'
import {checkedReel} from '../app/film.mjs'
const file='work/media/technique_error_1.mp4'
const sha=b=>createHash('sha256').update(b).digest('hex')
if(sha(readFileSync(file))!=='01dbcc0c543e5ab23a30fa4a70d1586233a72ab59cd72309846d32104c1665e4')
  throw Error('Use the official sample fetched by research/get.py.')
const output='work/rebuilt-example'
mkdirSync(output,{recursive:true})
function run(args,input){
  const r=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin',...args],
      {input,maxBuffer:16000000,timeout:45000})
  if(r.status!==0)throw Error(String(r.stderr||r.error))
  return r.stdout
}
const size=200,w=272,h=220
function sample(filter,count){
  return run(['-i',file,'-an','-vf',filter+',crop=88:88:942:38,scale=200:200:flags=lanczos',
    '-fps_mode','passthrough','-frames:v',String(count),'-pix_fmt','rgb24','-f','rawvideo','-'])
}
const decoded=Buffer.concat([sample('fps=8',40),sample('trim=start_frame=56:end_frame=80,select=not(mod(n\\,2))',12),
  sample('trim=start_frame=73:end_frame=84,select=eq(n\\,0)+eq(n\\,2)+eq(n\\,8)+eq(n\\,10)',4)])
const total=56
if(decoded.length!==size*size*total*3)throw Error('Check clip duration.')
const canvas=Buffer.alloc(w*h*total*3)
// A circular matte is burned into every frame. This radius and these
// coordinates were checked visually only for the pinned recording.
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=x-(w-size)/2,j=y-(h-size)/2
  const a=Math.hypot(i-99.5,j-99.5)
  const paper=a<100?[239,233,216]:a<102?[135,167,145]:[24,63,56]
  const opacity=Math.min(1,Math.max(0,95-a))
  for(let n=0;n<total;n++)for(let c=0;c<3;c++){
    const f=opacity?decoded[3*((size*n+j)*size+i)+c]:0
    canvas[3*((h*n+y)*w+x)+c]=Math.round(f*opacity+paper[c]*(1-opacity))
  }
}
const jpeg=run(['-f','rawvideo','-video_size',w+'x'+h,'-framerate','8','-pixel_format','rgb24','-i','-',
  '-an','-q:v','4','-flags','+bitexact','-map_metadata','-1','-vcodec','mjpeg','-f','image2pipe','-'],canvas)
const images=[]
for(let pos=0;pos<jpeg.length;){
  const end=jpeg.indexOf(Buffer.from([255,217]),pos+2)
  if(end<0)throw Error('Incomplete demo image')
  images.push('data:image/jpeg;base64,'+jpeg.subarray(pos,end+2).toString('base64'))
  pos=end+2
}
if(new Set(images.slice(0,40)).size!==40||new Set(images.slice(40,52)).size!==12||new Set(images.slice(52)).size!==4||images.length!==total)throw Error('Check for repeated pictures')
const reel=checkedReel({format:'by-feel/clip-1',fps:8,images:images.slice(0,40)})
const frames=images.slice(40,52)
const passImages=images.slice(52)
const lesson={title:'Folding the corn',by:'',kind:'open',example:true,instruction:'Mix the corn without spilling any over the edge.',
  moments:[{at:74/30,near:66/30,reason:'manual',sense:'sight',cue:'Watch the bowl of the spoon reappear over the kernels.',
    action:'Begin the next sweep when the first spoonful falls back. Look beyond the crop to check the rim.',
    early:'The kernels still hide most of the spoon.',late:'',change:'unknown',
    adapt:'In a smaller bowl, try a shorter sweep. Watch how close the kernels get to the rim.',
    stills:[frames[9],frames[5]],judged:true,replay:{images:frames,mark:9,interval:67}}],samples:[],credit:'captaincook4d'}
for(const [name,text] of [['passes.json',JSON.stringify(passImages)],['Folding the corn.json',transfer(lesson,{pictures:true,replays:true})],['mix.byfeelclip',JSON.stringify(reel)]]){
  const dest=output+'/'+name
  try{writeFileSync(dest,text,{flag:'wx'})}
  catch(err){if(err.code!=='EEXIST'||readFileSync(dest,'utf8')!==text)throw err}
  console.log(sha(text),dest)
}
