import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { OwnerUsersPage } from './OwnerUsersPage'

const getTenantsMock = vi.hoisted(() => vi.fn())
const getTenantUsersMock = vi.hoisted(() => vi.fn())
const getUserStatusHistoryMock = vi.hoisted(() => vi.fn())

vi.mock('../../api/platform-service', () => {
  return {
    default: class PlatformService {
      getTenants = getTenantsMock
      getTenantUsers = getTenantUsersMock
      getUserStatusHistory = getUserStatusHistoryMock
    },
  }
})

vi.mock('../../../../shared/notify/notify', () => ({
  notify: { error: vi.fn(), success: vi.fn() },
  useNotify: () => ({ error: vi.fn(), success: vi.fn() }),
}))

describe('OwnerUsersPage', () => {
  beforeEach(() => {
    getTenantsMock.mockReset()
    getTenantUsersMock.mockReset()
    getUserStatusHistoryMock.mockReset()

    getTenantsMock.mockResolvedValue({
      items: [
        {
          id: 't1',
          name: 'Tenant Uno',
          status: 'Active',
          plan: 'Basic',
          businessType: 'Retail',
          details: {
            city: null,
            contactPhone: null,
            adminName: null,
            adminEmail: null,
            usersCount: 1,
            generatedRevenue: 0,
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
            lastActivityAt: null,
          },
        },
      ],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
      charts: { byStatus: [], byPlan: [], byBusinessType: [] },
    })

    getTenantUsersMock.mockResolvedValue({
      items: [
        {
          id: 'u1',
          tenantId: 't1',
          name: 'Ana Torres',
          email: 'ana@tenant.local',
          role: 'Member',
          status: 'Active',
          lastAccessAt: null,
          createdAt: '2026-01-01T00:00:00Z',
          suspendedAt: null,
        },
      ],
      pagination: { page: 1, pageSize: 12, totalItems: 1, totalPages: 1 },
    })

    getUserStatusHistoryMock.mockResolvedValue({
      userId: 'u1',
      items: [],
    })
  })

  it('carga tenants, muestra usuarios y abre historial', async () => {
    render(<OwnerUsersPage />)

    await screen.findByText('Ana Torres')
    screen.getByText('ana@tenant.local')

    fireEvent.click(screen.getByRole('button', { name: /Ver cambios de estado/i }))

    await waitFor(() => {
      expect(getUserStatusHistoryMock).toHaveBeenCalledWith('t1', 'u1', expect.any(AbortSignal))
    })

    await screen.findByText('Este usuario no tiene cambios de estado registrados.')
  })

  it('muestra eventos de historial de estado', async () => {
    getUserStatusHistoryMock.mockResolvedValueOnce({
      userId: 'u1',
      items: [
        {
          fromStatus: 'Active',
          toStatus: 'Suspended',
          occurredAt: '2026-12-10T12:00:00Z',
          reason: 'Falta de pago',
          actorName: 'Owner Admin',
        },
      ],
    })

    render(<OwnerUsersPage />)
    await screen.findByText('Ana Torres')
    fireEvent.click(screen.getByRole('button', { name: /Ver cambios de estado/i }))

    await screen.findByText('Falta de pago')
    screen.getByText(/Responsable:/)
    screen.getByText('Owner Admin')
    expect(screen.getAllByText(/Activo/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Suspendido/).length).toBeGreaterThan(0)
  })
})
it('no refetchea una pagina ya cargada al volver', async () => {
  getTenantUsersMock
    .mockResolvedValueOnce({
      items: [
        {
          id: 'u1',
          tenantId: 't1',
          name: 'Ana Torres',
          email: 'ana@tenant.local',
          role: 'Member',
          status: 'Active',
          lastAccessAt: null,
          createdAt: '2026-01-01T00:00:00Z',
          suspendedAt: null,
        },
      ],
      pagination: { page: 1, pageSize: 12, totalItems: 13, totalPages: 2 },
    })
    .mockResolvedValueOnce({
      items: [
        {
          id: 'u2',
          tenantId: 't1',
          name: 'Bruno Diaz',
          email: 'bruno@tenant.local',
          role: 'Member',
          status: 'Active',
          lastAccessAt: null,
          createdAt: '2026-01-01T00:00:00Z',
          suspendedAt: null,
        },
      ],
      pagination: { page: 2, pageSize: 12, totalItems: 13, totalPages: 2 },
    })

  render(<OwnerUsersPage />)
  await screen.findByText('Ana Torres')
  const callsAfterFirstLoad = getTenantUsersMock.mock.calls.length

  fireEvent.click(screen.getByRole('button', { name: /P.*gina siguiente/i }))
  await screen.findByText('Bruno Diaz')
  expect(getTenantUsersMock).toHaveBeenCalledTimes(callsAfterFirstLoad + 1)

  fireEvent.click(screen.getByRole('button', { name: /P.*gina anterior/i }))
  await screen.findByText('Ana Torres')
  expect(getTenantUsersMock).toHaveBeenCalledTimes(callsAfterFirstLoad + 1)
})
