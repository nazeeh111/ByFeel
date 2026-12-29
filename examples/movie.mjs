// Optional video test fixture, constructed locally and excluded from releases.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const path='work/mix.mp4'
const raw='work/media/technique_error_1.mp4'
const digest=b=>createHash('sha256').update(b).digest('hex')
export function sampleMovie(){
  if(digest(readFileSync(raw))!=='01dbcc0c543e5ab23a30fa4a70d1586233a72ab59cd72309846d32104c1665e4')
    throw Error('Use research/get.py to prepare the public input.')
  const r=spawnSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-i',raw,'-an',
    '-vf','crop=400:230:770:0,fps=24,scale=480:276:flags=lanczos',
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','24','-preset','medium','-map_metadata','-1',
    '-metadata','comment=CaptainCook4D, Peddi et al., Apache-2.0. BY FEEL cropped view two, removed audio and reencoded.',
    '-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{maxBuffer:4e6,timeout:45000})
  if(r.status!==0||!r.stdout.length)throw Error('Could not prepare the movie sample.')
  if(existsSync(path)){
    if(!r.stdout.equals(readFileSync(path)))throw Error('Existing test film differs. Use a fresh working copy to generate this file.')
  }else writeFileSync(path,r.stdout,{mode:0o600,flag:'wx'})
  return path
}
