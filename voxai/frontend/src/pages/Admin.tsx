import { useEffect, useState } from 'react'
import { api, type User } from '../lib/api'

interface Page<T> { content: T[] }

export default function Admin() {
  const [stats, setStats] = useState<{ users: number; conversations: number; messages: number } | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [err, setErr] = useState('')
  const load = () => {
    api<typeof stats>('/admin/stats').then(setStats).catch((e) => setErr(e.message))
    api<Page<User>>('/admin/users').then((p) => setUsers(p.content)).catch((e) => setErr(e.message))
  }
  useEffect(load, [])
  async function toggle(u: User) {
    try { await api(`/admin/users/${u.id}/enabled`, { method: 'PUT', json: { enabled: !u.enabled } }); load() } catch (e) { setErr((e as Error).message) }
  }
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="font-display text-3xl font-bold">Admin</h1>
      {err && <p role="alert" className="text-red-500">{err}</p>}
      {stats && <div className="grid grid-cols-3 gap-4">{Object.entries(stats).map(([k, v]) => <div key={k} className="panel p-5"><p className="text-3xl font-bold">{v}</p><p className="text-sm capitalize text-zinc-500">{k}</p></div>)}</div>}
      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-zinc-500"><tr><th className="p-3">User</th><th>Roles</th><th>Status</th><th /></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id} className="border-t border-zinc-200 dark:border-ink-700">
              <td className="p-3"><p className="font-medium">{u.displayName}</p><p className="text-xs text-zinc-500">{u.email}</p></td>
              <td>{u.roles.map((r) => r.replace('ROLE_', '')).join(', ')}</td>
              <td>{u.enabled ? 'Active' : 'Disabled'}</td>
              <td className="pr-3 text-right"><button className="btn-ghost" onClick={() => toggle(u)}>{u.enabled ? 'Disable' : 'Enable'}</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  )
}
