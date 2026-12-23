import {transport} from "./mcp/transport.ts"
import helmet from "helmet"
import {rateLimit} from "express-rate-limit"
import express from 'express'
import pg from 'pg'
import {z} from 'zod'
import {Fault,services} from './services/plans.ts'
export function app(db:pg.Pool,env=process.env){
 const api=express(), origin=new URL(env.APP_URL||env.RENDER_EXTERNAL_URL!).origin
 const workspace=z.uuid().parse(env.WORKSPACE_ID)
 const plans=services(db,workspace,'user')
 const secure=origin.startsWith('https:')
 if(env.NODE_ENV==='production'){
  if(!secure) throw Error('HTTPS required')
  api.set('trust proxy',1)
 }
 api.disable('x-powered-by')
 api.use(helmet({strictTransportSecurity:secure?undefined:false,contentSecurityPolicy:{directives:{upgradeInsecureRequests:secure?[]:null}}}))
 const limit=(max:number)=>rateLimit({windowMs:60000,limit:max,standardHeaders:true,legacyHeaders:false,message:{error:'Too many requests. Retry in one minute.'}})
 api.use(['/api','/mcp'],limit(180))
 api.use('/mcp',transport(services(db,workspace,'Claude MCP'),origin,env.MCP_TOKEN!))
 api.get('/health',async (_,r)=>{await db.query('SELECT 1 FROM plans LIMIT 1');r.json({ok:true})})
 api.use('/api',express.json({limit:'128kb'}),(q,r,next)=>{
  r.set('Cache-Control','no-store')
  if(!['GET','HEAD'].includes(q.method)&&q.get('origin')!==origin) throw new Fault(403)
  next()
 })
 api.get('/api/public/plans/:slug',async(q,r)=>{
  const row=(await db.query(`SELECT title,department,location,"workMode","experienceRange","salaryMin","salaryMax",currency,description,"requiredSkills",deadline FROM plans WHERE "publishedSlug"=$1 AND status='active'`,[q.params.slug])).rows[0]
  if(!row) throw new Fault(404)
  r.json(row)
 })
 api.get('/api/plans',async(_,r)=>{r.json(await plans.list())})
 api.get('/api/plans/:id',async(q,r)=>{r.json(await plans.get(q.params.id))})
 api.post('/api/plans',async(q,r)=>{r.status(201).json(await plans.create(q.body))})
 api.patch('/api/plans/:id',async(q,r)=>{r.json(await plans.update(q.params.id,q.body))})
 api.delete('/api/plans/:id',async(q,r)=>{r.json(await plans.removePlan(q.params.id))})
 api.post('/api/plans/:id/tasks',async(q,r)=>{r.status(201).json(await plans.add(q.params.id,q.body))})
 api.patch('/api/tasks/:id',async(q,r)=>{r.json(await plans.change(q.params.id,q.body))})
 api.delete('/api/tasks/:id',async(q,r)=>{r.json(await plans.removeTask(q.params.id))})
 api.post('/api/plans/:id/publish',async(q,r)=>{r.json(await plans.publish(q.params.id))})
 api.post('/api/plans/:id/unpublish',async(q,r)=>{r.json(await plans.unpublish(q.params.id))})
 api.use('/api',()=>{throw new Fault(404)})
 api.use(express.static('client/dist'))
 api.get('/{*path}',(_,r)=>r.sendFile('client/dist/index.html',{root:process.cwd()}))
 const errors:express.ErrorRequestHandler=(e,_,r,_next)=>{
  const status=e instanceof z.ZodError?400:e.status??500
  if(status>=500) console.error(e)
  const fallback=({400:'Check the fields and salary range',401:'Sign in required',403:'Access denied',404:'Record unavailable',409:'Reopen this plan before publishing',413:'Request too large'} as Record<number,string>)[status]??'Request failed'
  const detail=e instanceof z.ZodError
   ? e.issues.slice(0,3).map(i=>{
      const field=i.path.length?i.path.join('.'):''
      return field?field+': '+i.message:i.message
     }).join('; ')
   : (e instanceof Fault && e.message?e.message:'')
  r.status(status).json({error:detail||fallback})
 }
 api.use(errors)
 return api
}
