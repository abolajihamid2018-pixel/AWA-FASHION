import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listRequests, type StaffRequest } from './staffApi'

const REFRESH_MS = 30_000
const SEEN_KEY = 'careroute.staff.lastSeen'

interface StaffData {
  requests: StaffRequest[] | null
  error: string | null
  lastLoaded: Date | null
  refreshing: boolean
  reload: () => Promise<void>
  /** Requests that arrived since this staff member's previous visit (captured once per visit). */
  isNew: (r: StaffRequest) => boolean
  newCount: number
  openCount: number
}

const Ctx = createContext<StaffData | null>(null)

function readLastSeen(): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY)) || 0
  } catch {
    return 0
  }
}

/** Live request list shared by the sidebar, Overview and Requests inbox. */
export function StaffDataProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<StaffRequest[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [lastSeen] = useState(readLastSeen)

  const reload = useCallback(async () => {
    setRefreshing(true)
    try {
      setRequests(await listRequests())
      setError(null)
      setLastLoaded(new Date())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const first = setTimeout(reload, 0)
    const id = setInterval(reload, REFRESH_MS)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [reload])

  // Remember this visit so the next one can highlight newer requests.
  useEffect(() => {
    if (!requests) return
    try {
      localStorage.setItem(SEEN_KEY, String(Date.now()))
    } catch {
      /* storage unavailable */
    }
  }, [requests])

  const value = useMemo<StaffData>(() => {
    const isNew = (r: StaffRequest) => r.status === 'submitted' && Date.parse(r.created_at) > lastSeen
    const list = requests ?? []
    return {
      requests,
      error,
      lastLoaded,
      refreshing,
      reload,
      isNew,
      newCount: list.filter(isNew).length,
      openCount: list.filter((r) => r.status === 'submitted' || r.status === 'in_review').length,
    }
  }, [requests, error, lastLoaded, refreshing, reload, lastSeen])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStaffData(): StaffData {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStaffData must be used inside <StaffDataProvider>')
  return v
}

export const isOpen = (r: StaffRequest) => r.status === 'submitted' || r.status === 'in_review'
