import { type ReactNode, useEffect, useRef, useState } from 'react'
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined'
import PlatformService, { type PlatformProfile } from '../../../../services/platform-service'
import { ApiError } from '../../../../shared/http'
import { useAuthStore } from '../../../auth/store/auth-store'
import { AccessDeniedPage } from '../AccessDeniedPage/AccessDeniedPage'

const platformService = new PlatformService()
let cachedProfile: PlatformProfile | null = null

export function resetOwnerProfileCache() {
  cachedProfile = null
}

type GuardState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'redirect-login' }
  | { status: 'allowed'; profile: PlatformProfile }

export function OwnerRouteGuard({
  children,
}: {
  children: (profile: PlatformProfile) => ReactNode
}) {
  const hasAccessToken = useAuthStore((s) => Boolean(s.session?.accessToken))
  const redirectedRef = useRef(false)
  const [state, setState] = useState<GuardState>(() =>
    cachedProfile ? { status: 'allowed', profile: cachedProfile } : { status: 'loading' },
  )

  useEffect(() => {
    if (!hasAccessToken) {
      cachedProfile = null
      setState({ status: 'redirect-login' })
      return
    }

    if (cachedProfile) {
      setState({ status: 'allowed', profile: cachedProfile })
      return
    }

    let active = true
    setState((prev) => (prev.status === 'allowed' ? prev : { status: 'loading' }))

    platformService
      .getProfile()
      .then((profile) => {
        if (!active) return
        if (profile.role === 'PlatformOwner') {
          cachedProfile = profile
          setState({ status: 'allowed', profile })
          return
        }

        setState({ status: 'denied' })
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          cachedProfile = null
          setState({ status: 'redirect-login' })
          return
        }
        setState({ status: 'denied' })
      })

    return () => {
      active = false
    }
  }, [hasAccessToken])

  if (state.status === 'redirect-login') {
    if (!redirectedRef.current) {
      redirectedRef.current = true
      window.location.replace('/login')
    }
    return null
  }

  if (state.status === 'loading') {
    return null
  }

  if (state.status === 'denied') {
    return (
      <AccessDeniedPage
        chipLabel='Permisos insuficientes'
        title='Acceso denegado'
        description='No tienes permisos para acceder al panel de propietario. Inicia sesión con una cuenta autorizada.'
        actionLabel='Ir al login'
        actionHref='/login'
        actionIcon={<LoginOutlinedIcon aria-hidden='true' />}
      />
    )
  }

  return <>{children(state.profile)}</>
}
