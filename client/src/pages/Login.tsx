import {useState} from 'react'
import {api} from '../api'
export function Login({back}:{back:string}){
 const [error,set]=useState('')
 return <main className="center"><form className="card" onSubmit={async e=>{
  e.preventDefault()
  try{await api('login','POST',Object.fromEntries(new FormData(e.currentTarget)));location.hash=back||'overview'}
  catch(e){set(String(e))}
 }}><strong>HireFlow</strong><h1>Workspace sign in</h1><label>Demo password<input type="password" name="password" required autoComplete="current-password"/></label><p role="alert">{error}</p><button>Sign in →</button></form></main>
}
