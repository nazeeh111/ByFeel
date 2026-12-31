import test from 'node:test'
import assert from 'node:assert/strict'
import {previewHandler} from '../serve.mjs'

test('the preview keeps camera access opt-in and offers the notebook only',()=>{
  const file=Buffer.from('test notebook')
  for(const enabled of [undefined,false,true]){
    const serve=previewHandler(file,4177,enabled)
    for(const host of ['127.0.0.1:4177','localhost:4177']){
      for(const url of ['/','/BY%20FEEL.html','/index.html']){
        for(const method of ['GET','HEAD']){
          const response={writeHead(status,headers){this.status=status;this.headers=headers},end(body){this.body=body}}
          serve({headers:{host},method,url},response)
          assert.equal(response.status,200)
          assert.equal(response.headers['Permissions-Policy'],
            'camera='+(enabled?'(self)':'()')+', microphone=(), geolocation=()')
          assert.equal(response.headers['Cache-Control'],'no-store')
          assert.equal(response.body,method==='GET'?file:undefined)
        }
      }
    }
    const rejected={writeHead(n){this.code=n},end(data){this.data=data}}
    serve({headers:{host:'localhost:4177'},method:'POST',url:'/'},rejected)
    assert.equal(rejected.code,404)
    assert.equal(rejected.data,undefined)
  }
})
