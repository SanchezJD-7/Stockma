import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OwnerApp } from './OwnerApp'
import { resetOwnerDashboardCache } from './dashboard/hooks/useOwnerDashboard'
import { useAuthStore } from '../auth/store/auth-store'
import { json, mockApi, restoreHttp } from '../../shared/http/http.testkit'

const profile = {
  userId: '11111111-1111-1111-1111-111111111111',
  tenantId: '22222222-2222-2222-2222-222222222222',
  email: 'owner@stockma.local',
  displayName: 'Owner Stockma',
  role: 'PlatformOwner',
  phoneNumber: '+573001112233',
}

const dashboard = {
  tenantSummary: { total: 2, active: 1, trial: 1, suspended: 0 },
  recentTenants: [
    {
      id: 't-1',
      name: 'Acme',
      plan: 'Pro',
      status: 'Active',
      businessType: 'Retail',
      details: {
        city: null,
        contactPhone: null,
        adminName: null,
        adminEmail: null,
        usersCount: 0,
        generatedRevenue: 0,
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z',
        lastActivityAt: null,
      },
    },
  ],
  recentActivity: [],
}

beforeEach(() => {
  resetOwnerDashboardCache()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  window.history.pushState({}, '', '/owner')
  useAuthStore.setState({
    session: {
      accessToken: 'token',
      expiresAt: Date.now() + 60 * 60_000,
      sessionIdleTimeoutSeconds: 1800,
      refreshToken: 'refresh-token',
      refreshedAt: Date.now(),
    },
    refreshKey: 0,
  })
})

afterEach(() => {
  restoreHttp()
})

describe('OwnerApp shell', () => {
  it('renderiza navegación y perfil del owner', async () => {
    mockApi(json(200, profile))

    render(<OwnerApp pathname='/owner/profile' profile={profile} />)

    expect((await screen.findAllByText('Owner Stockma')).length).toBeGreaterThan(0)
    expect((await screen.findAllByRole('button', { name: /dashboard/i })).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /tenants/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /ingresos/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /^usuarios$/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /actividad/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /mi perfil/i }).length).toBeGreaterThan(0)
  })

  it('renderiza dashboard en /owner', async () => {
    mockApi(json(200, dashboard))

    render(<OwnerApp pathname='/owner' profile={profile} />)

    expect(await screen.findByText('TENANTS TOTALES')).toBeTruthy()
    expect(screen.getByText('Acme')).toBeTruthy()
    expect(screen.getByText('Sin actividad registrada')).toBeTruthy()
  })

  it('cambia tema y lo persiste', async () => {
    mockApi(json(200, dashboard))

    render(<OwnerApp pathname='/owner' profile={profile} />)
    await screen.findAllByRole('button', { name: /dashboard/i })

    const toggle = screen.getByRole('button', { name: /cambiar tema/i })
    fireEvent.click(toggle)

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
      expect(localStorage.getItem('stockma.owner.theme')).toBe('dark')
    })
  })

  it('ejecuta logout y limpia sesion', async () => {
    mockApi(json(200, dashboard), json(200, {}))

    render(<OwnerApp pathname='/owner' profile={profile} />)
    await screen.findAllByRole('button', { name: /dashboard/i })

    fireEvent.click(screen.getByRole('button', { name: /salir|cerrar sesi/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().session).toBeNull()
    })
  })

  it('no vuelve a cargar dashboard al cambiar de modulo y regresar', async () => {
    const requests = mockApi(
      json(200, dashboard),
      json(200, {
        items: [],
        pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
        charts: { byStatus: [], byPlan: [], byBusinessType: [] },
      }),
    )

    render(<OwnerApp pathname='/owner' profile={profile} />)
    expect(await screen.findByText('Acme')).toBeTruthy()

    fireEvent.click(screen.getAllByRole('button', { name: /^tenants$/i })[0])
    expect(await screen.findByText('Listado de tenants')).toBeTruthy()

    fireEvent.click(screen.getAllByRole('button', { name: /dashboard/i })[0])
    expect(await screen.findByText('Acme')).toBeTruthy()

    const dashboardCalls = requests.filter((config) =>
      String(config.url).includes('/api/platform/dashboard'),
    )
    expect(dashboardCalls).toHaveLength(1)
  })
})
