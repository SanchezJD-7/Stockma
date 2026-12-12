import { fireEvent, render, screen, within } from '@testing-library/react'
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
      businessType: 'Veterinaria',
      details: {
        city: 'CABA',
        contactPhone: '+54 11 5555-0000',
        adminName: 'Ana',
        adminEmail: 'ana@acme.test',
        usersCount: 3,
        generatedRevenue: 0,
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-02T10:00:00Z',
        lastActivityAt: '2026-12-03T10:00:00Z',
      },
    },
  ],
  recentActivity: [],
}

describe('OwnerDashboardPage', () => {
  it('renderiza KPIs y tenants recientes del dashboard', () => {
    render(<OwnerDashboardPage dashboard={dashboard} onNavigate={vi.fn()} />)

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
    render(<OwnerDashboardPage dashboard={null} onNavigate={vi.fn()} />)

    expect(screen.queryByText('TENANTS TOTALES')).toBeNull()
  })

  it('muestra estado vacío cuando no hay tenants recientes', () => {
    render(
      <OwnerDashboardPage
        dashboard={{
          tenantSummary: { total: 0, active: 0, trial: 0, suspended: 0 },
          recentTenants: [],
          recentActivity: [],
        }}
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
        onNavigate={vi.fn()}
      />,
    )

    expect(screen.getByText('Sin actividad registrada hoy')).toBeTruthy()
  })

  it('navega a tenants al hacer click en Ver todos y abre el detalle sin botones al clickear una fila', async () => {
    const onNavigate = vi.fn()
    render(<OwnerDashboardPage dashboard={dashboard} onNavigate={onNavigate} />)

    fireEvent.click(screen.getByRole('button', { name: /ver todos/i }))
    expect(onNavigate).toHaveBeenCalledWith('/owner/tenants')

    onNavigate.mockClear()
    fireEvent.click(screen.getByText('Acme'))
    expect(onNavigate).not.toHaveBeenCalled()

    const dialog = await screen.findByRole('dialog', { name: /detalle de tenant/i })
    expect(within(dialog).getByText('Acme')).toBeTruthy()
    expect(within(dialog).getByText('Activo')).toBeTruthy()
    expect(within(dialog).queryByRole('button', { name: /dar de baja al tenant/i })).toBeNull()
    expect(within(dialog).queryByRole('button', { name: /extender plazo de pago/i })).toBeNull()
    expect(within(dialog).getByRole('button', { name: /cerrar/i })).toBeTruthy()
  })
})
