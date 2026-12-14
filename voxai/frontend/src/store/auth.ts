import { create } from 'zustand'
import { api, clearSession, getRefreshToken, hasRefreshToken, refreshSession, saveSession, type AuthResponse, type User } from '../lib/api'

interface AuthState {
  user: User | null
  ready: boolean
  init: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  register: (email: string, displayName: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  init: async () => {
    if (hasRefreshToken() && (await refreshSession())) {
      try { set({ user: await api<User>('/users/me') }) } catch { clearSession() }
    }
    set({ ready: true })
  },
  login: async (email, password) => {
    const a = await api<AuthResponse>('/auth/login', { method: 'POST', json: { email, password } })
    saveSession(a); set({ user: a.user })
  },
  register: async (email, displayName, password) => {
    const a = await api<AuthResponse>('/auth/register', { method: 'POST', json: { email, displayName, password } })
    saveSession(a); set({ user: a.user })
  },
  logout: async () => {
    const rt = getRefreshToken()
    if (rt) await api('/auth/logout', { method: 'POST', json: { refreshToken: rt } }).catch(() => {})
    clearSession(); set({ user: null })
  },
}))
