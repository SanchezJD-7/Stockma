import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OwnerRouteGuard, resetOwnerProfileCache } from './OwnerRouteGuard'
import { OwnerApp } from '../../OwnerApp'
import { useAuthStore } from '../../../auth/store/auth-store'
import { json, mockApi, restoreHttp } from '../../../../shared/http/http.testkit'

beforeEach(() => {
  localStorage.clear()
  resetOwnerProfileCache()
  useAuthStore.setState({ session: null, refreshKey: 0 })
})

afterEach(() => {
  restoreHttp()
  vi.restoreAllMocks()
})

describe('OwnerRouteGuard', () => {
  it('redirige al login cuando no hay sesión', async () => {
    const replace = vi.fn()
    vi.stubGlobal('location', { ...window.location, replace })

    render(<OwnerRouteGuard>{() => <div>Shell Owner</div>}</OwnerRouteGuard>)

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/login')
    })
    expect(screen.queryByText('Shell Owner')).toBeNull()
    expect(screen.queryByText(/acceso denegado/i)).toBeNull()
  })

  it('redirige al login cuando el perfil no es PlatformOwner', async () => {
    const replace = vi.fn()
    vi.stubGlobal('location', { ...window.location, replace })
    useAuthStore.getState().setSession('token', 3600)
    mockApi(json(403, { errorCode: 'FORBIDDEN' }))

    render(<OwnerRouteGuard>{() => <div>Shell Owner</div>}</OwnerRouteGuard>)

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/login')
    })
    expect(screen.queryByText('Shell Owner')).toBeNull()
    expect(useAuthStore.getState().session).toBeNull()
  })

  it('renderiza children cuando el perfil es PlatformOwner', async () => {
    useAuthStore.getState().setSession('token', 3600)
    mockApi(
      json(200, {
        userId: '11111111-1111-1111-1111-111111111111',
        tenantId: '22222222-2222-2222-2222-222222222222',
        email: 'owner@stockma.local',
        displayName: 'Owner Stockma',
        role: 'PlatformOwner',
      }),
    )

    render(<OwnerRouteGuard>{() => <div>Shell Owner</div>}</OwnerRouteGuard>)

    expect(await screen.findByText('Shell Owner')).toBeTruthy()
  })

  it('pinta en Mi perfil los datos que devuelve GET /api/platform/profile', async () => {
    localStorage.setItem('stockma.owner.theme', 'light')
    useAuthStore.getState().setSession('token', 3600)
    const requests = mockApi(
      json(200, {
        userId: '11111111-1111-1111-1111-111111111111',
        tenantId: '22222222-2222-2222-2222-222222222222',
        email: 'duena@stockma.local',
        displayName: 'Duena Stockma',
        role: 'PlatformOwner',
        phoneNumber: '+573009998877',
      }),
    )

    render(
      <OwnerRouteGuard>
        {(profile) => <OwnerApp pathname='/owner/profile' profile={profile} />}
      </OwnerRouteGuard>,
    )

    await screen.findByText('Información básica')

    expect(requests[0].url).toContain('/api/platform/profile')
    expect((await screen.findAllByText('duena@stockma.local')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Duena Stockma').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Dueño de plataforma').length).toBeGreaterThan(0)
    expect(screen.getAllByText('+573009998877').length).toBeGreaterThan(0)
  })
})
