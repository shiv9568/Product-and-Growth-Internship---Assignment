import pg from 'pg'
import {randomBytes} from 'node:crypto'
import {z} from 'zod'
import {create,patch,task,taskPatch,validPay} from '../../../shared/schema.ts'
pg.types.setTypeParser(1082,s=>s)
pg.types.setTypeParser(1700,Number)
export class Fault extends Error { status:number; constructor(status:number,message?:string){super(message);this.status=status} }
const quote=(s:string)=>'"'+s+'"'
type Client=pg.PoolClient
async function insert(c:Client,table:'plans'|'tasks',data:object){
 const keys=Object.keys(data)
 return (await c.query('INSERT INTO '+table+' ('+keys.map(quote)+') VALUES ('+keys.map((_,i)=>'$'+(i+1))+') RETURNING id',Object.values(data))).rows[0].id as string
}
async function edit(c:Client,table:'plans'|'tasks',id:string,data:object){
 await c.query('UPDATE '+table+' SET '+Object.keys(data).map((k,i)=>quote(k)+'=$'+(i+2))+' WHERE id=$1',[id,...Object.values(data)])
}
const select=`SELECT p.*,
 ARRAY(SELECT row_to_json(t) FROM tasks t WHERE t."planId"=p.id ORDER BY position) tasks,
 ARRAY(SELECT row_to_json(a) FROM activity a WHERE a."planId"=p.id ORDER BY timestamp DESC) activity
 FROM plans p WHERE "workspaceId"=$1`
export function services(db:pg.Pool,workspace:string,source:'user'|'Claude MCP'){
 async function get(id:string,c:Client|pg.Pool=db){
  const row=(await c.query(select+' AND p.id=$2',[workspace,z.uuid().parse(id)])).rows[0]
  if(!row) throw new Fault(404)
  return row
 }
 async function write(defaultAction:string,operation:(c:Client)=>Promise<string|{id:string,action?:string}>,publish=false,targetId?:string){
  const c=await db.connect()
  try{
   await c.query('BEGIN')
   if(!publish && targetId){
    await c.query('UPDATE plans SET "publishedSlug"=NULL WHERE id=$1 AND "workspaceId"=$2',[z.uuid().parse(targetId),workspace])
   }
   const outcome=await operation(c)
   const id=typeof outcome==='string'?outcome:outcome.id
   const action=(typeof outcome==='string'?defaultAction:(outcome.action||defaultAction)).slice(0,200)
   await c.query('UPDATE plans SET "updatedAt"=clock_timestamp(),"publishedSlug"=$2 WHERE id=$1 AND "workspaceId"=$3',[id,publish?randomBytes(32).toString('hex'):null,workspace])
   await c.query('INSERT INTO activity ("planId",action,source) VALUES ($1,$2,$3)',[id,action,source])
   const result=await get(id,c)
   await c.query('COMMIT')
   return result
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 }
 async function lock(c:Client,id:string){
  const p=(await c.query('SELECT * FROM plans WHERE id=$1 AND "workspaceId"=$2 FOR UPDATE',[z.uuid().parse(id),workspace])).rows[0]
  if(!p) throw new Fault(404)
  return p
 }
 const statusLabel=(s:string)=>s==='in_progress'?'In progress':s==='done'?'Done':s==='todo'?'To do':s
 return {
 get,list:async()=> (await db.query(select+' ORDER BY "updatedAt" DESC',[workspace])).rows,
 create:(input:unknown)=>write('Plan created',async c=>{
  const {checklist,...data}=create.parse(input)
  const id=await insert(c,'plans',{...data,workspaceId:workspace})
  for(const [position,t] of checklist.entries()) await insert(c,'tasks',{...t,position,planId:id})
  return {id,action:`Plan created with ${checklist.length} task${checklist.length===1?'':'s'}: ${data.title}`}
 }),
 update:(id:string,input:unknown)=>write('Plan updated',async c=>{
  const p=await lock(c,id), data=patch.parse(input)
  if(!validPay({...p,...data})) throw new Fault(400,'Salary requires a currency code and minimum cannot exceed maximum')
  await edit(c,'plans',id,data)
  const changed=Object.keys(data).filter(k=>JSON.stringify(p[k])!==JSON.stringify((data as Record<string,unknown>)[k]))
  const action=changed.length===1&&changed[0]==='status'&&data.status
   ?`Plan status changed: ${p.status} → ${data.status}`
   :changed.length?`Plan updated (${changed.join(', ')})`:'Plan updated'
  return {id,action}
 },false,id),
 add:(id:string,input:unknown)=>write('Task added',async c=>{
  await lock(c,id)
  const {n,next}=(await c.query('SELECT count(*)::int n, COALESCE(max(position)+1,0)::int next FROM tasks WHERE "planId"=$1',[id])).rows[0]
  if(n>=50) throw new Fault(400,'Maximum 50 tasks per plan')
  const data=task.parse(input)
  await insert(c,'tasks',{...data,position:next,planId:id})
  return {id,action:`Task added: ${data.title}`}
 },false,id),
 change:(id:string,input:unknown)=>write('Task updated',async c=>{
  const existing=(await c.query('SELECT "planId",title,status FROM tasks WHERE id=$1',[z.uuid().parse(id)])).rows[0]
  if(!existing) throw new Fault(404)
  await lock(c,existing.planId)
  const data=taskPatch.parse(input)
  await edit(c,'tasks',id,data)
  const title=data.title??existing.title
  const action=data.status&&data.status!==existing.status
   ?`Task "${title}" marked ${statusLabel(data.status)}`
   :`Task updated: ${title}`
  return {id:existing.planId,action}
 }),
 removeTask:(id:string)=>write('Task removed',async c=>{
  const existing=(await c.query('SELECT "planId",title FROM tasks WHERE id=$1',[z.uuid().parse(id)])).rows[0]
  if(!existing) throw new Fault(404)
  await lock(c,existing.planId)
  await c.query('DELETE FROM tasks WHERE id=$1 AND "planId"=$2',[id,existing.planId])
  return {id:existing.planId,action:`Task removed: ${existing.title}`}
 }),
 removePlan:async(id:string)=>{
  if(source!=='user') throw new Fault(403)
  const c=await db.connect()
  try{
   await c.query('BEGIN')
   await lock(c,id)
   await c.query('DELETE FROM activity WHERE "planId"=$1',[id])
   await c.query('DELETE FROM tasks WHERE "planId"=$1',[id])
   await c.query('DELETE FROM plans WHERE id=$1 AND "workspaceId"=$2',[id,workspace])
   await c.query('COMMIT')
   return {ok:true}
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 },
 unpublish:(id:string)=>write('Plan unpublished',async c=>{
  if(source!=='user') throw new Fault(403)
  await lock(c,id)
  return id
 },false,id),
 publish:(id:string)=>write('Plan published',async c=>{
  if(source!=='user') throw new Fault(403)
  if((await lock(c,id)).status==='closed') throw new Fault(409)
  await edit(c,'plans',id,{status:'active'})
  return id
 },true)
 }
}
