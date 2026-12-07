import { ArrowLeft, ArrowRight, Check, Pencil, Send } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Field, NotConfigured, PageFade, Skeleton, inputClasses } from '../components/ui'
import { fetchServices, submitRequest, type PreferredTime, type Service } from '../lib/api'
import { CLINIC_NAME, TIME_LABELS, formatDate, todayISO } from '../lib/format'
import { serviceIcon } from '../lib/serviceIcons'
import { isSupabaseConfigured } from '../lib/supabase'

const ENQUIRY_MAX = 500
const STEPS = ['Service', 'Your details', 'Timing', 'Review'] as const
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_RE = /^[0-9+()\-. ]{6,30}$/
const input = `${inputClasses} h-11`

type Errors = Partial<Record<'service' | 'name' | 'email' | 'phone' | 'date' | 'consent', string>>

/* ------------------------------------------------------------------ progress */

function Progress({ step }: { step: number }) {
  return (
    <div>
      <p className="text-[13px] text-muted sm:hidden">
        Step {step + 1} of {STEPS.length} · <span className="text-ink">{STEPS[step]}</span>
      </p>
      <div className="mt-2 flex gap-1.5 sm:hidden" aria-hidden>
        {STEPS.map((_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? 'bg-brand-700' : 'bg-line'}`} />
        ))}
      </div>
      <ol className="hidden items-center gap-2 sm:flex" aria-label="Progress">
        {STEPS.map((label, i) => {
          const done = i < step
          const current = i === step
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
              <span
                aria-current={current ? 'step' : undefined}
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  done ? 'bg-brand-700 text-white' : current ? 'bg-ink text-white' : 'border border-line-strong bg-surface text-muted'
                }`}
              >
                {done ? <Check className="size-3.5" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className={`text-sm whitespace-nowrap ${current ? 'font-medium text-ink' : 'text-muted'}`}>{label}</span>
              {i < STEPS.length - 1 && <span className={`mx-1 h-px flex-1 ${done ? 'bg-brand-700' : 'bg-line-strong'}`} />}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ------------------------------------------------------------------ review row */

function ReviewRow({ label, value, onEdit }: { label: string; value: ReactNode; onEdit: () => void }) {
  return (
    <div className="flex items-start gap-4 py-3.5">
      <div className="min-w-0 flex-1 sm:flex sm:gap-4">
        <dt className="text-[13px] text-muted sm:w-40 sm:shrink-0 sm:text-sm">{label}</dt>
        <dd className="mt-0.5 min-w-0 flex-1 text-sm break-words text-ink sm:mt-0">{value}</dd>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="-my-1 inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[13px] text-brand-700 hover:bg-brand-50"
        aria-label={`Edit ${label.toLowerCase()}`}
      >
        <Pencil className="size-3.5" /> Edit
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ page */

export function RequestPage() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [services, setServices] = useState<Service[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [serviceId, setServiceId] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [preferredDate, setPreferredDate] = useState('')
  const [preferredTime, setPreferredTime] = useState<PreferredTime>('any')
  const [enquiry, setEnquiry] = useState('')
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState('') // honeypot — real users never see or fill this

  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const initialised = useRef(false)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    fetchServices()
      .then((list) => {
        if (cancelled) return
        setServices(list)
        const match = list.find((s) => s.slug === slug)
        setServiceId(match?.id ?? '')
        // Arriving from the services list with a service already chosen: start at "Your details".
        if (!initialised.current) {
          initialised.current = true
          if (match) setStep(1)
        }
      })
      .catch((e: Error) => !cancelled && setLoadError(e.message))
    return () => {
      cancelled = true
    }
  }, [slug])

  const service = useMemo(() => services?.find((s) => s.id === serviceId), [services, serviceId])
  const isAppointment = service?.kind !== 'administrative'
  const minDate = todayISO()
  const maxDate = todayISO(180)

  function validate(s: number): Errors {
    const e: Errors = {}
    if (s === 0 && !service) e.service = 'Choose a service to continue.'
    if (s === 1) {
      const n = name.trim()
      if (n.length < 2) e.name = 'Please enter your full name.'
      else if (/[0-9<>@/\\:]|https?/i.test(n)) e.name = 'Please use letters only — no numbers, links or symbols.'
      if (!EMAIL_RE.test(email.trim())) e.email = 'Please enter a valid email address.'
      if (phone.trim() && !PHONE_RE.test(phone.trim())) e.phone = 'Please enter a valid phone number, or leave it blank.'
    }
    if (s === 2) {
      if (isAppointment && !preferredDate) e.date = 'Please choose a preferred date.'
      else if (preferredDate && (preferredDate < minDate || preferredDate > maxDate))
        e.date = 'Please choose a date between today and 6 months from now.'
    }
    if (s === 3 && !consent) e.consent = 'Please confirm this before sending.'
    return e
  }

  function goTo(next: number) {
    setDir(next > step ? 1 : -1)
    setErrors({})
    setSubmitError(null)
    setStep(next)
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function next() {
    const e = validate(step)
    setErrors(e)
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0]
      document.getElementById(first === 'service' ? 'service-list' : first)?.focus()
      return
    }
    goTo(step + 1)
  }

  function chooseService(s: Service) {
    setServiceId(s.id)
    setErrors({})
    if (s.slug !== slug) navigate(`/request/${s.slug}`, { replace: true })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (step < STEPS.length - 1) {
      next()
      return
    }
    setSubmitError(null)
    // Re-check every step before sending; jump to the first one with a problem.
    for (let s = 0; s < STEPS.length; s++) {
      const errs = validate(s)
      if (Object.keys(errs).length) {
        if (s !== step) goTo(s)
        setErrors(errs)
        return
      }
    }
    if (website) return // likely a bot
    if (!service) return
    setSubmitting(true)
    try {
      const result = await submitRequest({
        serviceId: service.id,
        name,
        email,
        phone,
        preferredDate,
        preferredTime,
        enquiry,
        consent,
      })
      navigate('/request/submitted', { replace: true, state: { ...result, serviceName: service.name } })
    } catch (err) {
      setSubmitError((err as Error).message)
      setSubmitting(false)
    }
  }

  const titles = [
    { h: 'What do you need?', p: 'Choose the service that best matches your request.' },
    { h: 'Your details', p: 'So the clinic can reach you about this request.' },
    { h: isAppointment ? 'When would suit you?' : 'When should we reach you?', p: 'A preference only — clinic staff confirm the final time.' },
    { h: 'Check and send', p: 'Make sure everything looks right.' },
  ][step]

  return (
    <PageFade>
      <div className="mx-auto max-w-2xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12">
        <Link to="/services" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> All services
        </Link>
        <p className="mt-6 text-[13px] font-medium text-brand-700">
          Request to {CLINIC_NAME}
          {service && step > 0 && <span className="text-muted"> · {service.name}</span>}
        </p>

        {!isSupabaseConfigured && <div className="mt-6"><NotConfigured /></div>}
        {loadError && <div className="mt-6"><Alert title="Couldn’t load services">{loadError}</Alert></div>}
        {isSupabaseConfigured && !services && !loadError && (
          <div className="mt-6 space-y-4">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        )}

        {services && (
          <form onSubmit={onSubmit} noValidate className="mt-6">
            <Progress step={step} />

            <div className="mt-8">
              <h1 ref={headingRef} tabIndex={-1} className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink outline-none sm:text-[30px]">
                {titles.h}
              </h1>
              <p className="mt-1.5 text-[15px] text-ink-2">{titles.p}</p>
            </div>

            <div className="relative mt-7">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={step}
                  custom={dir}
                  initial={{ opacity: 0, x: dir * 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * -16 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  {step === 0 && (
                    <div>
                      <div id="service-list" tabIndex={-1} role="radiogroup" aria-label="Service" className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs outline-none">
                        {services.map((s) => {
                          const Icon = serviceIcon(s.slug)
                          const selected = s.id === serviceId
                          return (
                            <button
                              key={s.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => chooseService(s)}
                              className={`flex w-full items-center gap-4 border-b border-line px-4 py-3.5 text-left transition-colors last:border-0 sm:px-5 ${
                                selected ? 'bg-brand-50' : 'hover:bg-canvas'
                              }`}
                            >
                              <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-brand-700 text-white' : 'bg-sunken text-ink-2'}`}>
                                <Icon className="size-[18px]" strokeWidth={1.75} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-medium text-ink">{s.name}</span>
                                <span className="mt-0.5 block text-[13px] leading-snug text-muted">{s.description}</span>
                              </span>
                              <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-brand-700 bg-brand-700 text-white' : 'border-line-strong'}`}>
                                {selected && <Check className="size-3" strokeWidth={3} />}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                      {errors.service && <p className="mt-2 text-[13px] text-danger" role="alert">{errors.service}</p>}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-5">
                      <Field label="Full name" htmlFor="name" error={errors.name}>
                        <input id="name" maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} className={input} />
                      </Field>
                      <Field label="Email" htmlFor="email" error={errors.email} hint="We’ll send updates about your request here.">
                        <input id="email" type="email" inputMode="email" maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} className={input} />
                      </Field>
                      <Field label="Phone" htmlFor="phone" optional error={errors.phone}>
                        <input id="phone" type="tel" inputMode="tel" placeholder="e.g. 0803 123 4567" maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone} className={input} />
                      </Field>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6">
                      <Field
                        label={isAppointment ? 'Preferred date' : 'Preferred contact date'}
                        htmlFor="date"
                        optional={!isAppointment}
                        error={errors.date}
                      >
                        <input id="date" type="date" min={minDate} max={maxDate} value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} aria-invalid={!!errors.date} className={`${input} sm:max-w-xs`} />
                      </Field>
                      <fieldset>
                        <legend className="mb-2 text-sm font-medium text-ink">Time of day</legend>
                        <div className="grid grid-cols-3 gap-2 sm:max-w-md">
                          {(['any', 'morning', 'afternoon'] as const).map((t) => (
                            <label
                              key={t}
                              className={`flex h-11 cursor-pointer items-center justify-center rounded-lg border text-sm transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-100 ${
                                preferredTime === t ? 'border-brand-700 bg-brand-50 font-medium text-brand-800' : 'border-line-strong bg-surface text-ink-2 hover:border-muted/60'
                              }`}
                            >
                              <input type="radio" name="time" value={t} checked={preferredTime === t} onChange={() => setPreferredTime(t)} className="sr-only" />
                              {TIME_LABELS[t]}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <Field
                        label="Note for the front desk"
                        htmlFor="enquiry"
                        optional
                        hint={
                          <span className="flex justify-between gap-4">
                            <span>Scheduling or paperwork details only. Please don’t include symptoms or medical information.</span>
                            <span className="shrink-0 tabular-nums">{enquiry.length}/{ENQUIRY_MAX}</span>
                          </span>
                        }
                      >
                        <textarea id="enquiry" rows={4} maxLength={ENQUIRY_MAX} value={enquiry} onChange={(e) => setEnquiry(e.target.value)} placeholder="e.g. I can only come in after 2pm on weekdays." className={`${inputClasses} resize-y py-2.5`} />
                      </Field>
                    </div>
                  )}

                  {step === 3 && service && (
                    <div className="space-y-5">
                      <dl className="divide-y divide-line rounded-xl border border-line bg-surface px-4 shadow-xs sm:px-5">
                        <ReviewRow label="Service" value={service.name} onEdit={() => goTo(0)} />
                        <ReviewRow
                          label="Contact"
                          value={
                            <>
                              {name.trim()}
                              <span className="block text-muted">{email.trim()}</span>
                              {phone.trim() && <span className="block text-muted">{phone.trim()}</span>}
                            </>
                          }
                          onEdit={() => goTo(1)}
                        />
                        <ReviewRow
                          label={isAppointment ? 'Preferred date' : 'Contact date'}
                          value={`${preferredDate ? formatDate(preferredDate) : 'No preference'} · ${TIME_LABELS[preferredTime]}`}
                          onEdit={() => goTo(2)}
                        />
                        {enquiry.trim() && <ReviewRow label="Note" value={<span className="whitespace-pre-wrap">{enquiry.trim()}</span>} onEdit={() => goTo(2)} />}
                      </dl>

                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed text-ink-2 ${
                          errors.consent ? 'border-danger/40 bg-danger-bg' : 'border-line bg-sunken/60'
                        }`}
                      >
                        <input id="consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-brand-700" />
                        <span>
                          I understand this is a <strong className="font-medium text-ink">request, not a confirmed appointment</strong>, and
                          that I haven’t included medical information.
                        </span>
                      </label>
                      {errors.consent && <p className="-mt-3 text-[13px] text-danger" role="alert">{errors.consent}</p>}

                      {submitError && <Alert title="Your request wasn’t sent">{submitError}</Alert>}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Honeypot field, hidden from people and assistive tech */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>

            <div className="mt-10 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? (
                <Button type="button" variant="ghost" icon={ArrowLeft} onClick={() => goTo(step - 1)} disabled={submitting}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              {step < STEPS.length - 1 ? (
                <Button type="submit" size="lg" className="sm:min-w-40">
                  Continue <ArrowRight className="size-4" />
                </Button>
              ) : (
                <Button type="submit" size="lg" icon={Send} loading={submitting} className="sm:min-w-44">
                  {submitting ? 'Sending…' : 'Send request'}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </PageFade>
  )
}
