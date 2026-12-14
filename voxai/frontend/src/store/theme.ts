import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'
const KEY = 'voxai-theme'
const mq = window.matchMedia('(prefers-color-scheme: dark)')

function apply(mode: ThemeMode) {
  const dark = mode === 'dark' || (mode === 'system' && mq.matches)
  document.documentElement.classList.toggle('dark', dark)
}

export const useTheme = create<{ mode: ThemeMode; setMode: (m: ThemeMode) => void }>((set) => ({
  mode: (localStorage.getItem(KEY) as ThemeMode) || 'system',
  setMode: (mode) => { localStorage.setItem(KEY, mode); apply(mode); set({ mode }) },
}))

export function initTheme() {
  apply(useTheme.getState().mode)
  mq.addEventListener('change', () => apply(useTheme.getState().mode))
}
