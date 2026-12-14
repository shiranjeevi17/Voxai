import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './store/auth'
import Shell from './components/Shell'
import Landing from './pages/Landing'
import AuthPage from './pages/AuthPage'
import Chat from './pages/Chat'
import Dashboard from './pages/Dashboard'
import Settings from './pages/Settings'
import Admin from './pages/Admin'
import NotFound from './pages/NotFound'

function Protected({ admin = false }: { admin?: boolean }) {
  const { user, ready } = useAuth()
  if (!ready) return <div className="grid h-screen place-items-center text-sm text-zinc-500">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  if (admin && !user.roles.includes('ROLE_ADMIN')) return <Navigate to="/app" replace />
  return <Outlet />
}

export default function App() {
  const init = useAuth((s) => s.init)
  useEffect(() => { void init() }, [init])
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<Protected />}>
        <Route element={<Shell />}>
          <Route path="/app" element={<Chat />} />
          <Route path="/app/dashboard" element={<Dashboard />} />
          <Route path="/app/settings" element={<Settings />} />
          <Route element={<Protected admin />}>
            <Route path="/app/admin" element={<Admin />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
