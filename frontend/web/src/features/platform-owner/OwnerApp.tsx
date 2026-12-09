import { useEffect, useState } from 'react'
import AuthService from '../../services/auth-service'
import type { PlatformProfile } from '../../services/platform-service'
import { useAuthStore } from '../auth/store/auth-store'
import { useSessionRenewer } from '../auth/hooks/useSessionRenewer'
import { SessionExpiryModal } from '../auth/components/SessionExpiryModal/SessionExpiryModal'
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined'
import { AccessDeniedPage } from './components/AccessDeniedPage/AccessDeniedPage'
import { OwnerDashboardPage } from './components/OwnerDashboardPage/OwnerDashboardPage'
import { OwnerProfilePage } from './components/OwnerProfilePage/OwnerProfilePage'
import { OwnerShell } from './components/OwnerShell/OwnerShell'
import { isOwnerRoute } from './owner-routes'
import {
  PlaceholderText,
  PlaceholderTitle,
  PlaceholderWrap,
} from './components/OwnerPlaceholder/OwnerPlaceholder.styles'
import {
  EMPTY_OWNER_PROFILE,
  ownerInitials,
  type OwnerAccessLog,
  type OwnerLocalProfile,
  type OwnerSession,
} from './owner-profile-store'
import { OWNER_THEME_KEY, applyOwnerTheme, readOwnerTheme, type OwnerTheme } from './owner-theme'

const authService = new AuthService()

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/owner'
  return clean === '/owner/' ? '/owner' : clean
}

function Placeholder({ title }: { title: string }) {
  return (
    <PlaceholderWrap>
      <PlaceholderTitle>{title}</PlaceholderTitle>
      <PlaceholderText>Este módulo estará disponible en un siguiente slice.</PlaceholderText>
    </PlaceholderWrap>
  )
}

export function OwnerApp({
  pathname: initialPathname,
  profile,
}: {
  pathname: string
  profile: PlatformProfile
}) {
  const { warningSecondsLeft, keepSession } = useSessionRenewer()
  const clearSession = useAuthStore((s) => s.clearSession)
  const [pathname, setPathname] = useState<string>(() => normalizePath(initialPathname))
  const [theme, setTheme] = useState<OwnerTheme>(() => {
    const next = readOwnerTheme()
    applyOwnerTheme(next)
    return next
  })
  const [localProfile, setLocalProfile] = useState<OwnerLocalProfile>(EMPTY_OWNER_PROFILE)
  const [sessions, setSessions] = useState<OwnerSession[]>([])
  const [accessLog] = useState<OwnerAccessLog[]>([])

  useEffect(() => {
    applyOwnerTheme(theme)
    localStorage.setItem(OWNER_THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    setLocalProfile((prev) => ({
      ...prev,
      name: profile.displayName || '',
      email: profile.email || '',
      phone: profile.phoneNumber || '',
      role: profile.role || '',
    }))
  }, [profile])

  useEffect(() => {
    const onPopState = () => setPathname(normalizePath(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    const content = document.querySelector<HTMLElement>('.owner-shell__content')
    if (typeof content?.scrollTo === 'function') content.scrollTo(0, 0)
  }, [pathname])
  if (!isOwnerRoute(pathname)) {
    return (
      <AccessDeniedPage
        chipLabel='Ruta no encontrada'
        title='Página no disponible'
        description={
          <>
            La ruta <strong>{pathname}</strong> no está disponible o no existe{' '}
          </>
        }
        actionLabel='Volver'
        actionHref='/owner'
        actionIcon={<LoginOutlinedIcon aria-hidden='true' />}
      />
    )
  }

  async function handleLogout() {
    try {
      await authService.logout()
    } catch {
    } finally {
      clearSession()
      window.location.href = '/login'
    }
  }

  function navigate(path: string) {
    const next = normalizePath(path)
    if (next === pathname) return
    window.history.pushState({}, '', next)
    setPathname(next)
  }

  const content =
    pathname === '/owner/profile' ? (
      <OwnerProfilePage
        profile={localProfile}
        sessions={sessions}
        accessLog={accessLog}
        onChangeProfile={setLocalProfile}
        onChangeSessions={setSessions}
      />
    ) : pathname === '/owner/tenants' ? (
      <Placeholder title='Tenants' />
    ) : pathname === '/owner/income' ? (
      <Placeholder title='Ingresos' />
    ) : pathname === '/owner/users' ? (
      <Placeholder title='Usuarios y roles' />
    ) : pathname === '/owner/activity' ? (
      <Placeholder title='Actividad' />
    ) : (
      <OwnerDashboardPage onNavigate={navigate} />
    )

  return (
    <>
      <OwnerShell
        pathname={pathname}
        initials={ownerInitials(localProfile.name)}
        avatarDataUrl={localProfile.avatarDataUrl}
        theme={theme}
        onNavigate={navigate}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onLogout={() => void handleLogout()}
      >
        {content}
      </OwnerShell>
      <SessionExpiryModal
        secondsLeft={warningSecondsLeft}
        onKeepSession={() => void keepSession()}
        onLogout={() => void handleLogout()}
      />
    </>
  )
}
