import { ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, NotConfigured, PageFade, PageShell, Skeleton } from '../components/ui'
import { fetchServices, type Service } from '../lib/api'
import { CLINIC_NAME } from '../lib/format'
import { serviceIcon } from '../lib/serviceIcons'
import { isSupabaseConfigured } from '../lib/supabase'

type State = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; services: Service[] }

export function ServicesPage() {
  const [state, setState] = useState<State>(isSupabaseConfigured ? { kind: 'loading' } : { kind: 'ready', services: [] })

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    fetchServices()
      .then((services) => !cancelled && setState({ kind: 'ready', services }))
      .catch((e: Error) => !cancelled && setState({ kind: 'error', message: e.message }))
    return () => {
      cancelled = true
    }
  }, [])

  const groups =
    state.kind === 'ready'
      ? [
          { title: 'Appointments', note: 'Choose a preferred date; staff confirm the time.', items: state.services.filter((s) => s.kind === 'appointment') },
          { title: 'Administrative requests', note: 'Records, billing and insurance questions.', items: state.services.filter((s) => s.kind === 'administrative') },
        ].filter((g) => g.items.length > 0)
      : []

  return (
    <PageFade>
      <PageShell eyebrow={CLINIC_NAME} title="How can we help?" intro="Choose the service that best matches your request.">
        {!isSupabaseConfigured && <NotConfigured />}
        {state.kind === 'error' && <Alert title="Couldn’t load services">{state.message}</Alert>}
        {state.kind === 'loading' && (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-64" />
                </div>
              </div>
            ))}
          </div>
        )}
        {state.kind === 'ready' && isSupabaseConfigured && state.services.length === 0 && (
          <p className="text-ink-2">No services are available right now.</p>
        )}

        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.title}>
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <h2 className="text-sm font-semibold text-ink">{g.title}</h2>
                <p className="hidden text-[13px] text-muted sm:block">{g.note}</p>
              </div>
              <ul className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
                {g.items.map((s) => {
                  const Icon = serviceIcon(s.slug)
                  return (
                    <li key={s.id} className="border-b border-line last:border-0">
                      <Link
                        to={`/request/${s.slug}`}
                        className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-canvas focus-visible:bg-canvas sm:px-5"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                          <Icon className="size-5" strokeWidth={1.75} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-medium text-ink">{s.name}</span>
                          <span className="mt-0.5 block text-sm leading-snug text-muted">{s.description}</span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-line-strong transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      </PageShell>
    </PageFade>
  )
}
