import {
  ArrowLeft,
  CalendarCheck,
  Check,
  Clock,
  Mail,
  MessageSquareText,
  MoreHorizontal,
  Phone,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Alert, Button, Field, Modal, PageFade, Skeleton, StaffStatusBadge, Toast, inputClasses } from '../../components/ui'
import {
  STAFF_STATUS_LABELS,
  TIME_LABELS,
  formatClock,
  formatDate,
  formatDateTime,
} from '../../lib/format'
import { useStaffData } from '../../lib/staffData'
import {
  NEXT_STATUSES,
  getRequest,
  listRequestEvents,
  listStaff,
  notifyPatient,
  rerunAi,
  sendPatientMessage,
  setRequestStatus,
  type NotifyResult,
  type RequestEvent,
  type RequestStatus,
  type StaffMember,
  type StaffRequest,
} from '../../lib/staffApi'

const EMAIL_RESULT: Record<NotifyResult, string> = {
  sent: 'The patient has been emailed.',
  not_configured: 'No email was sent (email isn’t configured).',
  failed: 'The patient email couldn’t be sent — see Activity.',
  skipped: '',
}

/** What the patient will see after each change. */
const PATIENT_SEES: Record<RequestStatus, string> = {
  submitted: '',
  in_review: 'The patient will see that their request is under review. It is not confirmed yet.',
  approved: 'The patient will see that the clinic has approved their request, with the time you set.',
  declined: 'The patient will see that the clinic could not approve this request.',
  cancelled: 'The patient will see that this request has been cancelled.',
}

const CHANGE_TITLE: Record<RequestStatus, string> = {
  submitted: '',
  in_review: 'Mark as in review',
  approved: 'Approve request',
  declined: 'Decline request',
  cancelled: 'Cancel request',
}

