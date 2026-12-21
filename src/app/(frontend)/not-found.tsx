import { ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="app grid min-h-dvh place-items-center px-5 py-10">
      <div className="card w-full max-w-xl p-8 text-center">
        <h1>Page not found</h1>
        <p className="mt-4">The page you’re looking for doesn’t exist or may have moved.</p>
        <a className="primary mx-auto mt-6" href="/">
          <ArrowLeft size="1rem" />
          Back to Mindspace
        </a>
      </div>
    </main>
  )
}
