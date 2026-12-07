import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuthStore } from '../store/auth-store'
import AuthService from '../../../services/auth-service'
import { getOrCreateDeviceId } from '../utils/device'

const RENEW_THRESHOLD_MS = 2 * 60 * 1000
const DEFAULT_IDLE_TIMEOUT_MS = 30 * 60 * 1000
const WARNING_WINDOW_MS = 60 * 1000
const CHECK_INTERVAL_MS = 1000

let sharedRefreshInFlight: Promise<boolean> | null = null

function withRefreshLock(task: () => Promise<void>): Promise<void> {
  const locks = navigator.locks as LockManager | undefined
  if (typeof locks?.request !== 'function') return task()
  return locks.request('stockma-refresh', task)
}

export function useSessionRenewer() {
  const session = useAuthStore((state) => state.session)
  const refreshKey = useAuthStore((state) => state.refreshKey)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const [lastActivityAt, setLastActivityAt] = useState(Date.now())
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const refreshInFlight = useRef<Promise<boolean> | null>(null)

  const idleTimeoutMs =
    (session?.sessionIdleTimeoutSeconds ?? DEFAULT_IDLE_TIMEOUT_MS / 1000) * 1000

  useEffect(() => {
    if (!session) return
    const update = () => setLastActivityAt(Date.now())
    window.addEventListener('pointerdown', update)
    window.addEventListener('keydown', update)
    return () => {
      window.removeEventListener('pointerdown', update)
      window.removeEventListener('keydown', update)
    }
  }, [session])

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (sharedRefreshInFlight) return sharedRefreshInFlight
    if (refreshInFlight.current) return refreshInFlight.current

    const run = (async () => {
      const current = useAuthStore.getState().session
      if (!current) return false

      const authService = new AuthService()
      await withRefreshLock(async () => {
        const latest = useAuthStore.getState().session
        if (!latest) return
        const result = await authService.refresh({
          deviceId: getOrCreateDeviceId(),
          refreshToken: latest.refreshToken || undefined,
        })
        setSession(
          result.accessToken,
          result.expiresIn,
          result.sessionIdleTimeoutSeconds,
          result.refreshToken,
        )
      })

      return true
    })()

    sharedRefreshInFlight = run
    refreshInFlight.current = run
    try {
      return await run
    } finally {
      if (refreshInFlight.current === run) refreshInFlight.current = null
      if (sharedRefreshInFlight === run) sharedRefreshInFlight = null
    }
  }, [setSession])

  const keepSession = useCallback(async () => {
    const current = useAuthStore.getState().session
    if (!current) return
    setLastActivityAt(Date.now())
    setSecondsLeft(null)
    try {
      await refreshSession()
    } catch {}
  }, [refreshSession])

  useEffect(() => {
    if (!session) {
      setSecondsLeft(null)
      return
    }

    const tick = async () => {
      const current = useAuthStore.getState().session
      if (!current) return

      const remainingMs = idleTimeoutMs - (Date.now() - lastActivityAt)
      if (remainingMs <= 0) {
        clearSession()
        setSecondsLeft(null)
        return
      }

      if (remainingMs <= WARNING_WINDOW_MS) {
        setSecondsLeft(Math.ceil(remainingMs / 1000))
      } else {
        setSecondsLeft(null)
      }

      const refreshTokenExpiresAt = current.refreshedAt + idleTimeoutMs
      const msUntilExpiry = Math.min(current.expiresAt, refreshTokenExpiresAt) - Date.now()
      const hasRecentActivity = Date.now() - lastActivityAt < idleTimeoutMs
      const renewThresholdMs = Math.min(RENEW_THRESHOLD_MS, Math.floor(idleTimeoutMs / 2))
      if (
        msUntilExpiry > renewThresholdMs ||
        !hasRecentActivity ||
        refreshInFlight.current ||
        sharedRefreshInFlight
      ) {
        return
      }

      try {
        await refreshSession()
      } catch {
        clearSession()
      }
    }

    void tick()
    const interval = setInterval(() => {
      void tick()
    }, CHECK_INTERVAL_MS)

    return () => clearInterval(interval)
  }, [session, refreshKey, setSession, clearSession, lastActivityAt, idleTimeoutMs, refreshSession])

  return {
    warningSecondsLeft: secondsLeft,
    keepSession,
    logout: clearSession,
  }
}
