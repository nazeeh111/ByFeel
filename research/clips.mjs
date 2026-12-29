import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {W,H,frameChange,findMoments} from '../app/signals.mjs'
import assert from 'node:assert/strict'
const ffmpeg=process.env.FFMPEG||'ffmpeg'
const views=[]
for(const file of readdirSync('work/media').filter(s=>s.endsWith('.mp4')).sort()){
  // One decode per montage. Same pixels and grid sizes as the browser.
  const path='work/media/'+file
  const ff=spawnSync(ffmpeg,['-v','error','-nostdin','-i',path,'-an','-vf',
    'fps=7,scale=320:40:flags=area,format=gray','-f','rawvideo','pipe:1'],{maxBuffer:4000000})
  if(ff.status!==0) throw Error(ff.stderr?.toString()||String(ff.error))
  const frames=ff.stdout.length/(W*H*5)
  assert.ok(Number.isInteger(frames)&&frames>=34)
  for(let x=0;x<5;x++){
    const track=[]
    let last
    for(let i=0;i<frames;i++){
      const a=new Uint8Array(W*H)
      for(let y=0;y<H;y++){
        const p=((i*H+y)*5+x)*W
        a.set(ff.stdout.subarray(p,p+W),y*W)
      }
      if(last) track.push({time:(i+.5)/7,...frameChange(last,a)})
      last=a
    }
    const picks=findMoments(track).map(({time,reason})=>({seconds:+time.toFixed(3),reason}))
    views.push({file,column:x+1,frames,unclear:track.filter(t=>t.unclear).length,picks})
  }
}
assert.equal(views.length,25)
const result={fps:7,audio:false,decoder:spawnSync(ffmpeg,['-version'],{encoding:'utf8'}).stdout.split('\n')[0],
  totalViews:views.length,viewsWithSuggestions:views.filter(v=>v.picks.length).length,
  count:views.reduce((s,v)=>s+v.picks.length,0),views}
writeFileSync('reports/clips.json',JSON.stringify(result,null,2)+'\n')
console.log(result.totalViews,result.viewsWithSuggestions,result.count,views[15],views[0])
