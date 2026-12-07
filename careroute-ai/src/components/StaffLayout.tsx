import { AnimatePresence, motion } from 'motion/react'
import { BarChart3, Inbox, LayoutGrid, LogOut, Menu, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { initials } from '../lib/format'
import { StaffDataProvider, useStaffData } from '../lib/staffData'
import { Logo } from './Logo'
import { Alert, Spinner } from './ui'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: 'open'
}

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Workspace',
    items: [
      { to: '/staff', label: 'Overview', icon: LayoutGrid, end: true },
      { to: '/staff/requests', label: 'Requests', icon: Inbox, badge: 'open' },
    ],
  },
  { group: 'Insights', items: [{ to: '/staff/reports', label: 'Reports', icon: BarChart3 }] },
]

/** Layout + guard for /staff pages. Signed-out users go to the login page. */
export function StaffLayout() {
  const { loading, session, staff } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Spinner label="Checking your session…" />
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/staff/login" replace state={{ from: location.pathname }} />
  }

  if (!staff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md space-y-5">
          <Logo />
          <Alert tone="warn" title="This account isn’t on the clinic staff list">
            You’re signed in as {session.user.email}, but this account hasn’t been granted staff access. Ask your
            administrator to add your email to the staff list.
          </Alert>
          <SignOutLink />
        </div>
      </div>
    )
  }

  return (
    <StaffDataProvider>
      <Shell />
    </StaffDataProvider>
  )
}

function SignOutLink() {
  const { signOut } = useAuth()
  return (
    <button type="button" onClick={() => signOut()} className="text-sm font-medium text-brand-700 hover:underline">
      Sign out
    </button>
  )
}

function Shell() {
  const [drawer, setDrawer] = useState(false)
  const location = useLocation()

  // Close the mobile drawer on navigation.
  useEffect(() => {
    const t = setTimeout(() => setDrawer(false), 0)
    return () => clearTimeout(t)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen border-r border-line bg-surface lg:block">
        <Sidebar />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
        <Logo to="/staff" />
        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="-mr-2 rounded-lg p-2 text-ink-2 hover:bg-sunken"
          aria-label="Open navigation"
        >
          <Menu className="size-5" />
        </button>
      </header>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-ink/25"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[280px] border-r border-line bg-surface shadow-pop"
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -24, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="absolute top-3 right-3 rounded-lg p-2 text-muted hover:bg-sunken"
                aria-label="Close navigation"
              >
                <X className="size-5" />
              </button>
              <Sidebar />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="min-w-0">
        <Outlet />
      </main>
    </div>
  )
}

function Sidebar() {
  const { staff, session, signOut } = useAuth()
  const { openCount } = useStaffData()
  const name = staff?.display_name || session?.user.email || 'Staff'

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center px-5 lg:h-16">
        <Logo to="/staff" />
      </div>

      <nav className="flex-1 space-y-6 px-3 pt-4" aria-label="Staff">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-[0.06em] text-muted uppercase">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors ${
                        isActive ? 'bg-brand-50 font-medium text-brand-800' : 'text-ink-2 hover:bg-sunken hover:text-ink'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-brand-700" aria-hidden />}
                        <item.icon className={`size-[18px] ${isActive ? 'text-brand-700' : 'text-muted group-hover:text-ink-2'}`} strokeWidth={1.75} />
                        <span className="flex-1">{item.label}</span>
                        {item.badge === 'open' && openCount > 0 && (
                          <span className="rounded-md bg-sunken px-1.5 text-xs font-medium text-ink-2 tabular-nums">{openCount}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">
            {initials(name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{name}</p>
            <p className="text-xs text-muted">Clinic staff</p>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="rounded-md p-1.5 text-muted transition hover:bg-sunken hover:text-ink"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <Link to="/" className="mt-1 block px-2 text-xs text-muted hover:text-ink-2">
          View patient site
        </Link>
      </div>
    </div>
  )
}
