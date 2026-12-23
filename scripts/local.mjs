import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {settings} from './settings.mjs'

function npm(...args){
 const r=spawnSync(process.execPath,[process.env.npm_execpath,...args],{stdio:'inherit'})
 if(r.status!==0) throw Error('npm '+args[0]+' failed. See output above.')
}
async function run(){
 const verify=process.argv.includes('--verify')
 if(process.argv.includes('--password')){
  if(!existsSync('.hireflow/local.json')) throw Error('Run npm run dev first.')
  console.log(settings(process.cwd()).DEMO_PASSWORD)
  return
 }
 const manifest=JSON.parse(await readFile('package.json','utf8'))
 if(Object.keys({...manifest.dependencies,...manifest.devDependencies}).some(name=>!existsSync('node_modules/'+name+'/package.json'))){
  console.log('Installing HireFlow dependencies…')
  npm('install','--include=dev','--no-audit','--no-fund','--fetch-retries=1')
 }
 if(verify) npm('run','build')
 else npm('exec','--offline','--','vite','build','client')
 const {default:EmbeddedPostgres}=await import('embedded-postgres')
 const {default:pg}=await import('pg')
 const {dbPassword,...env}=settings(process.cwd())
 const directory=resolve('.hireflow',verify?'test-postgres':'postgres')
 const port=verify?56439:56438
 const cluster=new EmbeddedPostgres({
  databaseDir:directory,user:'postgres',password:dbPassword,port,persistent:true,
  authMethod:'scram-sha-256',postgresFlags:['-h','127.0.0.1','-k',directory],onLog:()=>{}
 })
 if(!existsSync(directory+'/PG_VERSION')) await cluster.initialise()
 await cluster.start()
 const base='postgres://postgres:'+dbPassword+'@127.0.0.1:'+port+'/'
 const dbName=verify?'hireflow_test':'hireflow'
 let pool,server
 try{
  const admin=new pg.Client({connectionString:base+'postgres'})
  await admin.connect()
  try{
   if(!(await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[dbName])).rowCount)
    await admin.query('CREATE DATABASE '+dbName)
  }finally{await admin.end()}
  pool=new pg.Pool({connectionString:base+dbName})
  await pool.query(await readFile('server/src/db/migrations/001.sql','utf8'))
  if(verify){
   process.env.TEST_DATABASE_URL=base+dbName
   process.env.DATABASE_URL=base+dbName
   npm('test')
   return
  }
  const {register}=await import('tsx/esm/api')
  register()
  const {app}=await import('../server/src/app.ts')
  const origin='http://localhost:3000'
  server=app(pool,{...env,APP_URL:origin,NODE_ENV:'development'}).listen(3000,'127.0.0.1')
  await once(server,'listening')
  console.log('HireFlow ready at '+origin+'\nGet the login password in another terminal with npm run password\nPress Ctrl+C to stop.')
  await new Promise(done=>{
   process.once('SIGINT',done)
   process.once('SIGTERM',done)
  })
 }finally{
  if(server?.listening) await new Promise(done=>server.close(done))
  await pool?.end()
  await cluster.stop()
 }
}
run().catch(e=>{console.error(e.code==='EADDRINUSE'?'Port 3000 is busy. Stop the previous app first.':e.message);process.exitCode=1})
