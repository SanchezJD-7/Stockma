import { afterEach, describe, expect, it } from 'vitest'
import PlatformService from './platform-service'
import { ApiError } from '../../../shared/http/http'
import { json, mockApi, restoreHttp } from '../../../shared/http/http.testkit'

const platformService = new PlatformService()

afterEach(() => {
  restoreHttp()
})

describe('PlatformService.getProfile', () => {
  it('devuelve el perfil del owner autenticado', async () => {
    const requests = mockApi(
      json(200, {
        userId: '11111111-1111-1111-1111-111111111111',
        tenantId: '22222222-2222-2222-2222-222222222222',
        email: 'owner@stockma.local',
        displayName: 'Owner',
        role: 'PlatformOwner',
      }),
    )

    const result = await platformService.getProfile()

    expect(requests).toHaveLength(1)
    expect(requests[0].url).toBe('/api/platform/profile')
    expect(requests[0].method).toBe('get')
    expect(result.role).toBe('PlatformOwner')
    expect(result.email).toBe('owner@stockma.local')
  })

  it('lanza ApiError 403 cuando no es owner', async () => {
    mockApi(json(403, { errorCode: 'FORBIDDEN' }))

    const error = await platformService.getProfile().catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(403)
  })
})

describe('PlatformService.getTenants', () => {
  it('pide tenants con filtros y devuelve contrato paginado', async () => {
    const requests = mockApi(
      json(200, {
        items: [
          {
            id: 't1',
            name: 'Acme',
            status: 'Active',
            plan: 'Pro',
            businessType: 'Retail',
            details: {
              city: 'CABA',
              contactPhone: '+5411',
              adminName: null,
              adminEmail: 'admin@acme.test',
              usersCount: 3,
              generatedRevenue: 0,
              createdAt: '2026-01-01T00:00:00Z',
              updatedAt: '2026-01-02T00:00:00Z',
              lastActivityAt: null,
            },
          },
        ],
        pagination: { page: 2, pageSize: 10, totalItems: 11, totalPages: 2 },
        charts: {
          byStatus: [{ label: 'Active', count: 1 }],
          byPlan: [{ label: 'Pro', count: 1 }],
          byBusinessType: [{ label: 'Retail', count: 1 }],
        },
      }),
    )

    const result = await platformService.getTenants({
      search: 'acm',
      status: ['Active'],
      page: 2,
      pageSize: 10,
    })

    expect(requests).toHaveLength(1)
    expect(requests[0].method).toBe('get')
    expect(requests[0].url).toContain('/api/platform/tenants')
    expect(requests[0].url).toContain('search=acm')
    expect(requests[0].url).toContain('status=Active')
    expect(requests[0].url).toContain('page=2')
    expect(result.pagination.totalItems).toBe(11)
    expect(result.items[0].details.usersCount).toBe(3)
  })

  it('reenvía signal a axios cuando se proporciona y funciona sin signal', async () => {
    const requests = mockApi(
      json(200, {
        items: [],
        pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
        charts: { byStatus: [], byPlan: [], byBusinessType: [] },
      }),
      json(200, {
        items: [],
        pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
        charts: { byStatus: [], byPlan: [], byBusinessType: [] },
      }),
    )

    const controller = new AbortController()
    await platformService.getTenants({ page: 1 }, controller.signal)
    await platformService.getTenants({ page: 1 })

    expect(requests[0].signal).toBe(controller.signal)
    expect(requests[1].signal).toBeUndefined()
  })
})

