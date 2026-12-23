import {randomUUID,randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

export function settings(root){
 const dir=join(root,'.hireflow')
 const file=join(dir,'local.json')
 mkdirSync(dir,{recursive:true,mode:0o700})
 if(!existsSync(file)){
  if(existsSync(join(dir,'postgres','PG_VERSION'))) throw Error('Restore .hireflow/local.json from backup before restarting.')
  const secret=()=>randomBytes(32).toString('base64url')
  writeFileSync(file,JSON.stringify({
   WORKSPACE_ID:randomUUID(),DEMO_PASSWORD:secret().slice(0,20),
   SESSION_SECRET:secret(),MCP_TOKEN:secret(),dbPassword:secret()
  }),{flag:'wx',mode:0o600})
 }
 return JSON.parse(readFileSync(file,'utf8'))
}
