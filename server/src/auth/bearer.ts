import {timingSafeEqual} from 'node:crypto'
export function bearer(token:string){
 if(!/^[A-Za-z0-9_-]{43,128}$/.test(token)) throw Error('Set MCP_TOKEN to a random 32-byte base64url credential')
 const expected=Buffer.from(token)
 return (value?:string)=>{
  const raw=value?.match(/^Bearer ([A-Za-z0-9_-]+)$/i)?.[1]
  return !!raw && raw.length===expected.length && timingSafeEqual(Buffer.from(raw),expected)
 }
}
