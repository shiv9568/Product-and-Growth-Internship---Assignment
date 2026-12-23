import {createHmac,timingSafeEqual} from 'node:crypto'
export function session(secret:string,workspace:string,password:string){
 if(secret.length<32 || password.length<12) throw Error('Check credential lengths')
 const mac=(s:string)=>createHmac('sha256',secret).update(workspace+'|'+s).digest()
 const sign=(time:string)=>mac('session:'+time).toString('hex')
 return {
 authenticate:(value:unknown)=>typeof value==='string' && timingSafeEqual(mac(value),mac(password)),
 issue:(now=Date.now())=>{
  const expiry=String(now+28800000)
  return expiry+'.'+sign(expiry)
 },
 valid:(token='',now=Date.now())=>{
  const [expiry,sig]=token.split('.')
  return /^\d{13}\.[a-f0-9]{64}$/.test(token) && Number(expiry)>now && timingSafeEqual(Buffer.from(sig),Buffer.from(sign(expiry)))
 }
 }
}
