import type {Vacancy} from '../api'
export function PublicPlan({p}:{p:Vacancy}){
 const pay=[p.salaryMin,p.salaryMax].map(n=>n==null?'':n.toLocaleString('en-IN'))
 return <article className="card public-plan"><small>HireFlow · Public hiring plan</small><h1>{p.title}</h1>
 <p className="muted">{[p.department,p.location,p.workMode,p.experienceRange].filter(Boolean).join(' · ')}</p>
 {pay.some(Boolean)&&<p className="public-pay">{p.currency} {pay.every(Boolean)?pay.join(' – '):pay[0]?'From '+pay[0]:'Up to '+pay[1]} / year</p>}
 <p className="public-desc">{p.description}</p>
 <div className="skill-list">{p.requiredSkills.map(s=><span className="badge" key={s}>{s}</span>)}</div>
 <p className="muted public-deadline">Applications close · {p.deadline}</p></article>
}
