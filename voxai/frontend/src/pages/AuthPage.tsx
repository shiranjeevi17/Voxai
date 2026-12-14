import { FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { ApiError } from '../lib/api'

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/app" replace />
  const isLogin = mode === 'login'

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setFields({})
    try {
      if (isLogin) await login(email, password); else await register(email, name, password)
      nav('/app')
    } catch (err) {
      if (err instanceof ApiError) { setError(err.message); setFields(err.fields ?? {}) } else setError('Cannot reach the server. Is the backend running?')
    } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="panel w-full max-w-sm space-y-4 p-6">
        <h1 className="font-display text-2xl font-bold">{isLogin ? 'Sign in to VoxAI' : 'Create your VoxAI account'}</h1>
        {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
        {!isLogin && <label className="block text-sm">Name<input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" />{fields.displayName && <span className="text-xs text-red-500">{fields.displayName}</span>}</label>}
        <label className="block text-sm">Email<input type="email" className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />{fields.email && <span className="text-xs text-red-500">{fields.email}</span>}</label>
        <label className="block text-sm">Password<input type="password" className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={isLogin ? 1 : 8} autoComplete={isLogin ? 'current-password' : 'new-password'} />{fields.password && <span className="text-xs text-red-500">{fields.password}</span>}</label>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}</button>
        <p className="text-center text-sm text-zinc-500">
          {isLogin ? <>New here? <Link className="text-vox-600 dark:text-vox-400" to="/register">Create an account</Link></> : <>Already registered? <Link className="text-vox-600 dark:text-vox-400" to="/login">Sign in</Link></>}
        </p>
      </form>
    </div>
  )
}
