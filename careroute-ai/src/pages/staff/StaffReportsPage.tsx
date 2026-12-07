import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronRight, Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Panel, StaffPage } from '../../components/StaffPage'
import { Alert, Button, Skeleton, StaffStatusBadge, inputClasses } from '../../components/ui'
import { STAFF_STATUS_LABELS, formatClock, formatDate, formatDateTime } from '../../lib/format'
import {
  listAllStatusEvents,
  listRequests,
  listStaff,
  type ReportEvent,
  type RequestStatus,
  type StaffMember,
  type StaffRequest,
} from '../../lib/staffApi'

type Range = 'today' | '7' | '30' | 'all'
const RANGES: { key: Range; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7', label: 'Last 7 days' },
  { key: '30', label: 'Last 30 days' },
  { key: 'all', label: 'All time' },
]

const GROUPS: { key: string; label: string; statuses: RequestStatus[] }[] = [
  { key: 'new', label: 'New', statuses: ['submitted'] },
  { key: 'review', label: 'In review', statuses: ['in_review'] },
  { key: 'approved', label: 'Approved', statuses: ['approved'] },
  { key: 'closed', label: 'Declined / cancelled', statuses: ['declined', 'cancelled'] },
]

function rangeStart(range: Range): number {
  if (range === 'all') return 0
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  if (range !== 'today') d.setDate(d.getDate() - (Number(range) - 1))
  return d.getTime()
}

function formatDuration(ms: number): string {
  const mins = Math.round(ms / 60000)
  if (mins < 60) return `${mins} min`
  const hours = mins / 60
  if (hours < 48) return `${hours.toFixed(1)} h`
  return `${(hours / 24).toFixed(1)} days`
}

