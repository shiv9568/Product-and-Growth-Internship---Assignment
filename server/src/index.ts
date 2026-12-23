import {readFile} from 'node:fs/promises'
import {app} from './app.ts'
import pg from 'pg'
const url=process.env.DATABASE_URL
if(!url) throw Error('DATABASE_URL required')
const ssl=url.includes('.render.com')||url.includes('sslmode=require')?{rejectUnauthorized:false}:undefined
const pool=new pg.Pool({connectionString:url,ssl})
await pool.query(await readFile(new URL('./db/migrations/001.sql',import.meta.url),'utf8'))
app(pool).listen(Number(process.env.PORT||3000),'0.0.0.0')
