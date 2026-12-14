import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="font-display text-5xl font-bold">404</h1>
        <p className="mt-2 text-zinc-500">That page doesn’t exist.</p>
        <Link className="btn-primary mt-6" to="/">Back to home</Link>
      </div>
    </div>
  )
}
