import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// @ts-expect-error local launcher is plain JavaScript, usable before dependency installation
import {settings} from '../scripts/settings.mjs'
test('local credentials survive restarts and leave existing .env unchanged',()=>{
 const root=mkdtempSync(join(tmpdir(),'hireflow-'))
 try{
  writeFileSync(join(root,'.env'),'existing')
  const first=settings(root)
  assert.deepEqual(settings(root),first)
  assert.equal(readFileSync(join(root,'.env'),'utf8'),'existing')
  assert.equal(statSync(join(root,'.hireflow/local.json')).mode&0o777,0o600)
  assert.match(first.MCP_TOKEN,/^[\w-]{43}$/)
  assert.notEqual(first.DEMO_PASSWORD,first.dbPassword)
 }finally{rmSync(root,{recursive:true,force:true})}
})
