import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { api, type Plan, type Vacancy } from './api'
import { Dashboard, Activity } from './pages/Dashboard'
import { HiringPlan } from './pages/HiringPlan'
import { PublicPlan } from './pages/PublicPlan'
import './styles/main.css'
const nav = { overview: 'Overview', plans: 'Hiring Plans', activity: 'Activity' }
function Page({ route }: { route: string }) {
    const [name, id] = route.split('/')
    const [plans, set] = useState<Plan[]>(), [publicPlan, publish] = useState<Vacancy>(), [error, fail] = useState('')
    useEffect(() => {
        const load = async () => {
            if (name === 'public') publish(await api<Vacancy>('public/plans/' + encodeURIComponent(id)))
            else if (name === 'plan') set([await api<Plan>('plans/' + encodeURIComponent(id))])
            else set(await api<Plan[]>('plans'))
        }
        load().catch(e => fail(String(e)))
    }, [route, name, id])
    if (error) return <main className="center"><section className="card"><p role="alert">{error}</p><button onClick={() => location.reload()}>Retry</button>{name !== 'public' && <> <a href="#overview">Overview</a></>}</section></main>
    if (name === 'public') return <main className="center">{publicPlan ? <PublicPlan p={publicPlan} /> : 'Loading plan…'}</main>
    return <div className="layout"><aside><strong><i>H</i> HireFlow</strong><nav>{Object.entries(nav).map(([key, title]) => <a key={key} href={'#' + key} aria-current={(name === 'plan' || name === 'new' ? 'plans' : name) === key ? 'page' : undefined}>{title}</a>)}</nav></aside>
        <main><small>RECRUITMENT / DEMO WORKSPACE</small>
            {!plans ? <p role="status">Loading workspace…</p> : name === 'activity' ? <><header><h1>Activity</h1></header><Activity plans={plans} /></> : name === 'plan' || name === 'new' ? <HiringPlan initial={name === 'plan' ? plans[0] : undefined} /> : <Dashboard plans={plans} overview={name !== 'plans'} />}</main></div>
}
const current = () => location.hash.slice(1) || 'overview'
function App() {
    const [route, go] = useState(current)
    useEffect(() => {
        function change() { go(current()); window.scrollTo(0, 0) }
        window.addEventListener('hashchange', change)
        return () => window.removeEventListener('hashchange', change)
    }, [])
    return <Page key={route} route={route} />
}
createRoot(document.getElementById('root')!).render(<App />)
