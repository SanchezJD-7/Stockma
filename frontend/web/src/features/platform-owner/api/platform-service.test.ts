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
