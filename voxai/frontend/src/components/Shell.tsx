import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, Menu, MessageSquare, Settings, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../store/auth'

export default function Shell() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-vox-600 text-white' : 'text-zinc-600 hover:bg-vox-100 dark:text-zinc-300 dark:hover:bg-ink-700'}`
  const items = [
    { to: '/app', icon: MessageSquare, label: 'Chat', end: true },
    { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/app/settings', icon: Settings, label: 'Settings' },
    ...(user?.roles.includes('ROLE_ADMIN') ? [{ to: '/app/admin', icon: ShieldCheck, label: 'Admin' }] : []),
  ]
  return (
    <div className="flex h-screen">
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-zinc-200 bg-white p-3 transition-transform dark:border-ink-700 dark:bg-ink-900 md:static md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-4 flex items-center justify-between px-2 pt-1">
          <span className="font-display text-xl font-bold text-vox-600 dark:text-vox-400">VoxAI</span>
          <button className="md:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={link} onClick={() => setOpen(false)}><i.icon size={18} />{i.label}</NavLink>
          ))}
        </nav>
        <div className="border-t border-zinc-200 pt-3 dark:border-ink-700">
          <p className="truncate px-2 text-sm font-medium">{user?.displayName}</p>
          <p className="truncate px-2 pb-2 text-xs text-zinc-500">{user?.email}</p>
          <button className="btn-ghost w-full justify-start" onClick={async () => { await logout(); nav('/') }}><LogOut size={16} />Sign out</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-zinc-200 px-3 py-2 dark:border-ink-700 md:hidden">
          <button aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <span className="font-display font-bold">VoxAI</span>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto"><Outlet /></div>
      </main>
    </div>
  )
}
