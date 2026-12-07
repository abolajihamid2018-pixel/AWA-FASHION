import { BellRing, CalendarCheck, MessageSquare } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, ButtonLink, NotConfigured, PageFade, PageShell, Skeleton, StatusBadge } from '../components/ui'
import { getRequestStatus, type RequestStatusView } from '../lib/api'
import { CLINIC_NAME, STATUS_INFO, TIME_LABELS, TONE_CLASSES, formatClock, formatDate, formatDateTime } from '../lib/format'
import { isSupabaseConfigured } from '../lib/supabase'

type State =
  | { kind: 'loading' }
  | { kind: 'not_found' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; request: RequestStatusView }

export function StatusPage() {
  const { token = '' } = useParams()
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    getRequestStatus(token)
      .then((request) => !cancelled && setState(request ? { kind: 'ready', request } : { kind: 'not_found' }))
      .catch((e: Error) => !cancelled && setState({ kind: 'error', message: e.message }))
    return () => {
      cancelled = true
    }
  }, [token])

  if (!isSupabaseConfigured) {
    return (
      <PageShell width="sm" title="Request status">
        <NotConfigured />
      </PageShell>
    )
  }

  return (
    <PageFade>
      <PageShell width="sm" eyebrow={CLINIC_NAME} title="Your request">
        {state.kind === 'loading' && (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        )}
        {state.kind === 'error' && <Alert title="Something went wrong">{state.message}</Alert>}
        {state.kind === 'not_found' && (
          <>
            <Alert tone="warn" title="We couldn’t find this request">
              The link may be incomplete. Check that you copied the full status link from your email.
            </Alert>
            <div className="mt-6">
              <ButtonLink to="/services" variant="secondary">Browse services</ButtonLink>
            </div>
          </>
        )}
        {state.kind === 'ready' && <StatusView request={state.request} />}
      </PageShell>
    </PageFade>
  )
}

function StatusView({ request }: { request: RequestStatusView }) {
  const info = STATUS_INFO[request.status]
  const confirmed = request.status === 'approved' && request.appointment_time
  const history = [...request.history].reverse()

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-line bg-surface shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <p className="font-mono text-[15px] font-medium tracking-wide text-ink">{request.reference_code}</p>
          <StatusBadge status={request.status} />
        </div>
        <p className="px-5 py-4 text-[15px] leading-relaxed text-ink-2">{info.description}</p>

        {confirmed && (
          <div className="mx-5 mb-5 rounded-lg border border-ok/20 bg-ok-bg px-4 py-4">
            <p className="flex items-center gap-2 text-[13px] font-medium text-ok">
              <CalendarCheck className="size-4" /> Your appointment
            </p>
            <p className="mt-1.5 text-lg font-semibold text-ink">
              {formatDate(request.preferred_date)} · {formatClock(request.appointment_time)}
            </p>
            <p className="mt-2 flex items-center gap-2 text-[13px] text-ink-2">
              <BellRing className="size-3.5 text-muted" /> We’ll email you a reminder the day before and 1 hour before.
            </p>
          </div>
        )}

        <dl className="grid grid-cols-1 gap-px border-t border-line bg-line sm:grid-cols-3">
          {[
            { k: 'Service', v: request.service_name },
            { k: request.service_kind === 'appointment' ? 'Preferred date' : 'Contact date', v: formatDate(request.preferred_date) },
            { k: 'Time of day', v: TIME_LABELS[request.preferred_time] },
          ].map((d) => (
            <div key={d.k} className="bg-surface px-5 py-3.5">
              <dt className="text-[13px] text-muted">{d.k}</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink">{d.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-ink">Activity</h2>
        <ol className="mt-4">
          {history.map((h, i) => {
            const isMsg = h.type === 'staff_message'
            const tone = h.status ? STATUS_INFO[h.status].tone : 'neutral'
            return (
              <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
                {i < history.length - 1 && <span className="absolute top-6 bottom-0 left-[11px] w-px bg-line" aria-hidden />}
                <span className="relative flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
                  {isMsg ? (
                    <MessageSquare className="size-3 text-brand-700" />
                  ) : (
                    <span className={`size-2 rounded-full ${TONE_CLASSES[tone].dot}`} />
                  )}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm font-medium text-ink">
                    {isMsg ? 'Message from the clinic' : h.status ? STATUS_INFO[h.status].label : ''}
                  </p>
                  <p className="text-[13px] text-muted">{formatDateTime(h.at)}</p>
                  {h.message && (
                    <p className="mt-2 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-ink-2">
                      {h.message}
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <p className="text-[13px] text-muted">Refresh this page to see the latest status. Need help? Reply to any of our emails.</p>
    </div>
  )
}
