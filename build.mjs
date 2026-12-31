import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {kitchenCard} from './app/card.mjs'
import {pocketFile} from './app/pass.mjs'
import {transfer,examples} from './app/book.mjs'
import {spiral} from './app/move.mjs'
import {swirlPair} from './app/two-ways.mjs'
import {scoopFrames} from './app/next-scoop.mjs'
import {passStyle} from './app/pass-view.mjs'
import {spoonExample,fleetingExample,passesExample} from './app/example.mjs'
import {toastExample} from './app/color.mjs'

const read=path=>readFileSync(join('app',path),'utf8')
const uri=(path,type)=>'data:'+type+';base64,'+readFileSync(join('app',path)).toString('base64')
const list=['credit','model','glass','questions','surprise','encode','signals','measure','pour','rules','move','detail','follow','parallel','straight-edge','view-angle','approach','other-pass','reacquire','spot-color','pass-search','local-color','assist-pass','sheet','placement','shade','memory-audio','call-paths','window-table','window','closer','calls','switch','book','film','last','last-view','software','ui','ear','gauge','contrast','water','bracket','show','ellipse','line','line-fit','find-line','glass-view','glass-controls','glass-input','glass-teach','glass-adapt','glass-practice','trace','color','replay','example','edge-view','board-example','pass-view','pair-check','next-scoop','pass-focus','sheet-canvas','place-ruler','fold-test','fold-drill','place-view','keep-line','rewind','return','complete','return-view','rehearsal','capture','practice','window-view','decision','two-ways','kitchens','notice','notice-check','four','four-view','card','pass','private','main']
const encoder=read('vendor/jpeg-encoder.js')
if(createHash('sha256').update(encoder).digest('hex')!=='00bde8df2517eca556669ab6fc27b414e9ba3fc52a0a71e1e37ec7c5f19c3d34')throw Error('Check JPEG dependency.')
const js='const packagedJPEG=(function(window,module){\n'+encoder+'\nreturn encode\n})({},undefined);\n'+list.map(name=>read(name+'.mjs').replace(/^import [^\n]*$/gm,'').replace(/^export /gm,''))
  .join('\n').replaceAll('assets/spoon.jpg',uri('assets/spoon.jpg','image/jpeg'))
const css=(read('style.css')+'\n'+read('motion.css')+'\n'+read('color.css')+'\n'+read('replay.css')+'\n'+read('glass.css')+'\n'+read('sheet.css')+'\n'+read('four.css')+'\n'+passStyle).replace(/assets\/([A-Za-z]+\.ttf)/g,m=>uri(m,'font/ttf'))
const hash=text=>createHash('sha256').update(text).digest('base64')
const licenses=read('assets/glass-photo-LICENSE.txt')+'\n'+read('vendor/jpeg-js-LICENSE.txt')+'\n'+['instrumentsans','instrumentserif'].map(name=>read('assets/'+name+'-OFL.txt')).join('\n').replaceAll('--','–')
const shell=read('index.html').replace('assets/spoon.svg',uri('assets/spoon.svg','image/svg+xml'))
  .replace('<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="motion.css"><link rel="stylesheet" href="color.css"><link rel="stylesheet" href="replay.css"><link rel="stylesheet" href="glass.css"><link rel="stylesheet" href="sheet.css"><link rel="stylesheet" href="four.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="main.mjs"></script>','%%CONTENT%%')
  .replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="%%POLICY%%">')
  .replace(/<noscript>.*<\/noscript>/,'<noscript>%%FALLBACK%%</noscript>')
  .replace('</html>',()=>'<!-- Bundled JPEG and font licenses\n'+licenses+'\n-->\n</html>')
const code="(function(){\n'use strict';\nconst packedShell="+JSON.stringify(shell).replaceAll('<','\\u003c')+";\n"+js+"\n})();"
if(code.match(/<\/script/i))throw Error('Unexpected script terminator')
const policy="default-src 'none'; script-src 'sha256-"+hash(code)+"'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src blob: data:; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none';"
const corn=readFileSync('examples/Folding the corn.json','utf8')
const passes=JSON.parse(readFileSync('examples/passes.json','utf8'))
const reel=JSON.parse(readFileSync('examples/mix.byfeelclip','utf8'))
const intro=JSON.stringify({passes,reel,lesson:corn}).replaceAll('<','\\u003c')
const html=shell.replace('%%POLICY%%',()=>policy)
  .replace('%%FALLBACK%%','Enable JavaScript in a browser to use BY FEEL offline.')
  .replace('%%CONTENT%%',()=>'<script type="application/json" id="kitchenExample">'+intro+'</script><script>'+code+'</script>')
new Function(code)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/BY FEEL.html',html)
writeFileSync('dist/Two kitchens.html',html.replace('<body>','<body><span hidden id="startRound"></span>'))
writeFileSync('dist/Your moment.html',html.replace('<body>','<body><span hidden id="startCheck"></span>'))
writeFileSync('dist/One fold.html',html.replace('<body>','<body><span hidden id="startFold"></span>'))
writeFileSync('dist/Four moments.html',html.replace('<body>','<body><span hidden id="startFour"></span>'))
writeFileSync('dist/One pour.html',html.replace('<body>','<body><span hidden id="startPour"></span>'))
const demo=structuredClone(examples[0])
demo.moments.push({at:null,near:null,reason:'manual',sense:'sight',
  cue:'The dip holds a shallow groove behind the spoon.',action:'Start at the outside and spiral gently inward. Lift in the center.',
  early:'The surface closes behind the spoon.',late:'',change:'wait',adapt:'',stills:[],moves:[spiral()]})
writeFileSync('dist/Mira’s dip.html',pocketFile(transfer(demo,{author:true,movements:true}),shell,code,policy))
writeFileSync('dist/Folding the corn.html',pocketFile(corn,shell,code,policy))
const spoon=spoonExample(JSON.parse(corn).lesson)
const extraScoop=JSON.stringify(scoopFrames(reel.images))
writeFileSync('dist/Two passes.html',pocketFile(transfer(passesExample(passes),{passes:true}),shell,code,policy)
  .replace('<body>',()=>'<body><script type="application/json" id="laterScoop">'+extraScoop+'</script>'))
writeFileSync('dist/Just right.html',pocketFile(transfer(fleetingExample(JSON.parse(corn).lesson),{replays:true,pictures:true,calls:true}),shell,code,policy))
writeFileSync('dist/One spoon.html',pocketFile(transfer(spoon,{replays:true,pictures:true,calls:true}),shell,code,policy))
writeFileSync('dist/Corn kitchen card.html',kitchenCard(corn))
writeFileSync('dist/Two rhythms.html',pocketFile(transfer(swirlPair(),{movements:true}),shell,code,policy))
writeFileSync('dist/Toast.html',pocketFile(transfer(toastExample),shell,code,policy))
if(!process.argv.includes('--file-only'))console.log('Offline build',Buffer.byteLength(html),'bytes')
