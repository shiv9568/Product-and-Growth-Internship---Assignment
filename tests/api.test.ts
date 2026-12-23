import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import pg from 'pg'
import {app} from '../server/src/app.ts'
import {randomUUID} from 'node:crypto'
test('plan lifecycle with server restart',async()=>{
 const connectionString=process.env.TEST_DATABASE_URL
 assert(connectionString && new URL(connectionString).pathname.endsWith('_test'))
 const db=new pg.Pool({connectionString}),workspace=randomUUID()
 const origin='http://localhost:3000'
 const start=()=>app(db,{MCP_TOKEN:randomUUID()+randomUUID(),APP_URL:origin,WORKSPACE_ID:workspace}).listen(0,'127.0.0.1')
 let server=start()
 type ApiPlan={id:string,title:string,status:string,publishedSlug:string|null,tasks:{id:string,status:string}[],activity?:unknown[]}
 async function call<T=ApiPlan>(path:string,status:number,method='GET',data?:unknown):Promise<T>{
  const addr=server.address()
  assert(addr && typeof addr==='object')
  const r=await fetch('http://127.0.0.1:'+addr.port+'/api/'+path,{method,headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)})
  assert.equal(r.status,status,path)
  return r.json() as Promise<T>
 }
 try{
  await once(server,'listening')
  await call('plans',400,'POST',{})
  await call('plans/'+randomUUID(),404)
  const p=await call('plans',201,'POST',{title:'Fictional demo',description:'Example only',location:'Noida',requiredSkills:['React'],deadline:'2027-01-06',checklist:[{title:'Review'}]})
  const path='plans/'+p.id
  assert.equal((await call(path,200)).tasks.length,1)
  await call('public/'+path,404)
  await call(path,200,'PATCH',{title:'Edited',status:'active'})
  await call('tasks/'+p.tasks[0].id,200,'PATCH',{status:'done'})
  await server[Symbol.asyncDispose]()
  server=start()
  await once(server,'listening')
  const saved=await call(path,200)
  assert.equal(saved.title,'Edited');assert.equal(saved.status,'active');assert.equal(saved.tasks[0].status,'done')
  const pub=await call(path+'/publish',200,'POST')
  const view=await call('public/plans/'+pub.publishedSlug,200)
  assert.equal(view.title,'Edited');assert(!('tasks' in view || 'activity' in view))
  const closed=await call(path,200,'PATCH',{status:'closed'})
  assert.equal(closed.status,'closed');assert.equal(closed.publishedSlug,null)
  await call('public/plans/'+pub.publishedSlug,404)
  await call(path,200,'PATCH',{status:'active'})
  const repub=await call(path+'/publish',200,'POST')
  assert(repub.publishedSlug)
  const unpub=await call(path+'/unpublish',200,'POST')
  assert.equal(unpub.publishedSlug,null)
  const withTwo=await call(path+'/tasks',201,'POST',{title:'Second task'})
  assert.equal(withTwo.tasks.length,2)
  const afterDel=await call('tasks/'+withTwo.tasks[0].id,200,'DELETE')
  assert.equal(afterDel.tasks.length,1)
  const afterAdd=await call(path+'/tasks',201,'POST',{title:'Third task'})
  assert.equal(afterAdd.tasks.length,2)
  await call(path,200,'DELETE')
  await call(path,404)
 }finally{
  await server[Symbol.asyncDispose]()
  for(const table of ['activity','tasks']) await db.query('DELETE FROM '+table+' WHERE "planId" IN (SELECT id FROM plans WHERE "workspaceId"=$1)',[workspace])
  await db.query('DELETE FROM plans WHERE "workspaceId"=$1',[workspace])
  await db.end()
 }
})
