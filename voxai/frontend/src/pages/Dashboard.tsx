import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Conversation } from '../lib/api'
import { useAuth } from '../store/auth'

interface Data { totalConversations: number; totalMessages: number; recent: Conversation[] }

export default function Dashboard() {
  const user = useAuth((s) => s.user)
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { api<Data>('/dashboard').then(setD).catch((e) => setErr(e.message)) }, [])
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="font-display text-3xl font-bold">Welcome back, {user?.displayName}</h1>
      {err && <p role="alert" className="text-red-500">{err}</p>}
      {!d && !err && <div className="h-24 animate-pulse rounded-xl bg-vox-100 dark:bg-ink-800" />}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="panel p-5"><p className="text-3xl font-bold">{d.totalConversations}</p><p className="text-sm text-zinc-500">Conversations</p></div>
            <div className="panel p-5"><p className="text-3xl font-bold">{d.totalMessages}</p><p className="text-sm text-zinc-500">Messages</p></div>
          </div>
          <section className="panel p-5">
            <h2 className="mb-3 font-display text-lg font-bold">Recent conversations</h2>
            {d.recent.length === 0 ? <p className="text-sm text-zinc-500">No conversations yet. <Link className="text-vox-600 dark:text-vox-400" to="/app">Start your first chat.</Link></p> :
              <ul className="divide-y divide-zinc-200 dark:divide-ink-700">{d.recent.map((c) => <li key={c.id} className="flex justify-between py-2 text-sm"><span className="truncate">{c.title}</span><time className="text-zinc-500">{new Date(c.updatedAt).toLocaleString()}</time></li>)}</ul>}
          </section>
        </>
      )}
    </div>
  )
}
