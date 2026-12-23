import type {z} from 'zod'
import type {create,task} from '../../../shared/schema'
export type Vacancy=Omit<z.infer<typeof create>,'checklist'>
export type Task=z.infer<typeof task>&{id:string,status:string}
export type Plan=Vacancy&{id:string,status:string,publishedSlug:string|null,tasks:Task[],activity:{id:string,action:string,source:string,timestamp:string}[]}
export async function api<T>(path:string,method='GET',data?:unknown):Promise<T>{
 const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)})
 const value=await res.json() as {error?:string}
 if(!res.ok) throw Error(value.error||'Request failed')
 return value as T
}
