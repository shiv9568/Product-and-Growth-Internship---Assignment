import {useState} from 'react'
import {api,type Plan,type Task} from '../api'
import {Activity} from './Dashboard'
import {PublicPlan} from './PublicPlan'

const STATUS_LABELS:Record<string,string>={todo:'To do',in_progress:'In progress',done:'Done'}

function TaskCard({t,save,remove,busy}:{t:Task,save:(data:object)=>Promise<boolean>,remove:()=>Promise<boolean>,busy:boolean}){
 const [editing,setEditing]=useState(false)
 return <article className={'task-card task-'+t.status}>
  <div className="task-card-top">
   <div className="task-card-info">
    <strong className={t.status==='done'?'task-done-title':''}>{t.title}</strong>
    <div className="task-meta">
     <span className={'badge task-badge-'+t.status}>{STATUS_LABELS[t.status]||t.status}</span>
     <span className="muted">{t.dueDate?'Due '+t.dueDate:'No deadline'}</span>
     {t.description&&<span className="muted">Has internal notes</span>}
    </div>
   </div>
   <div className="task-card-controls">
    <select aria-label={`Status for ${t.title}`} className="status-select" value={t.status} disabled={busy} onChange={e=>{void save({status:e.target.value})}}>
     <option value="todo">To do</option>
     <option value="in_progress">In progress</option>
     <option value="done">Done</option>
    </select>
    <button type="button" className="btn-secondary" disabled={busy} aria-expanded={editing} onClick={()=>setEditing(v=>!v)}>{editing?'Close':'Edit'}</button>
   </div>
  </div>
  {editing&&<form className="task-edit-panel grid" onSubmit={async e=>{
   e.preventDefault()
   const data=Object.fromEntries(new FormData(e.currentTarget))
   if(await save({...data,dueDate:data.dueDate||null})) setEditing(false)
  }}>
   <label className="wide">Task name *<input required name="title" defaultValue={t.title} maxLength={200}/></label>
   <label>Deadline<input type="date" name="dueDate" defaultValue={t.dueDate||''}/></label>
   <label>Status<select name="status" defaultValue={t.status}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></label>
   <label className="wide">Internal notes (private)<textarea name="description" defaultValue={t.description||''} maxLength={2000} placeholder="Private recruiter notes, interview panel details, etc."/></label>
   <div className="actions wide">
    <button disabled={busy}>Save task</button>
    <button type="button" className="btn-secondary" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button>
    <button type="button" className="btn-danger push-right" disabled={busy} onClick={()=>{void remove()}}>Delete task</button>
   </div>
  </form>}
 </article>
}

function AddTaskForm({save,busy}:{save:(data:object)=>Promise<boolean>,busy:boolean}){
 const [open,setOpen]=useState(false)
 if(!open) return <button type="button" className="btn-secondary add-task-btn" disabled={busy} onClick={()=>setOpen(true)}>＋ Add task</button>
 return <form className="task-card task-edit-panel grid" onSubmit={async e=>{
  e.preventDefault()
  const f=e.currentTarget,data=Object.fromEntries(new FormData(f))
  if(await save({...data,dueDate:data.dueDate||null})){f.reset();setOpen(false)}
 }}>
  <label>Task name *<input required name="title" maxLength={200} placeholder="e.g. Schedule final interview"/></label>
  <label>Deadline<input type="date" name="dueDate"/></label>
  <label className="wide">Internal notes (private)<textarea name="description" maxLength={2000} placeholder="Optional private notes"/></label>
  <div className="actions wide">
   <button disabled={busy}>Add task</button>
   <button type="button" className="btn-secondary" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button>
  </div>
 </form>
}

