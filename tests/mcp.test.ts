import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID,randomBytes} from 'node:crypto'
import pg from 'pg'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {app} from '../server/src/app.ts'
test('MCP discovery, workspace persistence, private mutations and validation',async()=>{
 const connectionString=process.env.TEST_DATABASE_URL
 assert(connectionString && new URL(connectionString).pathname.endsWith('_test'))
 const db=new pg.Pool({connectionString}),workspace=randomUUID(),token=randomBytes(32).toString('base64url')
 const server=app(db,{APP_URL:'http://localhost:3000',WORKSPACE_ID:workspace,SESSION_SECRET:randomUUID(),DEMO_PASSWORD:randomUUID(),MCP_TOKEN:token}).listen(0,'127.0.0.1')
 const client=new Client({name:'hireflow-test',version:'1.0.0'})
 try{
  await once(server,'listening')
  const addr=server.address()
  assert(addr&&typeof addr==='object')
  const url=new URL('http://127.0.0.1:'+addr.port+'/mcp')
  const headers={Authorization:'Bearer '+token}
  assert.equal((await fetch(url,{method:'POST'})).status,401)
  assert.equal((await fetch(url,{method:'POST',headers:{...headers,Origin:'https://invalid.example'}})).status,403)
  await client.connect(new StreamableHTTPClientTransport(url,{requestInit:{headers}}))
  assert.deepEqual((await client.listTools()).tools.map(t=>t.name).sort(),['create_hiring_plan','get_hiring_plan','list_hiring_plans','update_hiring_plan','update_hiring_task'])
  async function call(name:string,args:Record<string,unknown>){
   const r=await client.callTool({name,arguments:args})
   assert(!r.isError)
   return JSON.parse((r.content as {text:string}[])[0].text)
  }
  assert((await client.callTool({name:'create_hiring_plan',arguments:{title:''}})).isError)
  const p=await call('create_hiring_plan',{title:'Fictional QA',location:'Noida',description:'Demo only',requiredSkills:['React'],deadline:'2027-01-06',checklist:[{title:'Post role'}]})
  assert.equal(p.url,'http://localhost:3000/#plan/'+p.id)
  assert.equal((await call('list_hiring_plans',{}))[0].id,p.id)
  const saved=await call('get_hiring_plan',{id:p.id})
  await call('update_hiring_plan',{id:p.id,changes:{title:'Updated'}})
  await call('update_hiring_task',{id:saved.tasks[0].id,status:'done'})
  assert.equal((await call('get_hiring_plan',{id:p.id})).tasks[0].status,'done')
  const row=(await db.query('SELECT title,"publishedSlug" FROM plans WHERE id=$1 AND "workspaceId"=$2',[p.id,workspace])).rows[0]
  assert.deepEqual(row,{title:'Updated',publishedSlug:null})
 }finally{
  await client.close()
  await server[Symbol.asyncDispose]()
  for(const table of ['activity','tasks']) await db.query('DELETE FROM '+table+' WHERE "planId" IN (SELECT id FROM plans WHERE "workspaceId"=$1)',[workspace])
  await db.query('DELETE FROM plans WHERE "workspaceId"=$1',[workspace])
  await db.end()
 }
})
