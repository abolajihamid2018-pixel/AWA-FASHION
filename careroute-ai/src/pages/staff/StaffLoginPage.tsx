import { ArrowLeft, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Logo } from '../../components/Logo'
import { Alert, Button, Field, NotConfigured, Spinner, inputClasses } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { isSupabaseConfigured } from '../../lib/supabase'

export function StaffLoginPage() {
  const { loading, session, signIn } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/staff'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Spinner />
      </div>
    )
  }
  if (session) return <Navigate to={from.startsWith('/staff') ? from : '/staff'} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-16 items-center justify-between px-5 sm:px-8">
        <Logo />
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Patient site
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-[400px]">
          <div className="mb-6 flex size-10 items-center justify-center rounded-xl border border-line bg-surface text-brand-700 shadow-xs">
            <Lock className="size-5" strokeWidth={1.75} />
          </div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink">Sign in to your workspace</h1>
          <p className="mt-1.5 text-[15px] text-ink-2">For clinic staff. Patients don’t need an account.</p>

          <div className="mt-8">
            {!isSupabaseConfigured ? (
              <NotConfigured />
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                <Field label="Work email" htmlFor="email">
                  <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClasses} h-11`} />
                </Field>
                <Field label="Password" htmlFor="password">
                  <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClasses} h-11`} />
                </Field>
                {error && <Alert title="Couldn’t sign in">{error}</Alert>}
                <Button type="submit" size="lg" loading={busy} className="w-full">
                  Sign in
                </Button>
              </form>
            )}
          </div>
          <p className="mt-8 text-[13px] text-muted">Forgotten your password? Ask your clinic administrator to reset it.</p>
        </div>
      </main>
    </div>
  )
}