function csvCell(value: string): string {
  // Neutralise spreadsheet formulas (CSV injection): a cell starting with = + - @ is treated as text.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function StaffReportsPage() {
  const [requests, setRequests] = useState<StaffRequest[] | null>(null)
  const [events, setEvents] = useState<ReportEvent[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [error, setError] = useState<string | null>(null)
  const [range, setRange] = useState<Range>('30')
  const [staffFilter, setStaffFilter] = useState<string>('all')

  useEffect(() => {
    let cancelled = false
    Promise.all([listRequests(), listAllStatusEvents(), listStaff()])
      .then(([r, e, s]) => {
        if (cancelled) return
        setRequests(r)
        setEvents(e)
        setStaff(s)
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [])

  const staffName = (uid: string | null) => {
    if (!uid) return 'Clinic staff'
    const s = staff.find((m) => m.user_id === uid)
    return s?.display_name || s?.email || 'Staff member'
  }

  const report = useMemo(() => {
    if (!requests) return null
    const from = rangeStart(range)
    const inRange = requests.filter((r) => Date.parse(r.created_at) >= from)

    // Latest status change per request = who "handled" it most recently.
    const byRequest = new Map<string, ReportEvent[]>()
    for (const e of events) {
      const list = byRequest.get(e.request_id) ?? []
      list.push(e)
      byRequest.set(e.request_id, list)
    }
    const handledBy = (r: StaffRequest) => {
      const changes = (byRequest.get(r.id) ?? []).filter((e) => e.event_type === 'status_changed')
      return changes.length ? changes[changes.length - 1].actor_user_id : null
    }

    const visible = staffFilter === 'all' ? inRange : inRange.filter((r) => handledBy(r) === staffFilter)

    const counts = Object.fromEntries(GROUPS.map((g) => [g.key, visible.filter((r) => g.statuses.includes(r.status)).length]))
    const flagged = visible.filter((r) => r.ai_needs_review).length

    // Per staff member: actions taken in the selected period.
    const perStaff = new Map<string, { approved: number; declined: number; review: number; cancelled: number; messages: number }>()
    for (const e of events) {
      if (Date.parse(e.created_at) < from || !e.actor_user_id) continue
      if (staffFilter !== 'all' && e.actor_user_id !== staffFilter) continue
      const row = perStaff.get(e.actor_user_id) ?? { approved: 0, declined: 0, review: 0, cancelled: 0, messages: 0 }
      if (e.event_type === 'staff_message') row.messages++
      else if (e.to_status === 'approved') row.approved++
      else if (e.to_status === 'declined') row.declined++
      else if (e.to_status === 'in_review') row.review++
      else if (e.to_status === 'cancelled') row.cancelled++
      perStaff.set(e.actor_user_id, row)
    }

    const perService = new Map<string, number>()
    for (const r of visible) perService.set(r.service?.name ?? 'Unknown', (perService.get(r.service?.name ?? 'Unknown') ?? 0) + 1)

    // Average time from submission to the first staff action.
    const waits: number[] = []
    for (const r of visible) {
      const first = (byRequest.get(r.id) ?? []).find((e) => e.event_type === 'status_changed' || e.event_type === 'staff_message')
      if (first) waits.push(Date.parse(first.created_at) - Date.parse(r.created_at))
    }
    const avgWait = waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null

    return { visible, counts, flagged, perStaff, perService, avgWait, handledBy }
  }, [requests, events, range, staffFilter])

  function downloadCsv() {
    if (!report) return
    const header = ['Reference', 'Patient', 'Email', 'Service', 'Status', 'Preferred date', 'Appointment time', 'Handled by', 'AI flagged', 'Received']
    const rows = report.visible.map((r) => [
      r.reference_code,
      r.patient_name,
      r.patient_email,
      r.service?.name ?? '',
      STAFF_STATUS_LABELS[r.status],
      r.preferred_date ?? '',
      r.appointment_time?.slice(0, 5) ?? '',
      r.status === 'submitted' ? '' : staffName(report.handledBy(r)),
      r.ai_needs_review ? 'Yes' : 'No',
      new Date(r.created_at).toISOString(),
    ])
    const csv = [header, ...rows].map((row) => row.map((v) => csvCell(String(v))).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `careroute-report-${range}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const selectCls = `${inputClasses.replace("w-full", "w-auto")} h-9 pr-8 text-sm`

  return (
    <StaffPage
      title="Reports"
      description="Requests received in the selected period, and what the team did with them."
      actions={
        <>
          <select aria-label="Time period" value={range} onChange={(e) => setRange(e.target.value as Range)} className={selectCls}>
            {RANGES.map((r) => (
              <option key={r.key} value={r.key}>{r.label}</option>
            ))}
          </select>
          <select aria-label="Staff member" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className={`${selectCls} max-w-[14rem]`}>
            <option value="all">All staff</option>
            {staff.map((s) => (
              <option key={s.user_id} value={s.user_id}>{s.display_name || s.email}</option>
            ))}
          </select>
          <Button variant="secondary" size="sm" icon={Download} onClick={downloadCsv} disabled={!report || report.visible.length === 0} className="h-9">
            Export CSV
          </Button>
        </>
      }
    >
      {error && <Alert title="Couldn’t load reports">{error}</Alert>}
      {!report && !error && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-2 bg-surface p-4"><Skeleton className="h-3 w-20" /><Skeleton className="h-7 w-10" /></div>
          ))}
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line shadow-xs sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="New" value={report.counts.new} dot="bg-info" />
            <Stat label="In review" value={report.counts.review} dot="bg-warn" />
            <Stat label="Approved" value={report.counts.approved} dot="bg-ok" />
            <Stat label="Declined / cancelled" value={report.counts.closed} dot="bg-muted" />
            <Stat label="Flagged for review" value={report.flagged} />
            <Stat label="Avg. first response" value={report.avgWait === null ? '—' : formatDuration(report.avgWait)} />
          </div>

          <Panel title="Requests by status" className="mt-6" flush>
            <div className="divide-y divide-line">
              {GROUPS.map((g) => {
                const rows = report.visible.filter((r) => g.statuses.includes(r.status))
                return (
                  <details key={g.key} className="group" open={g.key === 'new' && rows.length > 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas sm:px-5 [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center gap-2.5">
                        <ChevronRight className="size-4 text-muted transition-transform group-open:rotate-90" aria-hidden />
                        <span className="text-sm font-medium text-ink">{g.label}</span>
                      </span>
                      <span className="rounded-md bg-sunken px-1.5 text-xs font-medium text-ink-2 tabular-nums">{rows.length}</span>
                    </summary>
                    <div className="border-t border-line bg-canvas/50 px-4 sm:px-5">
                      {rows.length === 0 ? (
                        <p className="py-4 text-sm text-muted">Nothing here for this period.</p>
                      ) : (
                        <ul className="divide-y divide-line">
                          {rows.map((r) => (
                            <li
                              key={r.id}
                              className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm lg:grid lg:grid-cols-[6.5rem_minmax(0,1fr)_12rem_12rem_minmax(0,1fr)_9.5rem] lg:gap-x-4"
                            >
                              <Link to={`/staff/requests/${r.id}`} className="font-mono text-[13px] font-medium text-brand-700 hover:underline">{r.reference_code}</Link>
                              <span className="font-medium text-ink lg:truncate">{r.patient_name}</span>
                              <span className="basis-full text-ink-2 lg:basis-auto lg:truncate">{r.service?.name}</span>
                              <span className="text-ink-2">
                                {formatDate(r.preferred_date)}
                                {r.appointment_time && <span className="font-medium text-ok"> · {formatClock(r.appointment_time.slice(0, 5))}</span>}
                              </span>
                              <span className="text-muted lg:truncate">
                                {r.status === 'submitted' ? `Received ${formatDateTime(r.created_at)}` : `by ${staffName(report.handledBy(r))}`}
                              </span>
                              <span className="flex items-center gap-2 justify-self-start lg:justify-self-end">
                                {r.ai_needs_review && <span className="size-1.5 rounded-full bg-warn" title="Flagged for review" />}
                                <StaffStatusBadge status={r.status} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                )
              })}
            </div>
          </Panel>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="By staff member" flush>
              {report.perStaff.size === 0 ? (
                <p className="px-5 py-6 text-sm text-muted">No staff actions in this period.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[30rem] text-sm">
                    <thead className="text-left text-xs text-muted">
                      <tr className="border-b border-line">
                        <th className="py-2.5 pr-3 pl-5 font-medium">Staff</th>
                        <th className="px-3 py-2.5 text-right font-medium">Approved</th>
                        <th className="px-3 py-2.5 text-right font-medium">In review</th>
                        <th className="px-3 py-2.5 text-right font-medium">Declined</th>
                        <th className="px-3 py-2.5 text-right font-medium">Cancelled</th>
                        <th className="py-2.5 pr-5 pl-3 text-right font-medium">Messages</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line text-ink-2 tabular-nums">
                      {[...report.perStaff.entries()].map(([uid, s]) => (
                        <tr key={uid}>
                          <td className="max-w-[12rem] truncate py-2.5 pr-3 pl-5 font-medium text-ink">{staffName(uid)}</td>
                          <td className="px-3 py-2.5 text-right">{s.approved}</td>
                          <td className="px-3 py-2.5 text-right">{s.review}</td>
                          <td className="px-3 py-2.5 text-right">{s.declined}</td>
                          <td className="px-3 py-2.5 text-right">{s.cancelled}</td>
                          <td className="py-2.5 pr-5 pl-3 text-right">{s.messages}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <Panel title="By service">
              {report.perService.size === 0 ? (
                <p className="text-sm text-muted">No requests in this period.</p>
              ) : (
                <ul className="space-y-3">
                  {[...report.perService.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => {
                    const max = Math.max(...report.perService.values())
                    return (
                      <li key={name} className="text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="text-ink-2">{name}</span>
                          <span className="font-medium text-ink tabular-nums">{n}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-sunken">
                          <div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${(n / max) * 100}%` }} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          </div>
          <p className="mt-6 text-xs text-muted">
            “Handled by” is the staff member who made the latest status change. Average first response is the time from a
            request arriving to the first status change or message.
          </p>
        </>
      )}
    </StaffPage>
  )
}

function Stat({ label, value, dot }: { label: string; value: ReactNode; dot?: string }) {
  return (
    <div className="bg-surface px-4 py-4">
      <p className="flex items-center gap-1.5 text-[13px] text-muted">
        {dot && <span className={`size-1.5 rounded-full ${dot}`} aria-hidden />}
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">{value}</p>
    </div>
  )
}
