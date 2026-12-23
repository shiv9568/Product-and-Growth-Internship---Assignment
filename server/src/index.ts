import {app} from './app.ts'
import pg from 'pg'
if(!process.env.DATABASE_URL) throw Error('DATABASE_URL required')
app(new pg.Pool({connectionString:process.env.DATABASE_URL})).listen(Number(process.env.PORT||3000),'0.0.0.0')
