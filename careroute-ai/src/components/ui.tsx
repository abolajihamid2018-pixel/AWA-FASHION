import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, CheckCircle2, Info, Loader2, X, type LucideIcon } from 'lucide-react'
import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { RequestStatus } from '../lib/api'
import { STAFF_STATUS_LABELS, STATUS_INFO, TONE_CLASSES, type Tone } from '../lib/format'

/* ------------------------------------------------------------------ buttons */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-800 text-white hover:bg-brand-900 active:bg-brand-900 shadow-xs',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-sunken active:bg-line shadow-xs',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-surface text-danger border border-line-strong hover:bg-danger-bg shadow-xs',
}
const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-[15px] gap-2',
}

export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return `inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon: Icon, loading, children, className = '', disabled, ...rest },
  ref,
) {
  return (
    <button ref={ref} className={buttonClasses(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icon && <Icon className="size-4" aria-hidden />}
      {children}
    </button>
  )
})

export function ButtonLink({
  to,
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  className = '',
}: {
  to: string
  children: ReactNode
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  className?: string
}) {
  return (
    <Link to={to} className={buttonClasses(variant, size, className)}>
      {children}
      {Icon && <Icon className="size-4" aria-hidden />}
    </Link>
  )
}

/* ------------------------------------------------------------------ badges */

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const t = TONE_CLASSES[tone]
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap ${t.badge}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} aria-hidden />
      {children}
    </span>
  )
}

/** Patient-facing status (longer copy). */
export function StatusBadge({ status }: { status: RequestStatus }) {
  const info = STATUS_INFO[status]
  return <Badge tone={info.tone}>{info.label}</Badge>
}

/** Staff-facing status (short labels). */
export function StaffStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge tone={STATUS_INFO[status].tone}>{STAFF_STATUS_LABELS[status]}</Badge>
}

/* ------------------------------------------------------------------ form fields */

export const inputClasses =
  'block w-full rounded-lg border border-line-strong bg-surface px-3.5 text-[15px] text-ink shadow-xs transition placeholder:text-muted/70 hover:border-muted/60 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 focus:outline-none disabled:bg-sunken'

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
}: {
  label: string
  htmlFor: string
  hint?: ReactNode
  error?: string | null
  optional?: boolean
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium text-ink">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-muted">Optional</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">{error}</p>
      ) : (
        hint && <div className="mt-1.5 text-[13px] text-muted">{hint}</div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ feedback */

const ALERT_STYLES = {
  danger: { box: 'border-danger/20 bg-danger-bg text-danger', icon: AlertTriangle },
  warn: { box: 'border-warn/20 bg-warn-bg text-warn', icon: AlertTriangle },
  info: { box: 'border-line bg-sunken text-ink-2', icon: Info },
  ok: { box: 'border-ok/20 bg-ok-bg text-ok', icon: CheckCircle2 },
} as const

export function Alert({
  tone = 'danger',
  title,
  children,
}: {
  tone?: keyof typeof ALERT_STYLES
  title: string
  children?: ReactNode
}) {
  const { box, icon: Icon } = ALERT_STYLES[tone]
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`flex gap-3 rounded-lg border px-4 py-3 text-sm ${box}`}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        {children && <div className="mt-0.5 leading-relaxed opacity-90">{children}</div>}
      </div>
    </div>
  )
}

export function NotConfigured() {
  return (
    <Alert tone="warn" title="Supabase is not configured">
      This build has no <code>VITE_SUPABASE_URL</code> / <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, so it can’t load
      services or save requests.
    </Alert>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm text-muted" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {label}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-md ${className}`} aria-hidden />
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  compact = false,
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'px-4 py-8' : 'px-6 py-14'}`}>
      <div className="flex size-10 items-center justify-center rounded-full bg-sunken text-muted">
        <Icon className="size-5" aria-hidden />
      </div>
      <p className="mt-3 text-sm font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-xs text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ patient page shell */

export function PageShell({
  eyebrow,
  title,
  intro,
  children,
  width = 'md',
}: {
  eyebrow?: string
  title: string
  intro?: ReactNode
  children: ReactNode
  width?: 'sm' | 'md' | 'lg'
}) {
  const w = { sm: 'max-w-xl', md: 'max-w-3xl', lg: 'max-w-5xl' }[width]
  return (
    <div className={`mx-auto ${w} px-4 pt-10 pb-20 sm:px-6 sm:pt-14`}>
      {eyebrow && <p className="text-[13px] font-medium text-brand-700">{eyebrow}</p>}
      <h1 className="mt-1 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[34px]">{title}</h1>
      {intro && <div className="mt-2 text-[15px] leading-relaxed text-ink-2 sm:text-base">{intro}</div>}
      <div className="mt-8 sm:mt-10">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ modal */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissable = true,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  dismissable?: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismissable && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus the first field (or the panel) for keyboard users.
    const t = setTimeout(() => {
      const first = panel.current?.querySelector<HTMLElement>('input, textarea, select, button[data-autofocus]')
      ;(first ?? panel.current)?.focus()
    }, 50)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      clearTimeout(t)
    }
  }, [open, onClose, dismissable])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-ink/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => dismissable && onClose()}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-pop outline-none sm:max-w-lg sm:rounded-2xl"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-ink">{title}</h2>
                {description && <div className="mt-0.5 text-sm text-muted">{description}</div>}
              </div>
              {dismissable && (
                <button
                  type="button"
                  onClick={onClose}
                  className="-mr-1.5 rounded-md p-1.5 text-muted transition hover:bg-sunken hover:text-ink"
                  aria-label="Close"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && <div className="flex flex-col-reverse gap-2 border-t border-line bg-canvas px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ toast */

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, 6000)
    return () => clearTimeout(t)
  }, [message, onDone])
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4 sm:bottom-6">
      <AnimatePresence>
        {message && (
          <motion.div
            role="status"
            className="pointer-events-auto flex max-w-md items-start gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-pop"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-200" aria-hidden />
            <span className="leading-relaxed">{message}</span>
            <button type="button" onClick={onDone} className="-mr-1 ml-1 text-white/60 hover:text-white" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ page fade */

export function PageFade({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
      {children}
    </motion.div>
  )
}
