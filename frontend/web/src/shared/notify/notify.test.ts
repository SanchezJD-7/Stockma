import { beforeEach, describe, expect, it } from 'vitest'
import { TOAST_DURATION_MS, notify, useNotify } from './notify'

beforeEach(() => {
  useNotify.setState({ toasts: [] })
})

describe('notify', () => {
  it('apila un toast por llamada con su severidad y duración por defecto', () => {
    notify.error('No hay conexión con el servidor')
    notify.success('Registro completado')

    expect(
      useNotify.getState().toasts.map((toast) => [toast.severity, toast.message, toast.durationMs]),
    ).toEqual([
      ['error', 'No hay conexión con el servidor', TOAST_DURATION_MS],
      ['success', 'Registro completado', TOAST_DURATION_MS],
    ])
    expect(TOAST_DURATION_MS).toBe(6000)
  })

  it('dismiss lo saca de inmediato', () => {
    notify.error('Fallo')
    const [toast] = useNotify.getState().toasts

    useNotify.getState().dismiss(toast.id)

    expect(useNotify.getState().toasts).toHaveLength(0)
  })

  it('dismiss de un id desconocido no toca los demás', () => {
    notify.error('Fallo')
    notify.info('Dato')

    useNotify.getState().dismiss(9999)

    expect(useNotify.getState().toasts).toHaveLength(2)
  })
})
