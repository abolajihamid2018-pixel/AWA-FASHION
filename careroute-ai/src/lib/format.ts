import type { PreferredTime, RequestStatus } from './api'

/** Dates and times are shown in Nigerian English format (e.g. Fri, 13 Nov 2026). */
export const LOCALE = 'en-NG'

/** Clinic shown throughout the app. */
export const CLINIC_NAME = 'CareRoute Clinic'

export function formatDate(iso: string | null): string {
  if (!iso) return 'No preference'
  // Date-only strings are parsed as local dates to avoid timezone shifts.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso)
  return d.toLocaleDateString(LOCALE, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })
}

/** "14:30" -> "2:30 PM" in the viewer's locale (clock time, no timezone shift). */
export function formatClock(hhmm: string | null): string | null {
  if (!hhmm) return null
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
}

export const TIME_LABELS: Record<PreferredTime, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  any: 'Any time',
}

/**
 * Patient-facing status copy. Only `approved` is ever presented as confirmed.
 */
export const STATUS_INFO: Record<
  RequestStatus,
  { label: string; description: string; tone: Tone }
> = {
  submitted: {
    label: 'Request received',
    description: 'Your request has been received and is waiting for clinic staff. It is not a confirmed appointment yet.',
    tone: 'info',
  },
  in_review: {
    label: 'Under review',
    description: 'A member of the clinic team is reviewing your request. It is not a confirmed appointment yet.',
    tone: 'warn',
  },
  approved: {
    label: 'Approved by the clinic',
    description: 'Clinic staff have approved your request. The clinic will contact you with any final details.',
    tone: 'ok',
  },
  declined: {
    label: 'Not approved',
    description: 'The clinic could not approve this request. Please contact the clinic or submit a new request.',
    tone: 'danger',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'This request has been cancelled.',
    tone: 'neutral',
  },
}

export type Tone = 'info' | 'warn' | 'ok' | 'danger' | 'neutral'

/** Quiet status colours: tinted surface, darker text, a small dot. */
export const TONE_CLASSES: Record<Tone, { badge: string; dot: string }> = {
  info: { badge: 'bg-info-bg text-info', dot: 'bg-info' },
  warn: { badge: 'bg-warn-bg text-warn', dot: 'bg-warn' },
  ok: { badge: 'bg-ok-bg text-ok', dot: 'bg-ok' },
  danger: { badge: 'bg-danger-bg text-danger', dot: 'bg-danger' },
  neutral: { badge: 'bg-sunken text-ink-2', dot: 'bg-muted' },
}

export function todayISO(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Staff-facing status labels (shorter than the patient copy). */
export const STAFF_STATUS_LABELS: Record<RequestStatus, string> = {
  submitted: 'New',
  in_review: 'In review',
  approved: 'Approved',
  declined: 'Declined',
  cancelled: 'Cancelled',
}

/** Button labels for moving a request *to* a status. */
export const STATUS_ACTION_LABELS: Record<RequestStatus, string> = {
  submitted: 'Mark as new',
  in_review: 'Mark in review',
  approved: 'Approve',
  declined: 'Decline',
  cancelled: 'Cancel request',
}

/** "Today", "Yesterday", "3 days ago", or a date (for lists). */
export function formatRelative(iso: string): string {
  const then = new Date(iso)
  const mins = Math.round((Date.now() - then.getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} d ago`
  return then.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })
}

export function initials(nameOrEmail: string | null | undefined): string {
  const s = (nameOrEmail ?? '').split('@')[0].replace(/[._-]+/g, ' ').trim()
  const parts = s.split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase()
}
