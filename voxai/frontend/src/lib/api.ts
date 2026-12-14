export interface User { id: number; email: string; displayName: string; avatarUrl: string | null; roles: string[]; enabled: boolean }
export interface AuthResponse { accessToken: string; refreshToken: string; user: User }
export interface Conversation { id: number; title: string; createdAt: string; updatedAt: string }
export interface Msg { id: number; role: 'user' | 'assistant'; content: string; createdAt: string }

const RT = 'voxai-rt'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

let accessToken: string | null = null

export function saveSession(a: AuthResponse) { accessToken = a.accessToken; localStorage.setItem(RT, a.refreshToken) }
export function clearSession() { accessToken = null; localStorage.removeItem(RT) }
export const hasRefreshToken = () => !!localStorage.getItem(RT)
export const getRefreshToken = () => localStorage.getItem(RT)

let refreshing: Promise<boolean> | null = null
export function refreshSession(): Promise<boolean> {
  // one in-flight refresh at a time, because refresh tokens rotate and can be used once
  refreshing ??= (async () => {
    const rt = localStorage.getItem(RT)
    if (!rt) return false
    const r = await fetch(`${API_BASE_URL}/api/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }) })
    if (!r.ok) { clearSession(); return false }
    saveSession(await r.json())
    return true
  })().finally(() => { refreshing = null })
  return refreshing
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message) }
}

async function raw(path: string, init: RequestInit & { json?: unknown } = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  if (init.json !== undefined) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  return fetch(`${API_BASE_URL}/api${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body })
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  let res = await raw(path, init)
  if (res.status === 401 && !path.startsWith('/auth/') && (await refreshSession())) res = await raw(path, init)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiError(res.status, body.message ?? 'Something went wrong', body.fields)
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export interface StreamHandlers { onDelta: (t: string) => void; onError: (code: string, message: string) => void }

/** POST + SSE over fetch (EventSource cannot send an Authorization header). Abort via the signal to stop generation. */
export async function streamChat(convId: number, body: { content?: string; regenerate?: boolean }, signal: AbortSignal, h: StreamHandlers) {
  let res = await raw(`/conversations/${convId}/stream`, { method: 'POST', json: body, signal })
  if (res.status === 401 && (await refreshSession())) res = await raw(`/conversations/${convId}/stream`, { method: 'POST', json: body, signal })
  if (!res.ok || !res.body) {
    const b = await res.json().catch(() => ({}))
    throw new ApiError(res.status, b.message ?? 'Request failed')
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let i: number
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, i); buf = buf.slice(i + 2)
      let event = 'message'; let data = ''
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) data += line.slice(5).trim()
      }
      if (!data) continue
      const j = JSON.parse(data)
      if (event === 'delta') h.onDelta(j.t)
      else if (event === 'error') h.onError(j.code, j.message)
    }
  }
}
