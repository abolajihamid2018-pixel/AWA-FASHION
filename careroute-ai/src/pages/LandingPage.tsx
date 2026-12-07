import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  ClipboardList,
  FileBarChart,
  Lock,
  MailCheck,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { ButtonLink } from '../components/ui'
import { CLINIC_NAME } from '../lib/format'

const rise = {
  initial: { opacity: 0, y: 10 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] as const },
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-medium text-brand-700">{children}</p>
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-20 lg:pb-28">
      <motion.div {...rise}>
        <p className="inline-flex items-center gap-2 text-[13px] font-medium text-brand-700">
          <span className="size-1.5 rounded-full bg-brand-600" aria-hidden />
          A digital front desk for clinics in Nigeria
        </p>
        <h1 className="mt-5 text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] text-ink sm:text-[54px]">
          The calm front desk for busy clinics.
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-2">
          Patients request an appointment in a minute and always know where they stand. Your team gets every request in
          one organised place, ready to review and confirm.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to="/services" size="lg" icon={ArrowRight}>
            Request an appointment
          </ButtonLink>
          <a
            href="#how-it-works"
            className="inline-flex h-12 items-center justify-center rounded-lg px-5 text-[15px] font-medium text-ink-2 transition hover:bg-sunken hover:text-ink"
          >
            See how it works
          </a>
        </div>
        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted">
          <li className="flex items-center gap-1.5"><UserCheck className="size-4" /> No account needed</li>
          <li className="flex items-center gap-1.5"><MailCheck className="size-4" /> Updates by email</li>
          <li className="flex items-center gap-1.5"><Lock className="size-4" /> Private by default</li>
        </ul>
      </motion.div>

      <motion.div {...rise} transition={{ ...rise.transition, delay: 0.08 }}>
        <ProductPreview />
      </motion.div>
    </section>
  )
}

/** A static, honest illustration of the staff workspace (example data, labelled). */
function ProductPreview() {
  const rows = [
    { name: 'Amara O.', service: 'General appointment', time: '9 min ago', status: 'New', tone: 'bg-info' },
    { name: 'Daniel M.', service: 'Vaccination', time: '1 h ago', status: 'Approved', tone: 'bg-ok' },
    { name: 'Grace L.', service: 'Medical records', time: '3 h ago', status: 'In review', tone: 'bg-warn' },
  ]
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-sm font-semibold text-ink">Requests</p>
          <span className="rounded-md bg-sunken px-2 py-0.5 text-[11px] text-muted">Example</span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((r, i) => (
            <li key={r.name} className={`flex items-center gap-3 px-5 py-3 ${i === 0 ? 'bg-brand-50' : ''}`}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{r.name}</p>
                <p className="text-xs text-muted">{r.service}</p>
              </div>
              <span className="text-xs text-muted">{r.time}</span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-sunken px-2 py-0.5 text-xs text-ink-2">
                <span className={`size-1.5 rounded-full ${r.tone}`} />
                {r.status}
              </span>
            </li>
          ))}
        </ul>
        <div className="border-t border-line bg-canvas px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink">Administrative summary</p>
            <p className="text-[11px] text-muted">AI-assisted</p>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            Patient requests a general appointment on a weekday afternoon, after 2 pm.
          </p>
          <div className="mt-3 flex gap-2">
            <span className="rounded-lg bg-brand-800 px-3 py-1.5 text-xs font-medium text-white">Approve</span>
            <span className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-2">Message patient</span>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2.5 shadow-sm sm:flex">
        <CalendarCheck className="size-4 text-ok" />
        <p className="text-xs text-ink-2">
          <span className="font-medium text-ink">Confirmed</span> · Fri 13 Nov, 10:30
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ how it works */

