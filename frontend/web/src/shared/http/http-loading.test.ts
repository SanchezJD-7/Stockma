import { afterEach, describe, expect, it } from 'vitest'
import { api } from './http'
import { useGlobalLoadingStore } from '../state/loading-store'
import { json, mockApi, mockPending, restoreHttp } from './http.testkit'

afterEach(() => {
  restoreHttp()
  useGlobalLoadingStore.setState({ pending: 0, visible: false })
})

describe('carga global por peticiones', () => {
  it('al terminar una petición exitosa el contador vuelve a 0', async () => {
    mockApi(json(200, { ok: true }))

    await api.get('/api/test')

    expect(useGlobalLoadingStore.getState().pending).toBe(0)
  })

  it('al fallar una petición el contador vuelve a 0', async () => {
    mockApi(json(500, { errorCode: 'ERROR' }))

    await api.get('/api/test').catch(() => undefined)

    expect(useGlobalLoadingStore.getState().pending).toBe(0)
  })

  it('una petición silenciosa no incrementa el contador', async () => {
    mockApi(json(200, { ok: true }))

    await api.get('/api/test', { silentLoading: true })

    expect(useGlobalLoadingStore.getState().pending).toBe(0)
  })

  it('dos peticiones concurrentes balancean a 0', async () => {
    mockApi(json(200, { a: 1 }), json(200, { b: 2 }))

    await Promise.all([api.get('/api/a'), api.get('/api/b')])

    expect(useGlobalLoadingStore.getState().pending).toBe(0)
  })

  it('una petición en vuelo mantiene el contador en 1', () => {
    mockPending()
    void api.get('/api/pendiente').catch(() => undefined)

    expect(useGlobalLoadingStore.getState().pending).toBe(1)
  })
})
