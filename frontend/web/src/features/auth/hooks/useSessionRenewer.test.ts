import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSessionRenewer } from './useSessionRenewer'
import { useAuthStore } from '../store/auth-store'
import { useGlobalLoadingStore } from '../../../shared/state/loading-store'
import { json, mockApi, restoreHttp } from '../../../shared/http/http.testkit'

function setSession(accessToken: string, expiresIn: number, sessionIdleTimeoutSeconds?: number) {
  useAuthStore.getState().setSession(accessToken, expiresIn, sessionIdleTimeoutSeconds)
}

function clearSession() {
  useAuthStore.getState().clearSession()
}

describe('useSessionRenewer', () => {
  let requests: ReturnType<typeof mockApi>

  beforeEach(() => {
    clearSession()
    vi.useFakeTimers()
    useGlobalLoadingStore.setState({ pending: 0, visible: false })
    requests = mockApi(
      json(200, { accessToken: 'renovado', expiresIn: 900, sessionIdleTimeoutSeconds: 1800 }),
    )
  })

  afterEach(() => {
    restoreHttp()
    vi.useRealTimers()
  })

  it('does nothing when there is no session', () => {
    renderHook(() => useSessionRenewer())

    expect(requests).toHaveLength(0)
  })

  it('does not renew immediately when the session is fresh', () => {
    setSession('token-fresco', 900)

    renderHook(() => useSessionRenewer())

    expect(requests).toHaveLength(0)
  })

  it('renueva sin loading global, sin vaciar la sesión y sin redirigir al login', async () => {
    setSession('token-por-vencer', 60)

    renderHook(() => useSessionRenewer())

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })

    expect(requests).toHaveLength(1)
    expect(useGlobalLoadingStore.getState().pending).toBe(0)
    expect(useGlobalLoadingStore.getState().visible).toBe(false)
    expect(useAuthStore.getState().session?.accessToken).toBe('renovado')
  })
})
