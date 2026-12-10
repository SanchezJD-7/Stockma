import { useEffect, useState } from 'react'
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined'
import { AuthFlow } from './features/auth'
import { useAuthStore } from './features/auth/store/auth-store'
import { LandingPage } from './features/landing'
import { AccessDeniedPage } from './features/platform-owner/shell/AccessDeniedPage/AccessDeniedPage'
import { OwnerApp } from './features/platform-owner/OwnerApp'
import { OwnerRouteGuard } from './features/platform-owner/shell/OwnerRouteGuard/OwnerRouteGuard'
import { applyOwnerTheme, readOwnerTheme } from './features/platform-owner/owner-theme'
import PlatformService from './features/platform-owner/api/platform-service'
import { GlobalLoading } from './shared/components/GlobalLoading/GlobalLoading'
import { Toaster } from './styles/components/Toaster'

const platformService = new PlatformService()

function UnknownRoutePage({ pathname, loggedIn }: { pathname: string; loggedIn: boolean }) {
  const [homeHref, setHomeHref] = useState('/')

  useEffect(() => {
    if (!loggedIn) return

    let active = true
    void platformService
      .getProfile()
      .then((profile) => {
        if (active) setHomeHref(profile.role === 'PlatformOwner' ? '/owner' : '/')
      })
      .catch(() => {
        if (active) setHomeHref('/')
      })

    return () => {
      active = false
    }
  }, [loggedIn])

  return (
    <AccessDeniedPage
      chipLabel='Ruta no encontrada'
      title='Página no disponible'
      description={
        <>
          La ruta <strong>{pathname}</strong> no está disponible o no existe.
        </>
      }
      actionLabel='Volver'
      actionHref={homeHref}
      actionIcon={<LoginOutlinedIcon aria-hidden='true' />}
    />
  )
}

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  const session = useAuthStore((s) => s.session)
  const isOwnerPath = pathname === '/owner' || pathname.startsWith('/owner/')
  const isKnownPath = pathname === '/' || pathname === '/login' || isOwnerPath

  if (isOwnerPath) applyOwnerTheme(readOwnerTheme())

  if (!isKnownPath) {
    return (
      <>
        <UnknownRoutePage pathname={pathname} loggedIn={Boolean(session)} />
        <GlobalLoading />
        <Toaster />
      </>
    )
  }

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
