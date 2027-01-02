import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { OwnerDashboardPage } from './OwnerDashboardPage'
import { resetOwnerDashboardCache } from '../hooks/useOwnerDashboard'

const getDashboardMock = vi.hoisted(() => vi.fn())

vi.mock('../../api/platform-service', () => {
  return {
    default: class PlatformService {
      getDashboard = getDashboardMock
    },
  }
})

vi.mock('../../../../shared/notify/notify', () => ({
  notify: { error: vi.fn(), success: vi.fn() },
  useNotify: () => ({ error: vi.fn(), success: vi.fn() }),
}))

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
  beforeEach(() => {
    resetOwnerDashboardCache()
    getDashboardMock.mockReset()
  })

  it('renderiza KPIs y tenants recientes del dashboard', async () => {
    getDashboardMock.mockResolvedValue(dashboard)
    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('TENANTS TOTALES')).toBeTruthy()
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
    getDashboardMock.mockReturnValue(new Promise(() => {}))
    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(screen.queryByText('TENANTS TOTALES')).toBeNull()
  })

  it('muestra estado vacío cuando no hay tenants recientes', async () => {
    getDashboardMock.mockResolvedValue({
      tenantSummary: { total: 0, active: 0, trial: 0, suspended: 0 },
      recentTenants: [],
      recentActivity: [],
    })
    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText(/no hay tenants registrados en el último mes/i)).toBeTruthy()
  })

  it('muestra actividad reciente vacía sin datos inventados', async () => {
    getDashboardMock.mockResolvedValue({
      tenantSummary: { total: 1, active: 1, trial: 0, suspended: 0 },
      recentTenants: [],
      recentActivity: [],
    })
    render(<OwnerDashboardPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Sin actividad registrada')).toBeTruthy()
  })

  it('navega a tenants al hacer click en Ver todos y abre el detalle sin botones al clickear una fila', async () => {
    getDashboardMock.mockResolvedValue(dashboard)
    const onNavigate = vi.fn()
    render(<OwnerDashboardPage onNavigate={onNavigate} />)

    await screen.findByText('Acme')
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
