import {readFile} from 'node:fs/promises'
import pg from 'pg'
const url=process.env.DATABASE_URL
if(!url) throw Error('DATABASE_URL required')
const ssl=url.includes('.render.com')||url.includes('sslmode=require')?{rejectUnauthorized:false}:undefined
const db=new pg.Client({connectionString:url,ssl})
await db.connect()
try {await db.query(await readFile(new URL('./migrations/001.sql',import.meta.url),'utf8'))}
finally {await db.end()}
