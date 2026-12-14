import { Link } from 'react-router-dom'
import { Mic, ShieldCheck, Sparkles, Waves } from 'lucide-react'

const features = [
  { icon: Mic, title: 'Talk, don’t type', text: 'Hold a spoken conversation. VoxAI listens in your language and answers out loud.' },
  { icon: Sparkles, title: 'Replies as they’re written', text: 'Responses stream word by word, and you can stop one mid-sentence.' },
  { icon: ShieldCheck, title: 'Your chats stay yours', text: 'Every conversation is tied to your account. API keys never reach the browser.' },
]

export default function Landing() {
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <span className="font-display text-2xl font-bold text-vox-600 dark:text-vox-400">VoxAI</span>
        <nav className="flex gap-2"><Link className="btn-ghost" to="/login">Sign in</Link><Link className="btn-primary" to="/register">Get started</Link></nav>
      </header>
      <section className="grid flex-1 items-center gap-10 py-10 md:grid-cols-2">
        <div>
          <h1 className="font-display text-5xl font-bold leading-[1.05] md:text-6xl">Your intelligent voice companion.</h1>
          <p className="mt-5 max-w-md text-lg text-zinc-600 dark:text-zinc-400">Ask out loud, hear the answer, and pick the conversation up again whenever you like.</p>
          <div className="mt-8 flex gap-3"><Link className="btn-primary px-6 py-3" to="/register">Start talking</Link><Link className="btn-ghost px-6 py-3" to="/login">I have an account</Link></div>
        </div>
        <div className="panel grid aspect-square max-w-sm place-items-center justify-self-center rounded-full border-vox-500/40 bg-ink-900" aria-hidden>
          <div className="flex h-24 items-center gap-1.5">
            {[0.2, 0.5, 0.1, 0.7, 0.3, 0.6, 0.0, 0.4, 0.8, 0.25, 0.55].map((d, i) => <span key={i} className="bar h-full w-1.5 rounded-full bg-vox-400" style={{ animationDelay: `${d}s` }} />)}
          </div>
        </div>
      </section>
      <section className="grid gap-4 pb-16 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="panel p-5">
            <f.icon className="mb-3 text-vox-600 dark:text-vox-400" size={22} />
            <h2 className="font-display text-lg font-bold">{f.title}</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{f.text}</p>
          </div>
        ))}
      </section>
      <p className="pb-6 text-xs text-zinc-500"><Waves className="mr-1 inline" size={12} />Built with Spring Boot, React and MySQL.</p>
    </div>
  )
}
