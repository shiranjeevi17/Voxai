import { useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme, type ThemeMode } from '../store/theme'
import { api } from '../lib/api'
import { useAuth } from '../store/auth'

export default function Settings() {
  const { mode, setMode } = useTheme()
  const user = useAuth((s) => s.user)
  const [name, setName] = useState(user?.displayName ?? '')
  const [saved, setSaved] = useState(false)
  const [font, setFont] = useState(Number(localStorage.getItem('voxai-font')) || 16)
  const opts: { v: ThemeMode; label: string; icon: typeof Sun }[] = [{ v: 'light', label: 'Light', icon: Sun }, { v: 'dark', label: 'Dark', icon: Moon }, { v: 'system', label: 'System', icon: Monitor }]

  function setFontSize(n: number) { setFont(n); localStorage.setItem('voxai-font', String(n)); document.documentElement.style.fontSize = `${n}px` }
  async function save() {
    await api('/users/me', { method: 'PUT', json: { displayName: name } })
    useAuth.setState((s) => ({ user: s.user ? { ...s.user, displayName: name } : s.user }))
    setSaved(true); setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 p-6">
      <h1 className="font-display text-3xl font-bold">Settings</h1>
      <section className="panel space-y-3 p-5">
        <h2 className="font-display text-lg font-bold">Appearance</h2>
        <div className="flex gap-2" role="radiogroup" aria-label="Theme">
          {opts.map((o) => <button key={o.v} role="radio" aria-checked={mode === o.v} onClick={() => setMode(o.v)} className={`btn flex-1 border ${mode === o.v ? 'border-vox-500 bg-vox-600 text-white' : 'border-zinc-300 dark:border-ink-700'}`}><o.icon size={16} />{o.label}</button>)}
        </div>
        <label className="block text-sm">Text size: {font}px<input type="range" min={14} max={20} value={font} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-vox-600" /></label>
      </section>
      <section className="panel space-y-3 p-5">
        <h2 className="font-display text-lg font-bold">Account</h2>
        <label className="block text-sm">Display name<input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} /></label>
        <p className="text-sm text-zinc-500">Email: {user?.email}</p>
        <button className="btn-primary" onClick={save} disabled={name.trim().length < 2}>{saved ? 'Saved' : 'Save changes'}</button>
      </section>
    </div>
  )
}
