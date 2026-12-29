// Optional local edition with an unmodified FFmpeg runtime in a private
// worker. Do not include the generated edition in the portable distribution.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import './build.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
const core=readFileSync('work/ff-core.js')
const wasm=gunzipSync(readFileSync('work/ff-core.wasm.gz'))
if(sha(core)!=='620c14438d1c05ca7dab489417b64fb272218b985921e5ab8b0a725d94117505'||
   sha(wasm)!=='835a6df221f059011db44c2d3a77bdfc3028518e505e9deb05c380ccc6fd5996')
  throw Error('Prepare the pinned reader first with python3 -B tools-video.py')
const worker=Buffer.concat([core,Buffer.from('\n'),readFileSync('app/reader-worker.js')])
const payload=JSON.stringify({worker:worker.toString('base64'),wasm:wasm.toString('base64')})
const notice='Optional unmodified local installation of @ffmpeg/core 0.13.0. FFmpeg build GPL-2.0-or-later. Source and build instructions at https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.13.0 and https://ffmpeg.org/ . JavaScript wrapper follows.\n'+readFileSync('work/ff-notice.txt','utf8')
const html=readFileSync('dist/BY FEEL.html','utf8')
  .replace("script-src 'sha256-","worker-src blob:; script-src 'wasm-unsafe-eval' 'sha256-")
  .replace('<body>',()=>'<body>\n<script type="application/json" id="localDecoder">'+payload+'</script>\n<!-- '+notice.replaceAll('--','–')+' -->')
if(!html.includes('id="localDecoder"')||!html.includes('worker-src blob:;')||!html.includes("connect-src 'none'"))throw Error('Invalid local policy')
writeFileSync('BY FEEL.html',html)
console.log('Local edition',Buffer.byteLength(html),'bytes')