function HowItWorks() {
  const steps = [
    { n: '01', title: 'Choose a service', body: 'See what the clinic offers and pick what you need — an appointment, records or a billing question.' },
    { n: '02', title: 'Send a short request', body: 'Your name, email, a preferred date and an optional note. It takes about a minute.' },
    { n: '03', title: 'Hear back, clearly', body: 'Staff review and confirm a time. You get an email and a private page to follow your request.' },
  ]
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <motion.div {...rise} className="max-w-xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-2 text-[30px] leading-tight font-semibold tracking-[-0.025em] text-ink sm:text-[36px]">
            From “I need to see someone” to a confirmed time.
          </h2>
        </motion.div>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((s, i) => (
            <motion.li key={s.n} {...rise} transition={{ ...rise.transition, delay: i * 0.06 }} className="border-t border-ink/80 pt-5">
              <p className="font-mono text-[13px] text-muted">{s.n}</p>
              <h3 className="mt-3 text-lg font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.body}</p>
            </motion.li>
          ))}
        </ol>
        <p className="mt-12 text-sm text-muted">A request is not a confirmed booking — appointments are confirmed by clinic staff.</p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ for clinics */

function ForClinics() {
  const items = [
    { icon: ClipboardList, title: 'One organised queue', body: 'Every request in one place, with status, search and the patient’s own words.' },
    { icon: FileBarChart, title: 'A short summary for each request', body: 'Long notes are condensed into a line, with a suggested service. Unclear requests are flagged for a person.' },
    { icon: CalendarCheck, title: 'Confirm with a time', body: 'Approve, choose the time and add a note. Nothing is confirmed until your team says so.' },
    { icon: BellRing, title: 'Patients stay informed', body: 'Automatic emails on every update, plus reminders the day before and an hour before.' },
    { icon: ShieldCheck, title: 'Private by default', body: 'Each patient only sees their own request. Only approved staff can open the queue.' },
  ]
  return (
    <section id="for-clinics" className="scroll-mt-20">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-24">
        <motion.div {...rise} className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>For clinic teams</Eyebrow>
          <h2 className="mt-2 text-[30px] leading-tight font-semibold tracking-[-0.025em] text-ink sm:text-[36px]">
            Built for the 8 a.m. rush.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-2">
            CareRoute gives receptionists and nurses a calm workspace: what’s new, what needs a closer look, and what’s
            confirmed for today — at a glance.
          </p>
        </motion.div>
        <ul className="divide-y divide-line border-y border-line">
          {items.map((it, i) => (
            <motion.li key={it.title} {...rise} transition={{ ...rise.transition, delay: i * 0.04 }} className="flex gap-4 py-5">
              <it.icon className="mt-0.5 size-5 shrink-0 text-brand-700" strokeWidth={1.75} />
              <div>
                <h3 className="text-[15px] font-semibold text-ink">{it.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{it.body}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ principles */

function Principles() {
  const p = [
    { title: 'People decide', body: 'A request is never treated as a confirmed appointment until a staff member approves it.' },
    { title: 'Administrative only', body: 'The assistant summarises and organises. It never diagnoses, assesses symptoms or recommends treatment.' },
    { title: 'Nothing gets lost', body: 'Every request is saved first. If a summary or email fails, the request is still there for staff.' },
  ]
  return (
    <section className="border-y border-line bg-sunken/60">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          {p.map((x) => (
            <motion.div key={x.title} {...rise}>
              <h3 className="text-[15px] font-semibold text-ink">{x.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{x.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ CTA */

function CallToAction() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <motion.div {...rise} className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand-800 px-6 py-10 sm:px-10 md:flex-row md:items-center">
        <div>
          <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-white">Need something from {CLINIC_NAME}?</h2>
          <p className="mt-2 text-[15px] text-white/75">Send a request now and follow it online.</p>
        </div>
        <a
          href="/services"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-canvas px-5 text-[15px] font-medium text-brand-900 transition hover:bg-white"
        >
          Request an appointment <ArrowRight className="size-4" />
        </a>
      </motion.div>
    </section>
  )
}

export function LandingPage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <ForClinics />
      <Principles />
      <CallToAction />
    </>
  )
}