export function StaffRequestDetail() {
  const { id = '' } = useParams()
  const { search } = useLocation()
  const { reload: reloadList } = useStaffData()
  const [request, setRequest] = useState<StaffRequest | null | undefined>(undefined)
  const [events, setEvents] = useState<RequestEvent[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<RequestStatus | 'message' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const loadedFor = useRef<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [r, ev, st] = await Promise.all([getRequest(id), listRequestEvents(id), listStaff()])
      setRequest(r)
      setEvents(ev)
      setStaff(st)
      setError(null)
      loadedFor.current = id
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id])

  useEffect(() => {
    const t = setTimeout(() => {
      if (loadedFor.current !== id) setRequest(undefined)
      load()
    }, 0)
    return () => clearTimeout(t)
  }, [load, id])

  // Poll while the summary is being prepared.
  const processing = request?.ai_status === 'processing'
  useEffect(() => {
    if (!processing) return
    const t = setInterval(load, 4000)
    return () => clearInterval(t)
  }, [processing, load])

  const refreshAll = async () => {
    await load()
    reloadList()
  }

  const actorName = (uid: string | null, type?: string) => {
    if (!uid) return type === 'created' ? 'Patient' : type?.startsWith('ai_') ? 'Assistant' : 'Clinic staff'
    const s = staff.find((m) => m.user_id === uid)
    return s?.display_name || s?.email || 'Staff member'
  }

  const lastNotifiable = [...events].reverse().find((e) => e.event_type === 'status_changed' || e.event_type === 'staff_message')?.id

  async function retryEmail() {
    if (!request) return
    const r = await notifyPatient(request.id)
    await load()
    setToast(EMAIL_RESULT[r] || 'Email already sent.')
  }

  if (error) {
    return (
      <div className="p-6">
        <Alert title="Couldn’t load this request">{error}</Alert>
      </div>
    )
  }
  if (request === undefined) return <DetailSkeleton />
  if (request === null) {
    return (
      <div className="p-6">
        <Alert tone="warn" title="Request not found">It may have been removed.</Alert>
      </div>
    )
  }

  const next = NEXT_STATUSES[request.status]
  const canApprove = next.includes('approved')
  const secondary = next.filter((s) => s !== 'approved')
  const isAppointment = request.service?.kind === 'appointment'

  return (
    <PageFade key={request.id}>
      <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <Link to={`/staff/requests${search}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink lg:hidden">
          <ArrowLeft className="size-4" /> All requests
        </Link>

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.02em] text-ink">{request.patient_name}</h1>
              <StaffStatusBadge status={request.status} />
            </div>
            <p className="mt-1 text-sm text-muted">
              <span className="font-mono">{request.reference_code}</span> · {request.service?.name} · received {formatDateTime(request.created_at)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {canApprove && (
            <Button icon={Check} onClick={() => setDialog('approved')}>
              Approve
            </Button>
          )}
          {secondary.includes('declined') && (
            <Button variant="danger" icon={X} onClick={() => setDialog('declined')}>
              Decline
            </Button>
          )}
          <Button variant="secondary" icon={MessageSquareText} onClick={() => setDialog('message')}>
            Message patient
          </Button>
          {secondary.filter((s) => s !== 'declined').length > 0 && (
            <div className="relative">
              <Button variant="ghost" icon={MoreHorizontal} onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label="More actions" />
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} aria-hidden />
                  <div className="absolute left-0 z-20 mt-1 w-52 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-pop sm:right-0 sm:left-auto">
                    {secondary
                      .filter((s) => s !== 'declined')
                      .map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setMenu(false)
                            setDialog(s)
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink-2 hover:bg-sunken"
                        >
                          {s === 'in_review' && (request.status === 'declined' || request.status === 'cancelled') ? (
                            <><RotateCcw className="size-4 text-muted" /> Reopen as in review</>
                          ) : s === 'in_review' ? (
                            <><Clock className="size-4 text-muted" /> Mark as in review</>
                          ) : (
                            <><X className="size-4 text-muted" /> Cancel request</>
                          )}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Confirmed appointment */}
        {request.status === 'approved' && request.appointment_time && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-ok/20 bg-ok-bg px-4 py-3.5">
            <CalendarCheck className="mt-0.5 size-5 shrink-0 text-ok" />
            <div>
              <p className="text-sm font-medium text-ok">
                Confirmed for {formatDate(request.preferred_date)} at {formatClock(request.appointment_time.slice(0, 5))}
              </p>
              <p className="mt-0.5 text-xs text-ok/80">
                Reminder emails: day before {request.reminder_day_sent_at ? 'sent' : 'scheduled'} · 1 hour before{' '}
                {request.reminder_hour_sent_at ? 'sent' : 'scheduled'}
              </p>
            </div>
          </div>
        )}

        {/* Request details */}
        <Section title="Request">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <Item label="Service">{request.service?.name}</Item>
            <Item label={isAppointment ? 'Preferred date' : 'Preferred contact date'}>{formatDate(request.preferred_date)}</Item>
            <Item label="Time of day">{TIME_LABELS[request.preferred_time as keyof typeof TIME_LABELS]}</Item>
            <Item label="Contact">
              <span className="flex flex-col gap-1">
                <a href={`mailto:${request.patient_email}`} className="inline-flex items-center gap-1.5 text-brand-700 hover:underline">
                  <Mail className="size-3.5" /> {request.patient_email}
                </a>
                {request.patient_phone ? (
                  <a href={`tel:${request.patient_phone}`} className="inline-flex items-center gap-1.5 text-ink-2 hover:text-ink">
                    <Phone className="size-3.5" /> {request.patient_phone}
                  </a>
                ) : (
                  <span className="text-muted">No phone provided</span>
                )}
              </span>
            </Item>
          </dl>
        </Section>

        <Section title="Message from patient">
          {request.enquiry ? (
            <blockquote className="border-l-2 border-line-strong pl-4 text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
              {request.enquiry}
            </blockquote>
          ) : (
            <p className="text-sm text-muted">The patient didn’t add a message.</p>
          )}
        </Section>

        <Section
          title="Administrative summary"
          aside={
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Sparkles className="size-3" aria-hidden /> AI-assisted
            </span>
          }
        >
          <SummaryBlock request={request} onRerun={async () => { await rerunAi(request.id); await refreshAll() }} />
        </Section>

        <Section title="Activity">
          <ol className="relative space-y-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[5px] before:w-px before:bg-line">
            {events.map((e) => (
              <li key={e.id} className="relative pl-6">
                <span className="absolute top-1.5 left-0 size-[11px] rounded-full border-2 border-surface bg-line-strong ring-1 ring-line" aria-hidden />
                <p className="text-sm text-ink">
                  {e.event_type === 'created'
                    ? 'Request submitted'
                    : e.event_type === 'staff_message'
                      ? 'Message sent to patient'
                      : e.event_type === 'status_changed' && e.to_status
                        ? <>Status changed to <span className="font-medium">{STAFF_STATUS_LABELS[e.to_status]}</span></>
                        : e.event_type === 'ai_completed'
                          ? 'Summary prepared'
                          : e.event_type === 'ai_failed'
                            ? 'Summary could not be prepared'
                            : e.event_type.replace('_', ' ')}
                </p>
                <p className="text-xs text-muted">
                  {actorName(e.actor_user_id, e.event_type)} · {formatDateTime(e.created_at)}
                </p>
                {e.message && (
                  <p className="mt-2 rounded-lg bg-sunken px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap text-ink-2">{e.message}</p>
                )}
                <EmailState event={e} onRetry={e.id === lastNotifiable ? retryEmail : undefined} />
              </li>
            ))}
          </ol>
        </Section>
      </div>

      {dialog === 'approved' && (
        <ApproveDialog
          request={request}
          onClose={() => setDialog(null)}
          onDone={async (msg) => {
            setDialog(null)
            await refreshAll()
            setToast(msg)
          }}
        />
      )}
      {dialog && dialog !== 'approved' && dialog !== 'message' && (
        <StatusDialog
          request={request}
          status={dialog}
          onClose={() => setDialog(null)}
          onDone={async (msg) => {
            setDialog(null)
            await refreshAll()
            setToast(msg)
          }}
        />
      )}
      {dialog === 'message' && (
        <MessageDialog
          request={request}
          onClose={() => setDialog(null)}
          onDone={async (msg) => {
            setDialog(null)
            await refreshAll()
            setToast(msg)
          }}
        />
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </PageFade>
  )
}

/* ------------------------------------------------------------------ layout bits */

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-8 border-t border-line pt-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-semibold tracking-[0.02em] text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-sm break-words text-ink">{children}</dd>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8" aria-busy>
      <div className="space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-36" />
          </div>
        ))}
      </div>
      <Skeleton className="h-20 w-full" />
    </div>
  )
}

/* ------------------------------------------------------------------ summary */

function SummaryBlock({ request, onRerun }: { request: StaffRequest; onRerun: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const run = async () => {
    setBusy(true)
    setErr(null)
    try {
      await onRerun()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  let body: ReactNode
  if (request.ai_status === 'completed') {
    body = (
      <div className="space-y-4">
        <p className="text-[15px] leading-relaxed text-ink">{request.ai_summary}</p>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
          <Item label="Suggested service">{request.suggested_service?.name ?? 'No clear match'}</Item>
          <Item label="Confidence"><span className="capitalize">{request.ai_confidence ?? '—'}</span></Item>
          <Item label="Staff review">
            {request.ai_needs_review ? <span className="text-warn">Recommended</span> : <span className="text-ok">Not needed</span>}
          </Item>
        </dl>
        {request.ai_needs_review && request.ai_reason && (
          <p className="flex gap-2 rounded-lg bg-warn-bg px-3 py-2.5 text-[13px] leading-relaxed text-warn">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
            {request.ai_reason}
          </p>
        )}
        <p className="text-xs text-muted">Prepared to save time. It may be wrong and is never clinical advice — the patient’s own message is above.</p>
      </div>
    )
  } else if (request.ai_status === 'processing') {
    body = (
      <div className="space-y-2" role="status">
        <p className="text-sm text-muted">Preparing summary…</p>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    )
  } else if (request.ai_status === 'skipped') {
    body = <p className="text-sm text-muted">{request.ai_reason ?? 'No message to summarise.'}</p>
  } else if (request.ai_status === 'failed') {
    body = <p className="text-sm text-muted">A summary couldn’t be prepared. The request itself is complete and can be handled normally.</p>
  } else {
    body = <p className="text-sm text-muted">No summary yet.</p>
  }

  return (
    <div>
      {body}
      {err && <div className="mt-3"><Alert title="Couldn’t start">{err}</Alert></div>}
      {request.ai_status !== 'processing' && (
        <Button variant="ghost" size="sm" className="mt-3 -ml-2" onClick={run} loading={busy}>
          {request.ai_status === 'failed' ? 'Try again' : request.ai_status === 'pending' ? 'Prepare summary' : 'Regenerate summary'}
        </Button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ email state */

function EmailState({ event, onRetry }: { event: RequestEvent; onRetry?: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  if (!['created', 'status_changed', 'staff_message'].includes(event.event_type)) return null
  if (event.notified_at && !event.notify_error) {
    return <p className="mt-1 inline-flex items-center gap-1 text-xs text-ok"><Mail className="size-3" /> Patient emailed</p>
  }
  if (!event.notify_error) return null
  return (
    <p className="mt-1 flex items-center gap-2 text-xs text-warn">
      <span title={event.notify_error}>Email not sent</span>
      {onRetry && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            await onRetry()
            setBusy(false)
          }}
          className="font-medium text-brand-700 hover:underline disabled:opacity-60"
        >
          {busy ? 'Retrying…' : 'Retry'}
        </button>
      )}
    </p>
  )
}

/* ------------------------------------------------------------------ dialogs */

function ApproveDialog({ request, onClose, onDone }: { request: StaffRequest; onClose: () => void; onDone: (msg: string) => void }) {
  const isAppointment = request.service?.kind === 'appointment'
  const [time, setTime] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const ready = !isAppointment || Boolean(time)

  async function confirm() {
    setSaving(true)
    setErr(null)
    try {
      // Nothing is shown as confirmed until the database accepts the approval.
      await setRequestStatus(request.id, 'approved', { time, message })
      const emailed = await notifyPatient(request.id)
      onDone(`Approved${isAppointment ? ` for ${formatClock(time)}` : ''}. ${EMAIL_RESULT[emailed]}`)
    } catch (e) {
      setErr((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      title="Approve request"
      description={`${request.patient_name} · ${request.service?.name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Back</Button>
          <Button onClick={confirm} disabled={!ready} loading={saving} icon={Check}>
            Confirm approval
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {isAppointment && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date" htmlFor="appt-date" hint="Chosen by the patient">
              <input id="appt-date" readOnly value={formatDate(request.preferred_date)} className={`${inputClasses} h-10 bg-sunken text-ink-2`} tabIndex={-1} />
            </Field>
            <Field label="Time" htmlFor="appt-time" hint={`Patient prefers: ${TIME_LABELS[request.preferred_time as keyof typeof TIME_LABELS].toLowerCase()}`}>
              <input id="appt-time" type="time" step={300} required value={time} onChange={(e) => setTime(e.target.value)} className={`${inputClasses} h-10`} />
            </Field>
          </div>
        )}
        <Field label="Note to patient" htmlFor="appt-note" optional hint="Included in the email and on their status page.">
          <textarea
            id="appt-note"
            rows={3}
            maxLength={500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. Please arrive 10 minutes early and bring your HMO card."
            className={`${inputClasses} py-2.5`}
          />
        </Field>

        <div className="rounded-lg border border-line bg-canvas px-4 py-3.5">
          <p className="text-xs text-muted">Summary</p>
          <p className="mt-1 text-sm font-medium text-ink">
            {request.patient_name} · {request.service?.name}
          </p>
          <p className="text-sm text-ink-2">
            {isAppointment
              ? time
                ? `${formatDate(request.preferred_date)} at ${formatClock(time)}`
                : 'Choose a time to continue'
              : 'Administrative request — no appointment time needed'}
          </p>
          <p className="mt-2 text-xs text-muted">{PATIENT_SEES.approved} Reminder emails go out the day before and 1 hour before.</p>
        </div>
        {err && <Alert title="Not approved">{err}</Alert>}
      </div>
    </Modal>
  )
}

function StatusDialog({
  request,
  status,
  onClose,
  onDone,
}: {
  request: StaffRequest
  status: RequestStatus
  onClose: () => void
  onDone: (msg: string) => void
}) {
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const reopen = status === 'in_review' && (request.status === 'declined' || request.status === 'cancelled')

  async function confirm() {
    setSaving(true)
    setErr(null)
    try {
      await setRequestStatus(request.id, status, { message })
      const emailed = await notifyPatient(request.id)
      onDone(`Status changed to “${STAFF_STATUS_LABELS[status]}”. ${EMAIL_RESULT[emailed]}`)
    } catch (e) {
      setErr((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      title={reopen ? 'Reopen request' : CHANGE_TITLE[status]}
      description={`${request.patient_name} · ${request.reference_code}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Back</Button>
          <Button variant={status === 'declined' || status === 'cancelled' ? 'danger' : 'primary'} onClick={confirm} loading={saving}>
            {reopen ? 'Reopen' : CHANGE_TITLE[status]}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-2">{PATIENT_SEES[status]}</p>
        <Field label="Note to patient" htmlFor="status-note" optional hint="Included in the email and on their status page.">
          <textarea
            id="status-note"
            rows={3}
            maxLength={500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={status === 'declined' ? 'e.g. This service isn’t available that week. Please choose another date.' : ''}
            className={`${inputClasses} py-2.5`}
          />
        </Field>
        {err && <Alert title="Not saved">{err}</Alert>}
      </div>
    </Modal>
  )
}

function MessageDialog({ request, onClose, onDone }: { request: StaffRequest; onClose: () => void; onDone: (msg: string) => void }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function send() {
    setSaving(true)
    setErr(null)
    try {
      await sendPatientMessage(request.id, text)
      const emailed = await notifyPatient(request.id)
      onDone(`Message sent. ${EMAIL_RESULT[emailed]}`)
    } catch (e) {
      setErr((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      title="Message patient"
      description="Ask for clarification or share practical details."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={send} disabled={!text.trim()} loading={saving} icon={MessageSquareText}>
            Send message
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={`To ${request.patient_name}`} htmlFor="msg" hint={<span className="flex justify-between"><span>Shown on their status page and sent by email.</span><span className="tabular-nums">{text.length}/500</span></span>}>
          <textarea
            id="msg"
            rows={4}
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Could you confirm whether you’re registered with an HMO?"
            className={`${inputClasses} py-2.5`}
          />
        </Field>
        {err && <Alert title="Not sent">{err}</Alert>}
      </div>
    </Modal>
  )
}