describe('PlatformService.getIncome', () => {
  it('arma query params de income (periodo, filtros, paginación) y devuelve contrato', async () => {
    const requests = mockApi(
      json(200, {
        summary: {
          totalReceivedCop: 120000,
          completedCount: 2,
          pendingAmountCop: 30000,
          pendingCount: 1,
          movementCount: 3,
        },
        items: [
          {
            id: 'p1',
            tenantId: 't1',
            tenantName: 'La Trattoria',
            date: '2026-12-10T10:00:00Z',
            concept: 'Suscripción mensual',
            method: 'Card',
            brand: 'Visa',
            maskedAccount: '•••• 4242',
            reference: 'PAY-001',
            amountCop: 60000,
            status: 'Completed',
          },
        ],
        charts: {
          evolution: [{ date: '2026-12-10T00:00:00Z', amountCop: 60000 }],
          byMethod: [{ label: 'Card', amountCop: 60000 }],
          byStatus: [{ label: 'Completed', count: 1 }],
        },
        pagination: { page: 2, pageSize: 10, totalItems: 13, totalPages: 2 },
      }),
    )

    const result = await platformService.getIncome({
      search: 'tratt',
      status: ['Completed', 'Pending'],
      method: ['Card'],
      period: 'last_3_months',
      from: '2026-09-01',
      to: '2026-12-01',
      page: 2,
      pageSize: 10,
    })

    expect(requests).toHaveLength(1)
    expect(requests[0].method).toBe('get')
    expect(requests[0].url).toContain('/api/platform/income?')
    expect(requests[0].url).toContain('search=tratt')
    expect(requests[0].url).toContain('status=Completed')
    expect(requests[0].url).toContain('status=Pending')
    expect(requests[0].url).toContain('method=Card')
    expect(requests[0].url).toContain('period=last_3_months')
    expect(requests[0].url).toContain('from=2026-09-01')
    expect(requests[0].url).toContain('to=2026-12-01')
    expect(requests[0].url).toContain('page=2')
    expect(requests[0].url).toContain('pageSize=10')
    expect(result.summary.totalReceivedCop).toBe(120000)
    expect(result.items[0].maskedAccount).toBe('•••• 4242')
  })

  it('soporta todas las period keys del contrato', async () => {
    const periods = ['all', 'last_week', 'last_month', 'last_3_months', 'last_6_months'] as const

    for (const period of periods) {
      const requests = mockApi(
        json(200, {
          summary: {
            totalReceivedCop: 0,
            completedCount: 0,
            pendingAmountCop: 0,
            pendingCount: 0,
            movementCount: 0,
          },
          items: [],
          charts: { evolution: [], byMethod: [], byStatus: [] },
          pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
        }),
      )

      await platformService.getIncome({ period })
      expect(requests[0].url).toContain(`period=${period}`)
      restoreHttp()
    }
  })
})

describe('PlatformService.downloadIncomeExport', () => {
  it('pide export con formato y mismos filtros como blob', async () => {
    const requests = mockApi({
      status: 200,
      data: new Blob(['csv-data'], { type: 'text/csv' }),
    })

    const result = await platformService.downloadIncomeExport(
      {
        search: 'tratt',
        status: ['Completed'],
        method: ['Transfer'],
        period: 'last_month',
        from: '2026-11-01',
        to: '2026-12-01',
      },
      'csv',
    )

    expect(requests).toHaveLength(1)
    expect(requests[0].method).toBe('get')
    expect(requests[0].url).toContain('/api/platform/income/export?')
    expect(requests[0].url).toContain('format=csv')
    expect(requests[0].url).toContain('search=tratt')
    expect(requests[0].url).toContain('status=Completed')
    expect(requests[0].url).toContain('method=Transfer')
    expect(requests[0].url).toContain('period=last_month')
    expect(requests[0].url).toContain('from=2026-11-01')
    expect(requests[0].url).toContain('to=2026-12-01')
    expect(requests[0].responseType).toBe('blob')
    expect(result.fileName).toBe('income.csv')
    expect(result.blob).toBeInstanceOf(Blob)
  })

  it('pide export pdf y usa nombre fallback si no hay content-disposition', async () => {
    const requests = mockApi({
      status: 200,
      data: new Blob(['pdf-data'], { type: 'application/pdf' }),
    })

    const result = await platformService.downloadIncomeExport({ period: 'all' }, 'pdf')

    expect(requests[0].url).toContain('format=pdf')
    expect(requests[0].url).toContain('period=all')
    expect(requests[0].responseType).toBe('blob')
    expect(result.fileName).toBe('income.pdf')
  })
})

describe('PlatformService.getTenantUsers', () => {
  it('arma query params y devuelve contrato paginado de usuarios', async () => {
    const requests = mockApi(
      json(200, {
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
      }),
    )

    const result = await platformService.getTenantUsers({
      tenantId: 't1',
      search: 'ana',
      page: 1,
      pageSize: 12,
    })

    expect(requests).toHaveLength(1)
    expect(requests[0].method).toBe('get')
    expect(requests[0].url).toContain('/api/platform/users?')
    expect(requests[0].url).toContain('tenantId=t1')
    expect(requests[0].url).toContain('search=ana')
    expect(requests[0].url).toContain('page=1')
    expect(requests[0].url).toContain('pageSize=12')
    expect(result.items[0].name).toBe('Ana Torres')
  })
})

describe('PlatformService.getUserStatusHistory', () => {
  it('pide historial por userId', async () => {
    const requests = mockApi(
      json(200, {
        userId: 'u1',
        items: [
          {
            fromStatus: 'Active',
            toStatus: 'Suspended',
            occurredAt: '2026-01-02T00:00:00Z',
            reason: 'Falta de pago',
            actorName: 'Owner Admin',
          },
        ],
      }),
    )

    const result = await platformService.getUserStatusHistory('t1', 'u1')

    expect(requests).toHaveLength(1)
    expect(requests[0].method).toBe('get')
    expect(requests[0].url).toContain('/api/platform/users/u1/status-history?tenantId=t1')
    expect(result.items).toHaveLength(1)
    expect(result.items[0].toStatus).toBe('Suspended')
  })
})
