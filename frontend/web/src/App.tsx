import { AuthFlow } from './features/auth'
import { LandingPage } from './features/landing'
import { OwnerApp } from './features/platform-owner/OwnerApp'
import { OwnerRouteGuard } from './features/platform-owner/components/OwnerRouteGuard/OwnerRouteGuard'
import { applyOwnerTheme, readOwnerTheme } from './features/platform-owner/owner-theme'
import { GlobalLoading } from './shared/components/GlobalLoading/GlobalLoading'
import { Toaster } from './styles/components/Toaster'

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  const isOwnerPath = pathname === '/owner' || pathname.startsWith('/owner/')

  if (isOwnerPath) applyOwnerTheme(readOwnerTheme())

  const page = isOwnerPath ? (
    <OwnerRouteGuard>
      {(profile) => <OwnerApp pathname={pathname} profile={profile} />}
    </OwnerRouteGuard>
  ) : pathname === '/login' ? (
    <AuthFlow />
  ) : (
    <LandingPage />
  )

  return (
    <>
      {page}
      <GlobalLoading />
      <Toaster />
    </>
  )
}

export default App
