import { CalendarClock, ClipboardList, FileText, HeartPulse, Receipt, ShieldCheck, Stethoscope, Syringe, type LucideIcon } from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  'general-appointment': Stethoscope,
  'follow-up': CalendarClock,
  vaccination: Syringe,
  'annual-checkup': HeartPulse,
  'medical-records': FileText,
  'billing-insurance': Receipt,
  'hmo-insurance': ShieldCheck,
}

export function serviceIcon(slug: string): LucideIcon {
  return ICONS[slug] ?? ClipboardList
}
