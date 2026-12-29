import {readFileSync} from 'node:fs'
import {pbkdf2Sync,createDecipheriv,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import {lockHeader,canLock,privateText,lockCopy,unlockCopy} from '../app/private.mjs'
import {transfer,openTransfer,examples} from '../app/book.mjs'
const phrase='Example for functional tests only '+randomBytes(12).toString('hex')
const file=readFileSync('examples/Folding the corn.json','utf8')

test('real lesson opens in the app and independently in the native crypto library',async()=>{
  assert.ok(canLock())
  const sealed=await lockCopy(file,phrase)
  assert.ok(privateText(sealed))
  assert.doesNotMatch(sealed,/Folding the corn|data:image|by-feel\/1|JPEG\//)
  assert.deepEqual(await unlockCopy(sealed,phrase),openTransfer(file))
  const bytes=Buffer.from(sealed.slice(lockHeader.length),'base64')
  const key=pbkdf2Sync(phrase,bytes.subarray(0,16),600000,32,'sha256')
  const open=createDecipheriv('aes-256-gcm',key,bytes.subarray(16,28),{authTagLength:16})
  open.setAAD(Buffer.from(lockHeader))
  open.setAuthTag(bytes.subarray(-16))
  const body=Buffer.concat([open.update(bytes.subarray(28,-16)),open.final()])
  assert.equal(body.toString('utf8'),file)
})
test('access requires the right passphrase, and each export uses fresh randomness',async()=>{
  const text=transfer(examples[0])
  const first=await lockCopy(text,phrase),second=await lockCopy(text,phrase)
  assert.notEqual(first,second)
  assert.notDeepEqual(Buffer.from(first.slice(lockHeader.length),'base64').subarray(0,28),
    Buffer.from(second.slice(lockHeader.length),'base64').subarray(0,28))
  await assert.rejects(unlockCopy(first,'Incorrect phrase '+phrase),/Nothing was saved/)
  await assert.rejects(unlockCopy(first.slice(0,-8),phrase),/Nothing was saved/)
  assert.deepEqual(await unlockCopy(first,phrase),openTransfer(text))
})
test('malformed files and short phrases stop with no fallback',async()=>{
  await assert.rejects(lockCopy(file,'short'),/at least 16/)
  await assert.rejects(lockCopy(file,'                      '),/at least 16/)
  await assert.rejects(lockCopy('{"surprise":42}',phrase))
  await assert.rejects(unlockCopy(lockHeader+'X'.repeat(6000250),phrase))
  await assert.rejects(unlockCopy(lockHeader+'abc!',phrase))
  await assert.rejects(unlockCopy('BY FEEL private lesson 4\n'+file,phrase))
  assert.equal(privateText(file),false)
})
