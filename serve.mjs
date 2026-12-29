import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import './build.mjs'

const port=Number(process.env.PORT||4177)
const file=new URL('./dist/BY FEEL.html',import.meta.url)
const server=createServer((req,res)=>{
  const allowed=['127.0.0.1:'+port,'localhost:'+port]
  if(!allowed.includes(req.headers.host) || !['GET','HEAD'].includes(req.method) ||
    !['/','/index.html','/BY%20FEEL.html'].includes(req.url)) {
    res.writeHead(404);res.end();return
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()'})
  res.end(readFileSync(file))
})
server.on('error',e=>{console.error(e.message); process.exitCode=1})
server.listen(port,'127.0.0.1',()=>console.log('BY FEEL is at http://127.0.0.1:'+port+'/'))
