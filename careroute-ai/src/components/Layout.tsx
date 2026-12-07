import { AnimatePresence, motion } from 'motion/react'
import { Menu, Phone, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CLINIC_NAME } from '../lib/format'
import { Logo } from './Logo'
import { ButtonLink } from './ui'

const NAV = [
  { to: '/services', label: 'Services' },
  { to: '/#how-it-works', label: 'How it works', hash: true },
  { to: '/#for-clinics', label: 'For clinics', hash: true },
]

/** Scroll to top on route change, or to the #section when a hash is present. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

const YEAR = new Date().getFullYear()

export function Layout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    const t = setTimeout(() => setOpen(false), 0)
    return () => clearTimeout(t)
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollManager />
      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((l) =>
              l.hash ? (
                <a key={l.to} href={l.to} className="rounded-lg px-3 py-2 text-sm text-ink-2 transition hover:bg-sunken hover:text-ink">
                  {l.label}
                </a>
              ) : (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm transition hover:bg-sunken hover:text-ink ${isActive ? 'text-ink' : 'text-ink-2'}`
                  }
                >
                  {l.label}
                </NavLink>
              ),
            )}
          </nav>
          <div className="hidden md:block">
            <ButtonLink to="/services" size="sm">Request an appointment</ButtonLink>
          </div>
          <button
            type="button"
            className="-mr-2 rounded-lg p-2 text-ink-2 hover:bg-sunken md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-line bg-canvas md:hidden"
            >
              <div className="space-y-1 px-4 py-3">
                {NAV.map((l) =>
                  l.hash ? (
                    <a key={l.to} href={l.to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-[15px] text-ink hover:bg-sunken">
                      {l.label}
                    </a>
                  ) : (
                    <Link key={l.to} to={l.to} className="block rounded-lg px-3 py-2.5 text-[15px] text-ink hover:bg-sunken">
                      {l.label}
                    </Link>
                  ),
                )}
                <ButtonLink to="/services" className="mt-2 w-full">Request an appointment</ButtonLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-md">
              <Logo />
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Administrative requests for {CLINIC_NAME}. CareRoute does not provide medical advice, diagnosis or
                treatment, so please don’t include medical details in your request.
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-danger/15 bg-danger-bg px-4 py-3 md:max-w-xs">
              <Phone className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
              <p className="text-sm text-danger">
                <span className="font-medium">In an emergency</span>, call <a href="tel:112" className="font-semibold underline">112</a> or go to the nearest hospital.
              </p>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-4 border-t border-line pt-6 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>© {YEAR} CareRoute AI · A product showcase — requests made here are not sent to a real clinic.</p>
            <div className="flex gap-5">
              <Link to="/services" className="hover:text-ink">Services</Link>
              <a href="/#how-it-works" className="hover:text-ink">How it works</a>
              <Link to="/staff/login" className="hover:text-ink">Staff sign-in</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
