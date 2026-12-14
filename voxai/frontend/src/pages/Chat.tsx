import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, Copy, Download, Mic, MicOff, Pause, Pencil, Play, Plus, RefreshCw, Search, SendHorizontal, Square, Trash2, Volume2, X, PanelLeft } from 'lucide-react'
import { api, streamChat, type Conversation, type Msg } from '../lib/api'
import Markdown from '../components/Markdown'

const LANGS = [['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['en-IN', 'English (India)'], ['ta-IN', 'தமிழ்'], ['hi-IN', 'हिन्दी'], ['es-ES', 'Español'], ['fr-FR', 'Français'], ['de-DE', 'Deutsch']]
const stripMd = (s: string) => s.replace(/```[\s\S]*?```/g, ' code block omitted. ').replace(/[`*_#>~|-]{1,}/g, ' ')
let tmp = -1

export default function Chat() {
  const [convs, setConvs] = useState<Conversation[]>([])
  const [q, setQ] = useState('')
  const [activeId, setActiveId] = useState<number | null>(null)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const [setup, setSetup] = useState(false)
  const [showList, setShowList] = useState(false)

  const [lang, setLang] = useState(localStorage.getItem('voxai-lang') || 'en-US')
  const [rate, setRate] = useState(1)
  const [volume, setVolume] = useState(1)
  const [speakReplies, setSpeakReplies] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [listening, setListening] = useState(false)
  const [seconds, setSeconds] = useState(0)

  const abortRef = useRef<AbortController | null>(null)
  const recRef = useRef<any>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const sendRef = useRef<(t: string, regen?: boolean) => Promise<void>>(async () => {})
  const speakRef = useRef({ lang, rate, volume })
  speakRef.current = { lang, rate, volume }
  const online = useOnline()
  const sttSupported = typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)

  const loadConvs = useCallback((query = '') => api<{ content: Conversation[] }>(`/conversations?q=${encodeURIComponent(query)}`).then((p) => setConvs(p.content)).catch((e) => setError(e.message)), [])
  useEffect(() => { const t = setTimeout(() => void loadConvs(q), 250); return () => clearTimeout(t) }, [q, loadConvs])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])
  useEffect(() => { localStorage.setItem('voxai-lang', lang) }, [lang])
  useEffect(() => {
    if (!listening) { setSeconds(0); return }
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [listening])
  useEffect(() => () => { recRef.current?.abort(); window.speechSynthesis?.cancel(); abortRef.current?.abort() }, [])

  async function open(id: number) {
    setActiveId(id); setShowList(false); setError(''); setSetup(false); stopSpeaking()
    try { setMsgs(await api<Msg[]>(`/conversations/${id}/messages`)) } catch (e) { setError((e as Error).message) }
  }
  function newChat() { setActiveId(null); setMsgs([]); setShowList(false); setError(''); setSetup(false); stopSpeaking() }
  async function rename(c: Conversation) {
    const title = window.prompt('Rename conversation', c.title)?.trim()
    if (title) { await api(`/conversations/${c.id}`, { method: 'PATCH', json: { title } }); void loadConvs(q) }
  }
  async function remove(c: Conversation) {
    if (!window.confirm(`Delete “${c.title}”? This can’t be undone.`)) return
    await api(`/conversations/${c.id}`, { method: 'DELETE' })
    if (c.id === activeId) newChat()
    void loadConvs(q)
  }
  async function deleteMessage(m: Msg) {
    if (!activeId || m.id < 0) return
    await api(`/conversations/${activeId}/messages/${m.id}`, { method: 'DELETE' })
    setMsgs((x) => x.filter((y) => y.id !== m.id))
  }
  function exportChat() {
    const title = convs.find((c) => c.id === activeId)?.title ?? 'conversation'
    const md = `# ${title}\n\n` + msgs.map((m) => `**${m.role === 'user' ? 'You' : 'VoxAI'}** (${new Date(m.createdAt).toLocaleString()})\n\n${m.content}\n`).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }))
    a.download = `${title.replace(/[^\w-]+/g, '_')}.md`; a.click(); URL.revokeObjectURL(a.href)
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) { setError('Speech output isn’t supported in this browser.'); return }
    window.speechSynthesis.cancel()   // never let two replies overlap
    const u = new SpeechSynthesisUtterance(stripMd(text))
    const s = speakRef.current
    u.lang = s.lang; u.rate = s.rate; u.volume = s.volume
    u.onstart = () => { setSpeaking(true); setPaused(false) }
    u.onend = u.onerror = () => { setSpeaking(false); setPaused(false) }
    window.speechSynthesis.speak(u)
  }
  function stopSpeaking() { window.speechSynthesis?.cancel(); setSpeaking(false); setPaused(false) }
  function togglePause() { if (paused) window.speechSynthesis.resume(); else window.speechSynthesis.pause(); setPaused(!paused) }

  async function send(text: string, regenerate = false) {
    if (streaming || (!regenerate && !text.trim())) return
    if (!online) { setError('You’re offline. Reconnect and try again.'); return }
    stopSpeaking(); setError(''); setSetup(false)
    let id = activeId
    try {
      if (!id) { const c = await api<Conversation>('/conversations', { method: 'POST', json: {} }); id = c.id; setActiveId(id) }
      const now = new Date().toISOString()
      const assistant: Msg = { id: tmp--, role: 'assistant', content: '', createdAt: now }
      setMsgs((m) => regenerate ? [...(m[m.length - 1]?.role === 'assistant' ? m.slice(0, -1) : m), assistant] : [...m, { id: tmp--, role: 'user', content: text.trim(), createdAt: now }, assistant])
      setInput(''); setStreaming(true)
      const ctrl = new AbortController(); abortRef.current = ctrl
      await streamChat(id, regenerate ? { regenerate: true } : { content: text }, ctrl.signal, {
        onDelta: (t) => setMsgs((m) => m.map((x, i) => (i === m.length - 1 ? { ...x, content: x.content + t } : x))),
        onError: (code, message) => { if (code === 'LLM_NOT_CONFIGURED') setSetup(true); else setError(message) },
      })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message || 'The connection was interrupted. Retry to continue.')
    } finally {
      setStreaming(false); abortRef.current = null
      if (id) {
        const fresh = await api<Msg[]>(`/conversations/${id}/messages`).catch(() => null)
        if (fresh) { setMsgs(fresh); const last = fresh[fresh.length - 1]; if (speakReplies && last?.role === 'assistant') speak(last.content) }
        void loadConvs(q)
      }
    }
  }
  sendRef.current = send

  function startListening() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setError('Speech recognition isn’t supported in this browser. Try Chrome, Edge or Safari.'); return }
    stopSpeaking()
    const r = new SR(); r.lang = lang; r.interimResults = true; r.continuous = false
    let finalText = ''
    r.onresult = (e: any) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; finalText = t; setInput(t) }
    r.onerror = (e: any) => {
      const map: Record<string, string> = {
        'not-allowed': 'Microphone access is blocked. Allow it in your browser’s site settings, then try again.',
        'service-not-allowed': 'Microphone access is blocked. Allow it in your browser’s site settings, then try again.',
        'no-speech': 'No speech detected. Tap the microphone and try again.',
        'audio-capture': 'No microphone was found. Connect one and try again.',
        network: 'Speech recognition lost its network connection. Check your internet and retry.',
      }
      setError(map[e.error] ?? `Speech recognition failed (${e.error}).`)
    }
    r.onend = () => { setListening(false); if (finalText.trim()) void sendRef.current(finalText) }
    recRef.current = r; setError('')
    try { r.start(); setListening(true) } catch { setError('Could not start the microphone. Try again.') }
  }

  const lastAssistant = [...msgs].reverse().find((m) => m.role === 'assistant')?.id
  return (
    <div className="flex h-full">
      <section className={`${showList ? 'flex' : 'hidden'} absolute inset-y-0 left-0 z-10 w-72 flex-col gap-2 border-r border-zinc-200 bg-white p-3 dark:border-ink-700 dark:bg-ink-900 md:static md:flex`} aria-label="Conversations">
        <button className="btn-primary w-full" onClick={newChat}><Plus size={16} />New chat</button>
        <div className="relative"><Search size={14} className="absolute left-3 top-3 text-zinc-400" /><input className="field pl-8" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search conversations" /></div>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {convs.length === 0 && <li className="px-2 py-4 text-sm text-zinc-500">{q ? 'No chats match your search.' : 'Your conversations will appear here.'}</li>}
          {convs.map((c) => (
            <li key={c.id} className={`group flex items-center rounded-lg ${c.id === activeId ? 'bg-vox-100 dark:bg-ink-700' : 'hover:bg-vox-50 dark:hover:bg-ink-800'}`}>
              <button className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm" onClick={() => void open(c.id)}>{c.title}</button>
              <button className="p-1 text-zinc-400 hover:text-vox-600 md:opacity-0 md:group-hover:opacity-100" aria-label={`Rename ${c.title}`} onClick={() => void rename(c)}><Pencil size={14} /></button>
              <button className="p-1 pr-2 text-zinc-400 hover:text-red-500 md:opacity-0 md:group-hover:opacity-100" aria-label={`Delete ${c.title}`} onClick={() => void remove(c)}><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      </section>

      <section className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-zinc-200 px-3 py-2 dark:border-ink-700">
          <button className="btn-ghost md:hidden" aria-label="Show conversations" onClick={() => setShowList(!showList)}><PanelLeft size={18} /></button>
          <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
            <label className="flex items-center gap-1">Language<select className="field w-auto py-1" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="flex items-center gap-1">Speed<input type="range" min={0.6} max={1.6} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-20 accent-vox-600" />{rate.toFixed(1)}×</label>
            <label className="flex items-center gap-1">Volume<input type="range" min={0} max={1} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-20 accent-vox-600" /></label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={speakReplies} onChange={(e) => { setSpeakReplies(e.target.checked); if (!e.target.checked) stopSpeaking() }} className="accent-vox-600" />Read replies aloud</label>
          </div>
          {speaking && <><button className="btn-ghost" onClick={togglePause} aria-label={paused ? 'Resume audio' : 'Pause audio'}>{paused ? <Play size={16} /> : <Pause size={16} />}</button><button className="btn-ghost" onClick={stopSpeaking} aria-label="Stop audio"><Square size={16} /></button></>}
          {msgs.length > 0 && <button className="btn-ghost" onClick={exportChat} aria-label="Export conversation"><Download size={16} /></button>}
        </div>

        {!online && <p role="status" className="bg-amber-500/15 px-4 py-1 text-center text-xs text-amber-700 dark:text-amber-300">You’re offline. Messages will send when you reconnect.</p>}

        <div className="flex-1 overflow-y-auto px-4 py-6" aria-live="polite">
          <div className="mx-auto max-w-3xl space-y-5">
            {msgs.length === 0 && (
              <div className="py-24 text-center">
                <h1 className="font-display text-3xl font-bold">What can I help with?</h1>
                <p className="mt-2 text-zinc-500">Type a message, or tap the microphone and just talk.</p>
              </div>
            )}
            {msgs.map((m) => (
              <div key={m.id} className={`group flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] ${m.role === 'user' ? 'rounded-2xl bg-vox-600 px-4 py-2 text-white' : 'w-full'}`}>
                  {m.role === 'user' ? <p className="whitespace-pre-wrap text-sm">{m.content}</p> : m.content ? <Markdown text={m.content} /> : <span className="flex gap-1 py-2" aria-label="VoxAI is typing">{[0, 1, 2].map((i) => <span key={i} className="bar h-2 w-1.5 rounded-full bg-vox-400" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>}
                  <div className={`mt-1 flex items-center gap-1 text-xs text-zinc-400 ${m.role === 'user' ? 'justify-end' : ''}`}>
                    <time>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
                    {m.content && !streaming && (
                      <span className="flex md:opacity-0 md:group-hover:opacity-100">
                        <button className="p-1 hover:text-vox-500" aria-label="Copy message" onClick={() => void navigator.clipboard.writeText(m.content)}><Copy size={13} /></button>
                        {m.role === 'assistant' && <button className="p-1 hover:text-vox-500" aria-label="Read aloud" onClick={() => speak(m.content)}><Volume2 size={13} /></button>}
                        {m.id === lastAssistant && <button className="p-1 hover:text-vox-500" aria-label="Regenerate response" onClick={() => void send('', true)}><RefreshCw size={13} /></button>}
                        <button className="p-1 hover:text-red-500" aria-label="Delete message" onClick={() => void deleteMessage(m)}><Trash2 size={13} /></button>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {setup && (
              <div role="alert" className="panel border-amber-500/50 p-4 text-sm">
                <p className="font-medium">The AI provider isn’t set up yet.</p>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">Set <code>LLM_API_KEY</code> on the backend (optionally <code>LLM_BASE_URL</code> and <code>LLM_MODEL</code>), restart it, then send your message again. See the README.</p>
              </div>
            )}
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /><span className="flex-1">{error}</span>
                <button aria-label="Dismiss" onClick={() => setError('')}><X size={14} /></button>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <div className="border-t border-zinc-200 p-3 dark:border-ink-700">
          <div className="mx-auto max-w-3xl">
            {listening && (
              <div className="mb-2 flex items-center gap-3 text-sm text-vox-600 dark:text-vox-400" role="status">
                <span className="flex h-6 items-center gap-1" aria-hidden>{[0, 0.2, 0.1, 0.3, 0.15].map((d, i) => <span key={i} className="bar h-full w-1 rounded-full bg-vox-500" style={{ animationDelay: `${d}s` }} />)}</span>
                Listening… {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
              </div>
            )}
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(input) }}>
              <textarea className="field max-h-40 min-h-[44px] flex-1 resize-none" rows={1} value={input} aria-label="Message"
                placeholder={listening ? 'Speak now…' : 'Message VoxAI'} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(input) } }} />
              <button type="button" className={`btn h-11 w-11 shrink-0 border ${listening ? 'border-red-500 bg-red-500 text-white' : 'border-zinc-300 dark:border-ink-700'}`}
                aria-label={listening ? 'Stop recording' : 'Start recording'}
                onClick={() => (listening ? recRef.current?.stop() : startListening())}>{listening ? <MicOff size={18} /> : <Mic size={18} />}</button>
              {streaming
                ? <button type="button" className="btn-primary h-11 w-11 shrink-0" aria-label="Stop generating" onClick={() => abortRef.current?.abort()}><Square size={16} /></button>
                : <button className="btn-primary h-11 w-11 shrink-0" aria-label="Send message" disabled={!input.trim()}><SendHorizontal size={18} /></button>}
            </form>
            {!sttSupported && <p className="mt-1 text-xs text-zinc-500">Voice input isn’t available in this browser. Text chat works everywhere.</p>}
          </div>
        </div>
      </section>
    </div>
  )
}

function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false)
    window.addEventListener('online', a); window.addEventListener('offline', b)
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b) }
  }, [])
  return on
}
