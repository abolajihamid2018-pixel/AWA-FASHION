import { Inbox, Search, Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import { Link, Outlet, useMatch, useSearchParams } from 'react-router-dom'
import { Alert, EmptyState, Skeleton, StaffStatusBadge, inputClasses } from '../../components/ui'
import { formatRelative } from '../../lib/format'
import { isOpen, useStaffData } from '../../lib/staffData'
import type { StaffRequest } from '../../lib/staffApi'

type Filter = 'open' | 'new' | 'review' | 'approved' | 'closed' | 'all'
const FILTERS: { key: Filter; label: string; test: (r: StaffRequest) => boolean }[] = [
  { key: 'open', label: 'Open', test: isOpen },
  { key: 'new', label: 'New', test: (r) => r.status === 'submitted' },
  { key: 'review', label: 'In review', test: (r) => r.status === 'in_review' },
  { key: 'approved', label: 'Approved', test: (r) => r.status === 'approved' },
  { key: 'closed', label: 'Closed', test: (r) => r.status === 'declined' || r.status === 'cancelled' },
  { key: 'all', label: 'All', test: () => true },
]

/** Split-view inbox: list on the left, the selected request (child route) on the right. */
export function StaffRequestsPage() {
  const match = useMatch('/staff/requests/:id')
  const selectedId = match?.params.id
  const [params, setParams] = useSearchParams()
  const filter = (FILTERS.find((f) => f.key === params.get('filter'))?.key ?? 'open') as Filter
  const query = params.get('q') ?? ''
  const { requests, error, isNew } = useStaffData()

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, (requests ?? []).filter(f.test).length])) as Record<Filter, number>,
    [requests],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const test = FILTERS.find((f) => f.key === filter)!.test
    return (requests ?? []).filter(
      (r) =>
        test(r) &&
        (!q || [r.patient_name, r.patient_email, r.reference_code, r.service?.name ?? ''].some((v) => v.toLowerCase().includes(q))),
    )
  }, [requests, filter, query])

  const search = params.toString() ? `?${params.toString()}` : ''

  return (
    <div className="lg:grid lg:h-screen lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[420px_minmax(0,1fr)]">
      {/* List */}
      <section className={`border-line bg-surface lg:flex lg:h-screen lg:flex-col lg:border-r ${selectedId ? 'hidden lg:flex' : ''}`}>
        <div className="border-b border-line px-4 pt-5 pb-3 sm:px-5">
          <div className="flex items-baseline justify-between">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Requests</h1>
            <span className="text-xs text-muted tabular-nums">{visible.length} shown</span>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setParam('q', e.target.value)}
              placeholder="Search name, email or reference"
              aria-label="Search requests"
              className={`${inputClasses} h-9 pl-9 text-sm`}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1" role="tablist" aria-label="Filter requests">
            {FILTERS.map((f) => {
              const active = f.key === filter
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setParam('filter', f.key === 'open' ? '' : f.key)}
                  className={`h-7 shrink-0 rounded-md px-2 text-[13px] transition-colors ${
                    active ? 'bg-ink font-medium text-white' : 'text-ink-2 hover:bg-sunken'
                  }`}
                >
                  {f.label}
                  <span className={`ml-1.5 tabular-nums ${active ? 'text-white/60' : 'text-muted'}`}>{counts[f.key]}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="lg:flex-1 lg:overflow-y-auto">
          {error && <div className="p-4"><Alert title="Couldn’t load requests">{error}</Alert></div>}
          {!requests && !error && (
            <div className="divide-y divide-line">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="space-y-2 px-5 py-4">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-52" />
                </div>
              ))}
            </div>
          )}
          {requests && visible.length === 0 && (
            <EmptyState icon={Inbox} title={query ? 'No matching requests' : filter === 'open' ? 'You’re all caught up' : 'Nothing here'}>
              {query ? 'Try a different name, email or reference.' : filter === 'open' ? 'New patient requests will appear here.' : 'No requests have this status yet.'}
            </EmptyState>
          )}
          <ul className="divide-y divide-line">
            {visible.map((r) => {
              const active = r.id === selectedId
              return (
                <li key={r.id}>
                  <Link
                    to={`/staff/requests/${r.id}${search}`}
                    aria-current={active ? 'page' : undefined}
                    className={`relative block px-4 py-3.5 transition-colors sm:px-5 ${active ? 'bg-brand-50' : 'hover:bg-canvas'}`}
                  >
                    {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-brand-700" aria-hidden />}
                    <div className="flex items-center gap-2">
                      {isNew(r) && <span className="size-1.5 shrink-0 rounded-full bg-brand-600" title="New since your last visit" />}
                      <p className={`min-w-0 flex-1 truncate text-sm ${isNew(r) ? 'font-semibold' : 'font-medium'} text-ink`}>{r.patient_name}</p>
                      <span className="shrink-0 text-xs text-muted">{formatRelative(r.created_at)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{r.service?.name}</p>
                      {r.ai_needs_review && isOpen(r) && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-warn" title="Flagged for review">
                          <Sparkles className="size-3" aria-hidden /> Review
                        </span>
                      )}
                      <StaffStatusBadge status={r.status} />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* Detail */}
      <section className={`min-w-0 lg:h-screen lg:overflow-y-auto ${selectedId ? '' : 'hidden lg:block'}`}>
        <Outlet />
      </section>
    </div>
  )
}

export function StaffRequestsEmpty() {
  return (
    <div className="flex h-full min-h-[60vh] items-center justify-center">
      <EmptyState icon={Inbox} title="Select a request">
        Choose a request from the list to see the details, summary and actions.
      </EmptyState>
    </div>
  )
}
