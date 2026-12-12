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
