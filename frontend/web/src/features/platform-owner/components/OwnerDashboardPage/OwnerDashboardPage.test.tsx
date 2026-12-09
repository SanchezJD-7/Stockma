import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { OwnerDashboardPage } from './OwnerDashboardPage'

const dashboard = {
  tenantSummary: { total: 12, active: 7, trial: 3, suspended: 2 },
  recentTenants: [
    {
      id: 't-1',
      name: 'Acme',
      plan: 'Pro',
      status: 'Active' as const,
      createdAt: '2026-12-01T10:00:00Z',
    },
  ],
  recentActivity: [],
}

describe('OwnerDashboardPage', () => {
  it('renderiza KPIs y tenants recientes del dashboard', () => {
    render(<OwnerDashboardPage dashboard={dashboard} error={null} onNavigate={vi.fn()} />)

    expect(screen.getByText('Dashboard')).toBeTruthy()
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

  it('no muestra contenido cuando aún no hay datos cargados', () => {
    render(<OwnerDashboardPage dashboard={null} error={null} onNavigate={vi.fn()} />)

    expect(screen.queryByText(/no se pudo cargar el dashboard/i)).toBeNull()
    expect(screen.queryByText('TENANTS TOTALES')).toBeNull()
  })

  it('muestra error cuando falla la consulta', () => {
    render(
      <OwnerDashboardPage
        dashboard={null}
        error='No se pudo cargar el dashboard'
        onNavigate={vi.fn()}
      />,
    )

    expect(screen.getByText(/no se pudo cargar el dashboard/i)).toBeTruthy()
  })

  it('muestra estado vacío cuando no hay tenants recientes', () => {
    render(
      <OwnerDashboardPage
        dashboard={{
          tenantSummary: { total: 0, active: 0, trial: 0, suspended: 0 },
          recentTenants: [],
          recentActivity: [],
        }}
        error={null}
        onNavigate={vi.fn()}
      />,
    )

    expect(screen.getByText(/no hay tenants registrados en el último mes/i)).toBeTruthy()
  })

  it('muestra actividad reciente vacía sin datos inventados', () => {
    render(
      <OwnerDashboardPage
        dashboard={{
          tenantSummary: { total: 1, active: 1, trial: 0, suspended: 0 },
          recentTenants: [],
          recentActivity: [],
        }}
        error={null}
        onNavigate={vi.fn()}
      />,
    )

    expect(screen.getByText('Sin actividad registrada hoy')).toBeTruthy()
  })

  it('navega a tenants al hacer click en Ver todos y no navega al clickear filas', () => {
    const onNavigate = vi.fn()
    render(<OwnerDashboardPage dashboard={dashboard} error={null} onNavigate={onNavigate} />)

    fireEvent.click(screen.getByRole('button', { name: /ver todos/i }))
    expect(onNavigate).toHaveBeenCalledWith('/owner/tenants')

    onNavigate.mockClear()
    fireEvent.click(screen.getByText('Acme'))
    expect(onNavigate).not.toHaveBeenCalled()
  })
})
