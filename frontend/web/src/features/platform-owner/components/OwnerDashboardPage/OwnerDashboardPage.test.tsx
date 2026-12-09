import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, mockApi, mockPending, restoreHttp } from '../../../../shared/http.testkit'
import { OwnerDashboardPage } from './OwnerDashboardPage'

afterEach(() => {
  restoreHttp()
})

describe('OwnerDashboardPage', () => {
  it('renderiza KPIs y tenants recientes del dashboard', async () => {
    mockApi(
      json(200, {
        tenantSummary: { total: 12, active: 7, trial: 3, suspended: 2 },
        recentTenants: [
          {
            id: 't-1',
            name: 'Acme',
            plan: 'Pro',
            status: 'Active',
            createdAt: '2026-12-01T10:00:00Z',
          },
        ],
        recentActivity: [],
      }),
    )

    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Dashboard')).toBeTruthy()
    expect(screen.getByText('TENANTS TOTALES')).toBeTruthy()
    expect(screen.getByText('12')).toBeTruthy()
    expect(screen.getByText('ACTIVOS')).toBeTruthy()
    expect(screen.getByText('7')).toBeTruthy()
    expect(screen.getByText('EN PRUEBA')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('SUSPENDIDOS')).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy()

    expect(screen.getByText('Tenants recientes')).toBeTruthy()
    expect(screen.getByText('Acme')).toBeTruthy()
    expect(screen.getByText('Pro')).toBeTruthy()
    expect(screen.getByText('Activo')).toBeTruthy()
  })

  it('muestra estado de carga mientras consulta el dashboard', async () => {
    mockPending()

    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(screen.queryByText(/no se pudo cargar el dashboard/i)).toBeNull()
    expect(screen.queryByText('TENANTS TOTALES')).toBeNull()
  })

  it('muestra error cuando falla la consulta', async () => {
    mockApi(json(500, { message: 'boom' }))

    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText(/no se pudo cargar el dashboard/i)).toBeTruthy()
  })

  it('muestra estado vacío cuando no hay tenants recientes', async () => {
    mockApi(
      json(200, {
        tenantSummary: { total: 0, active: 0, trial: 0, suspended: 0 },
        recentTenants: [],
        recentActivity: [],
      }),
    )

    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText(/no hay tenants registrados en el último mes/i)).toBeTruthy()
  })

  it('muestra actividad reciente vac�a sin datos inventados', async () => {
    mockApi(
      json(200, {
        tenantSummary: { total: 1, active: 1, trial: 0, suspended: 0 },
        recentTenants: [],
        recentActivity: [],
      }),
    )

    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Sin actividad registrada hoy')).toBeTruthy()
  })

  it('navega a tenants al hacer click en Ver todos y no navega al clickear filas', async () => {
    const onNavigate = vi.fn()
    mockApi(
      json(200, {
        tenantSummary: { total: 1, active: 1, trial: 0, suspended: 0 },
        recentTenants: [
          {
            id: 't-1',
            name: 'Acme',
            plan: 'Pro',
            status: 'Active',
            createdAt: '2026-12-01T10:00:00Z',
          },
        ],
        recentActivity: [],
      }),
    )

    render(<OwnerDashboardPage onNavigate={onNavigate} />)

    await screen.findByText('Acme')
    fireEvent.click(screen.getByRole('button', { name: /ver todos/i }))
    expect(onNavigate).toHaveBeenCalledWith('/owner/tenants')

    onNavigate.mockClear()
    fireEvent.click(screen.getByText('Acme'))
    expect(onNavigate).not.toHaveBeenCalled()
  })
})
