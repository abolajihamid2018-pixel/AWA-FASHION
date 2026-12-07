import { MotionConfig } from 'motion/react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Spinner } from './components/ui'
import { AuthProvider } from './lib/auth'
import { LandingPage } from './pages/LandingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RequestPage } from './pages/RequestPage'
import { ServicesPage } from './pages/ServicesPage'
import { StatusPage } from './pages/StatusPage'
import { SubmittedPage } from './pages/SubmittedPage'

// The staff workspace is loaded on demand so patients never download it.
const StaffLayout = lazy(() => import('./components/StaffLayout').then((m) => ({ default: m.StaffLayout })))
const StaffLoginPage = lazy(() => import('./pages/staff/StaffLoginPage').then((m) => ({ default: m.StaffLoginPage })))
const StaffOverviewPage = lazy(() => import('./pages/staff/StaffOverviewPage').then((m) => ({ default: m.StaffOverviewPage })))
const StaffRequestsPage = lazy(() => import('./pages/staff/StaffRequestsPage').then((m) => ({ default: m.StaffRequestsPage })))
const StaffRequestsEmpty = lazy(() => import('./pages/staff/StaffRequestsPage').then((m) => ({ default: m.StaffRequestsEmpty })))
const StaffRequestDetail = lazy(() => import('./pages/staff/StaffRequestDetail').then((m) => ({ default: m.StaffRequestDetail })))
const StaffReportsPage = lazy(() => import('./pages/staff/StaffReportsPage').then((m) => ({ default: m.StaffReportsPage })))

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <Spinner />
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <AuthProvider>
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="request/submitted" element={<SubmittedPage />} />
          <Route path="request/:slug" element={<RequestPage />} />
          <Route path="status/:token" element={<StatusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="staff/login" element={<StaffLoginPage />} />
        <Route path="staff" element={<StaffLayout />}>
          <Route index element={<StaffOverviewPage />} />
          <Route path="requests" element={<StaffRequestsPage />}>
            <Route index element={<StaffRequestsEmpty />} />
            <Route path=":id" element={<StaffRequestDetail />} />
          </Route>
          <Route path="reports" element={<StaffReportsPage />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
    </AuthProvider>
    </MotionConfig>
  )
}
