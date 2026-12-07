import type { ReactNode } from 'react'
import { PageFade } from './ui'

/** Standard staff page frame: title row + content, consistent widths and spacing. */
export function StaffPage({
  title,
  description,
  actions,
  children,
  wide = false,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  wide?: boolean
}) {
  return (
    <PageFade>
      <div className={`mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${wide ? 'max-w-[1400px]' : 'max-w-6xl'}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.02em] text-ink">{title}</h1>
            {description && <div className="mt-1 text-sm text-muted">{description}</div>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </PageFade>
  )
}

/** A titled section on a surface, with optional header action. */
export function Panel({
  title,
  action,
  children,
  flush = false,
  className = '',
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  flush?: boolean
  className?: string
}) {
  return (
    <section className={`overflow-hidden rounded-xl border border-line bg-surface shadow-xs ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      <div className={flush ? '' : 'p-4 sm:p-5'}>{children}</div>
    </section>
  )
}
