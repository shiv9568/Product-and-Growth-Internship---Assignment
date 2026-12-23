import {useState} from 'react'
import type {Plan} from '../api'
export function Activity({plans,title='Recent activity',limit}:{plans:Plan[],title?:string,limit?:number}){
 const all=plans.flatMap(p=>p.activity.map(a=>({...a,p}))).sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp))
 const events=limit?all.slice(0,limit):all
 return <section className="card">
  <header><h2>{title}</h2>{limit&&all.length>limit&&<a href="#activity">View all →</a>}</header>
  {events.length===0&&<div className="empty-state"><strong>No activity yet</strong><p>Create a hiring plan, update a task, or publish a plan to see real database-backed events here.</p></div>}
  {events.map(a=>{
   const isMcp=a.source==='Claude MCP'
   return <a className="row activity-row" key={a.id} href={'#plan/'+a.p.id}>
    <div className="activity-main">
     <strong>{a.p.title}</strong>
     <div className="activity-meta">
      <span>{a.action}</span>
      <span className={'badge '+(isMcp?'source-mcp':'source-user')}>{isMcp?'Claude MCP':'Human user'}</span>
     </div>
    </div>
    <small className="activity-time">{new Date(a.timestamp).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}</small>
   </a>
  })}
 </section>
}
export function Dashboard({plans,overview}:{plans:Plan[],overview:boolean}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState('')
 const tasks=plans.filter(p=>p.status!=='closed').flatMap(p=>p.tasks),done=tasks.filter(t=>t.status==='done').length
 const rows=plans.filter(p=>(!status||p.status===status)&&[p.title,p.location,...p.requiredSkills].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 return <><header><h1>{overview?'Overview':'Hiring plans'}</h1><a className="button" href="#new">＋ New plan</a></header>
 {overview&&<div className="metrics">{Object.entries({'Active plans':plans.filter(p=>p.status==='active').length,'Pending tasks':tasks.length-done,'Completed tasks':done}).map(([label,n])=><section className="card" key={label}><span>{label}</span><strong className="metric-value">{n}</strong></section>)}</div>}
 <section className="card"><header><h2>{overview?'Hiring plans':'All plans'}</h2><input aria-label="Search plans" placeholder="Search role, city or skill" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Status filter" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option>draft</option><option>active</option><option>closed</option></select></header>
 {!rows.length&&<p className="muted">{plans.length?'No matching plans.':'Create your first hiring plan here or through Claude.'}</p>}
 {rows.map(p=><a key={p.id} className="row" href={'#plan/'+p.id}><div><strong>{p.title}</strong><div className="muted">{p.location} · Due {p.deadline}</div></div><span className={'badge '+p.status}>{p.status}</span><span className="muted">{p.tasks.filter(t=>t.status==='done').length}/{p.tasks.length} complete →</span></a>)}</section>
 {overview&&<Activity plans={plans} limit={6}/>}</>
}
