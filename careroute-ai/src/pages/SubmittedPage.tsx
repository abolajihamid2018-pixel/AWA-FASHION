import { ArrowRight, Check, Copy, Link2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ButtonLink, PageFade, PageShell } from '../components/ui'
import { CLINIC_NAME } from '../lib/format'

interface SubmittedState {
  reference_code: string
  status_token: string
  serviceName: string
}

export function SubmittedPage() {
  const state = useLocation().state as SubmittedState | null
  const [copied, setCopied] = useState(false)

  if (!state?.status_token) {
    return (
      <PageShell width="sm" title="Nothing to show here">
        <p className="text-ink-2">If you just sent a request, use the private status link from your confirmation email.</p>
        <div className="mt-6">
          <ButtonLink to="/services">Browse services</ButtonLink>
        </div>
      </PageShell>
    )
  }

  const statusPath = `/status/${state.status_token}`
  const statusUrl = `${window.location.origin}${statusPath}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(statusUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable — user can select the text manually */
    }
  }

  const next = [
    { title: 'The front desk reviews it', body: `A member of the ${CLINIC_NAME} team looks at your request.` },
    { title: 'You’ll get an email', body: 'When they confirm a time, decline, or need to ask you something.' },
    { title: 'Reminders before your visit', body: 'If approved, we email you the day before and one hour before.' },
  ]

  return (
    <PageFade>
      <div className="mx-auto max-w-xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16">
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="flex size-12 items-center justify-center rounded-full bg-ok-bg text-ok"
        >
          <Check className="size-6" strokeWidth={2.25} />
        </motion.span>
        <h1 className="mt-6 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[34px]">Request sent</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2 sm:text-base">
          Your <span className="font-medium text-ink">{state.serviceName}</span> request is with the clinic.{' '}
          <span className="font-medium text-ink">It isn’t a confirmed appointment yet</span> — staff will review it first.
        </p>

        <div className="mt-8 rounded-xl border border-line bg-surface shadow-xs">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <p className="text-sm text-muted">Reference</p>
            <p className="font-mono text-[17px] font-medium tracking-wide text-ink">{state.reference_code}</p>
          </div>
          <div className="px-5 py-4">
            <p className="flex items-center gap-2 text-sm font-medium text-ink">
              <Link2 className="size-4 text-muted" /> Your private status link
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Check your request at any time. It’s also in your confirmation email — keep it private.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={statusUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Private status link"
                className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-sunken/60 px-3 font-mono text-xs text-ink-2"
              />
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition hover:bg-sunken"
              >
                {copied ? <Check className="size-4 text-ok" /> : <Copy className="size-4" />}
                <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
              </button>
            </div>
          </div>
        </div>

        <h2 className="mt-10 text-sm font-semibold text-ink">What happens next</h2>
        <ol className="mt-4 space-y-4">
          {next.map((n, i) => (
            <li key={n.title} className="flex gap-4">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-xs text-muted">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-ink">{n.title}</p>
                <p className="mt-0.5 text-sm text-ink-2">{n.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to={statusPath} icon={ArrowRight}>View request status</ButtonLink>
          <Link to="/" className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-ink-2 hover:bg-sunken hover:text-ink">
            Back to home
          </Link>
        </div>
      </div>
    </PageFade>
  )
}