export function HiringPlan({initial}:{initial?:Plan}){
 const [p,set]=useState(initial),[busy,wait]=useState(false),[msg,say]=useState(''),[isErr,setErr]=useState(false),[preview,show]=useState(false),[dirty,mark]=useState(false),[copied,setCopied]=useState(false),[confirmDel,setConfirmDel]=useState(false)
 const path=p?'plans/'+p.id:'plans'
 async function save(url:string,method:string,data?:object){
  wait(true);say('');setErr(false)
  try{
   const result=await api<Plan>(url,method,data)
   if(!p) location.hash='plan/'+result.id
   set(result);show(false);say(result.publishedSlug?'Published':'Saved successfully')
   return true
  }catch(e){setErr(true);say(e instanceof Error?e.message:String(e));return false}finally{wait(false)}
 }
 async function deletePlan(){
  if(!p) return
  wait(true);say('');setErr(false)
  try{
   await api(path,'DELETE')
   location.hash='plans'
  }catch(e){setErr(true);say(e instanceof Error?e.message:String(e));setConfirmDel(false)}finally{wait(false)}
 }
 const total=p?.tasks.length||0
 const done=p?.tasks.filter(t=>t.status==='done').length||0
 const pct=total?Math.round((done/total)*100):0
 const publicUrl=p?.publishedSlug?location.origin+'/#public/'+p.publishedSlug:''
 return <><a className="back-link" href="#plans">← Hiring plans</a><header><h1>{p?.title||'New hiring plan'}</h1>{p&&<span className={'badge '+(p.publishedSlug?'active':p.status)}>{p.status} · {p.publishedSlug?'Published':'Private'}</span>}</header>
 {msg&&<div role="status" className={isErr?'toast-error':''}><span>{msg}</span><button type="button" aria-label="Dismiss message" className="toast-close" onClick={()=>say('')}>×</button></div>}
 {p?.publishedSlug&&<section className="card publish-banner">
  <div><strong>Public link is live</strong><p className="muted">Read-only view — anyone with this link can view the approved job plan without signing in. Tasks, internal notes, and activity remain private. Saving edits revokes this link.</p></div>
  <div className="copy-row">
   <a className="public-url-link" href={'#public/'+p.publishedSlug} target="_blank" rel="noreferrer">{publicUrl}</a>
   <button type="button" className="btn-secondary" onClick={()=>{void navigator.clipboard.writeText(publicUrl).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000)})}}>{copied?'Copied!':'Copy link'}</button>
   <button type="button" className="btn-danger" disabled={busy} onClick={()=>{void save(path+'/unpublish','POST')}}>Revoke link</button>
  </div>
 </section>}
 <form className="card grid" onChange={()=>{mark(true);show(false)}} onSubmit={async e=>{
  e.preventDefault()
  const data:Record<string,unknown>={}
  for(const [k,v] of new FormData(e.currentTarget)){
   const s=String(v).trim()
   data[k]=k==='requiredSkills'?s.split(',').map(x=>x.trim()).filter(Boolean):k==='checklist'?s.split('\n').map(x=>x.trim()).filter(Boolean).map(title=>({title})):!s?null:k.startsWith('salary')?Number(s):s
  }
  if(await save(path,p?'PATCH':'POST',data)) mark(false)
 }}>
 {(['title','department','location','experienceRange','salaryMin','salaryMax','currency','deadline'] as const).map((k,i)=><label key={k}>{['Job title *','Department','Location *','Experience','Annual minimum','Annual maximum','Currency (ISO)','Deadline *'][i]}<input name={k} defaultValue={p?.[k]??''} required={[0,2,7].includes(i)} type={i===7?'date':i===4||i===5?'number':'text'} min={i===4||i===5?0:undefined} step="any"/></label>)}
 <label>Work mode<select name="workMode" defaultValue={p?.workMode||''}><option value="">Unspecified</option><option>remote</option><option>onsite</option><option>hybrid</option></select></label>
 {p&&<label>Status<select key={p.status} name="status" defaultValue={p.status}><option>draft</option><option>active</option><option>closed</option></select></label>}
 <label className="wide">Skills, comma separated *<input required name="requiredSkills" defaultValue={p?.requiredSkills.join(', ')}/></label>
 <label className="wide">Public description *<textarea required name="description" defaultValue={p?.description}/></label>
 {!p&&<label className="wide">Checklist, one task per line *<textarea required name="checklist"/></label>}
 <button disabled={busy}>{p?'Save changes':'Create draft'}</button></form>
 {p&&<><section className="card">
  <header className="checklist-header">
   <div><h2>Checklist</h2><span className="muted">{done} of {total} completed · {pct}%</span></div>
   <progress aria-label="Checklist completion" value={done} max={total||1}/>
  </header>
  <div className="task-list">
   {p.tasks.map(t=><TaskCard key={t.id} t={t} busy={busy} save={data=>save('tasks/'+t.id,'PATCH',data)} remove={()=>save('tasks/'+t.id,'DELETE')}/>)}
  </div>
  <AddTaskForm busy={busy} save={data=>save(path+'/tasks','POST',data)}/>
 </section>
 {!p.publishedSlug&&p.status!=='closed'&&<section className="card"><h2>Share &amp; publish</h2><p className="muted">Publishing activates the saved plan and creates a read-only public URL. Checklist tasks, internal notes, and activity remain private.</p>
 {preview?<><PublicPlan p={p}/><div className="actions"><button disabled={busy} onClick={()=>save(path+'/publish','POST')}>Approve and publish</button><button type="button" className="btn-secondary" onClick={()=>show(false)}>Cancel</button></div></>:<button disabled={dirty||busy} onClick={()=>show(true)}>{dirty?'Save changes before publishing':'Preview & publish'}</button>}</section>}
 <Activity plans={[p]} title="Plan activity"/>
 <section className="card danger-zone"><h2>Delete plan</h2><p className="muted">Permanently remove this plan, its checklist tasks, and its activity history.</p>{confirmDel?<div className="actions"><button type="button" className="btn-danger" disabled={busy} onClick={()=>{void deletePlan()}}>Confirm delete</button><button type="button" className="btn-secondary" disabled={busy} onClick={()=>setConfirmDel(false)}>Cancel</button></div>:<button type="button" className="btn-danger" disabled={busy} onClick={()=>setConfirmDel(true)}>Delete plan</button>}</section></>}
 </>
}
