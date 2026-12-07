import { Link } from 'react-router-dom'

/** CareRoute mark: a route between two points, on a solid green tile. */
export function LogoMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#174A3B" />
      <path d="M9 21.5c3 0 4-11 7-11s4 11 7 11" fill="none" stroke="#F8F8F4" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="9" cy="21.5" r="2.1" fill="#F8F8F4" />
      <circle cx="23" cy="21.5" r="2.1" fill="#9FD3B8" />
    </svg>
  )
}

export function Logo({ to = '/', className = '', tone = 'dark' }: { to?: string; className?: string; tone?: 'dark' | 'light' }) {
  return (
    <Link to={to} className={`flex items-center gap-2.5 ${className}`} aria-label="CareRoute home">
      <LogoMark />
      <span className={`text-[15px] font-semibold tracking-[-0.01em] ${tone === 'light' ? 'text-white' : 'text-ink'}`}>
        CareRoute <span className={tone === 'light' ? 'text-white/60' : 'text-muted'}>AI</span>
      </span>
    </Link>
  )
}
