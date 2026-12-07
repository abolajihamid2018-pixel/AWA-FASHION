import { AlertCircle, ArrowRight, Bell, CalendarDays, CheckCircle2, ChevronRight, Inbox, RefreshCw } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Panel, StaffPage } from '../../components/StaffPage'
import { Alert, Button, EmptyState, Skeleton, StaffStatusBadge } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { LOCALE, formatClock, formatDate, formatRelative, todayISO } from '../../lib/format'
import { isOpen, useStaffData } from '../../lib/staffData'
import type { StaffRequest } from '../../lib/staffApi'

function greeting(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const byTime = (a: StaffRequest, b: StaffRequest) =>
  `${a.preferred_date}${a.appointment_time}`.localeCompare(`${b.preferred_date}${b.appointment_time}`)

export function StaffOverviewPage() {
  const { staff, session } = useAuth()
  const { requests, error, lastLoaded, refreshing, reload, newCount } = useStaffData()
  const firstName = (staff?.display_name || session?.user.email?.split('@')[0] || '').split(/[\s.]/)[0]

  const data = useMemo(() => {
    if (!requests) return null
    const today = todayISO()
    const inAWeek = todayISO(7)
    const weekAgo = Date.now() - 7 * 864e5
    const confirmed = requests.filter((r) => r.status === 'approved' && r.appointment_time && r.preferred_date)
    const open = requests.filter(isOpen)
    const flagged = open.filter((r) => r.ai_needs_review)
    const waitingLong = open.filter((r) => r.status === 'submitted' && !r.ai_needs_review && Date.now() - Date.parse(r.created_at) > 864e5)
    return {
      total: requests.length,
      lastWeek: requests.filter((r) => Date.parse(r.created_at) > weekAgo).length,
      open,
      newOnes: open.filter((r) => r.status === 'submitted').length,
      inReview: open.filter((r) => r.status === 'in_review').length,
      upcomingConfirmed: confirmed.filter((r) => r.preferred_date! >= today).length,
      todays: confirmed.filter((r) => r.preferred_date === today).sort(byTime),
      upcoming: confirmed.filter((r) => r.preferred_date! > today && r.preferred_date! <= inAWeek).sort(byTime),
      flagged,
      waitingLong,
      recent: requests.slice(0, 8),
    }
  }, [requests])

  const dateLine = new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <StaffPage
      title="Overview"
      description={
        <>
          {greeting()}
          {firstName ? `, ${firstName}` : ''}. <span className="text-muted">{dateLine}</span>
        </>
      }
      actions={
        <>
          <span className="hidden text-xs text-muted sm:inline">
            {lastLoaded ? `Updated ${lastLoaded.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })}` : ''}
          </span>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={reload} loading={refreshing} aria-label="Refresh">
            Refresh
          </Button>
          <Link
            to="/staff/requests?filter=new"
            className="relative inline-flex size-8 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-2 shadow-xs transition hover:bg-sunken"
            aria-label={newCount ? `${newCount} new requests` : 'No new requests'}
            title={newCount ? `${newCount} new since your last visit` : 'No new requests'}
          >
            <Bell className="size-4" />
            {newCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-semibold text-white">
                {newCount}
              </span>
            )}
          </Link>
        </>
      }
    >
      {error && <div className="mb-4"><Alert title="Couldn’t load requests">{error}</Alert></div>}

      {/* Metrics: one surface, thin dividers */}
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface shadow-xs lg:grid-cols-4">
        <Metric label="Total requests" value={data?.total} sub={data && `${data.lastWeek} in the last 7 days`} />
        <Metric
          label="Awaiting response"
          value={data?.open.length}
          sub={data && `${data.newOnes} new · ${data.inReview} in review`}
          dot={data && data.open.length > 0 ? 'bg-warn' : undefined}
        />
        <Metric label="Confirmed appointments" value={data?.upcomingConfirmed} sub={data && `${data.todays.length} today`} dot="bg-ok" />
        <Metric
          label="Needs review"
          value={data?.flagged.length}
          sub="Flagged for a closer look"
          dot={data && data.flagged.length > 0 ? 'bg-warn' : undefined}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Schedule */}
        <Panel
          title={
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4 text-muted" />
              Today’s schedule
            </span>
          }
          action={<span className="text-xs text-muted">{new Date().toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })}</span>}
          flush
        >
          {!data ? (
            <ListSkeleton rows={3} />
          ) : data.todays.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No appointments scheduled for today" compact>
              Approved appointments for today will appear here.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">{data.todays.map((r) => <ScheduleRow key={r.id} r={r} />)}</ul>
          )}
          {data && data.upcoming.length > 0 && (
            <>
              <p className="border-t border-line bg-canvas px-4 py-2 text-[11px] font-medium tracking-[0.06em] text-muted uppercase sm:px-5">
                Next 7 days
              </p>
              <ul className="divide-y divide-line">
                {data.upcoming.map((r) => (
                  <ScheduleRow key={r.id} r={r} showDate />
                ))}
              </ul>
            </>
          )}
        </Panel>

        {/* Attention required */}
        <Panel
          title={
            <span className="flex items-center gap-2">
              <AlertCircle className="size-4 text-muted" />
              Needs attention
            </span>
          }
          action={
            data && data.flagged.length + data.waitingLong.length > 0 ? (
              <span className="rounded-md bg-warn-bg px-1.5 text-xs font-medium text-warn tabular-nums">
                {data.flagged.length + data.waitingLong.length}
              </span>
            ) : undefined
          }
          flush
        >
          {!data ? (
            <ListSkeleton rows={2} />
          ) : data.flagged.length + data.waitingLong.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="You’re all caught up" compact>
              No requests need a closer look right now.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {data.flagged.map((r) => (
                <AttentionRow key={r.id} r={r} reason={r.ai_reason ?? 'Flagged for staff review'} />
              ))}
              {data.waitingLong.map((r) => (
                <AttentionRow key={r.id} r={r} reason={`Waiting for a first response since ${formatRelative(r.created_at)}`} />
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recent requests */}
      <div className="mt-6">
        <Panel
          title="Recent requests"
          action={
            <Link to="/staff/requests" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 hover:text-brand-800">
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
          flush
        >
          {!data ? (
            <ListSkeleton rows={4} />
          ) : data.recent.length === 0 ? (
            <EmptyState icon={Inbox} title="No requests yet" compact>
              New patient requests will appear here.
            </EmptyState>
          ) : (
            <>
              <table className="hidden w-full text-sm md:table">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="py-2.5 pr-4 pl-5 font-medium">Patient</th>
                    <th className="px-4 py-2.5 font-medium">Service</th>
                    <th className="px-4 py-2.5 font-medium">Received</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="py-2.5 pr-5 pl-4"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.recent.map((r) => (
                    <tr key={r.id} className="group transition-colors hover:bg-canvas">
                      <td className="py-3 pr-4 pl-5">
                        <Link to={`/staff/requests/${r.id}`} className="font-medium text-ink hover:text-brand-800">
                          {r.patient_name}
                        </Link>
                        <p className="font-mono text-xs text-muted">{r.reference_code}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-2">{r.service?.name}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-ink-2">{formatRelative(r.created_at)}</td>
                      <td className="px-4 py-3"><StaffStatusBadge status={r.status} /></td>
                      <td className="py-3 pr-5 pl-4 text-right">
                        <Link
                          to={`/staff/requests/${r.id}`}
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-muted transition group-hover:text-brand-700"
                        >
                          Open <ChevronRight className="size-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="divide-y divide-line md:hidden">
                {data.recent.map((r) => (
                  <li key={r.id}>
                    <Link to={`/staff/requests/${r.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-canvas">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{r.patient_name}</p>
                        <p className="truncate text-xs text-muted">
                          {r.service?.name} · {formatRelative(r.created_at)}
                        </p>
                      </div>
                      <StaffStatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>
    </StaffPage>
  )
}

function Metric({ label, value, sub, dot }: { label: string; value?: number; sub?: ReactNode; dot?: string }) {
  return (
    <div className="border-line px-4 py-4 not-last:border-r max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b sm:px-5">
      <p className="flex items-center gap-1.5 text-[13px] text-muted">
        {dot && <span className={`size-1.5 rounded-full ${dot}`} aria-hidden />}
        {label}
      </p>
      {value === undefined ? (
        <Skeleton className="mt-2 h-7 w-12" />
      ) : (
        <p className="mt-1 text-[28px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums">{value}</p>
      )}
      <p className="mt-2 text-xs text-muted">{sub ?? ' '}</p>
    </div>
  )
}

function ScheduleRow({ r, showDate = false }: { r: StaffRequest; showDate?: boolean }) {
  return (
    <li>
      <Link to={`/staff/requests/${r.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-canvas sm:px-5">
        <div className="w-[76px] shrink-0">
          <p className="font-mono text-sm font-medium text-ink tabular-nums">{formatClock(r.appointment_time!.slice(0, 5))}</p>
          {showDate && <p className="text-xs text-muted">{formatDate(r.preferred_date).replace(/, \d{4}$/, '').replace(/ \d{4}$/, '')}</p>}
        </div>
        <div className="min-w-0 flex-1 border-l-2 border-brand-200 pl-3">
          <p className="truncate text-sm font-medium text-ink">{r.patient_name}</p>
          <p className="truncate text-xs text-muted">{r.service?.name}</p>
        </div>
        <span className="hidden font-mono text-xs text-muted sm:inline">{r.reference_code}</span>
        <ChevronRight className="size-4 shrink-0 text-line-strong" />
      </Link>
    </li>
  )
}

function AttentionRow({ r, reason }: { r: StaffRequest; reason: string }) {
  return (
    <li>
      <Link to={`/staff/requests/${r.id}`} className="block px-4 py-3 transition-colors hover:bg-canvas sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-medium text-ink">{r.patient_name}</p>
          <span className="shrink-0 text-xs text-muted">{formatRelative(r.created_at)}</span>
        </div>
        <p className="mt-0.5 flex gap-1.5 text-xs leading-relaxed text-warn">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
          <span className="line-clamp-2">{reason}</span>
        </p>
      </Link>
    </li>
  )
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <Skeleton className="h-4 w-14" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}
