import { act, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { notify, useNotify } from '../../shared/notify/notify'
import { Toaster } from './Toaster'

beforeEach(() => {
  useNotify.setState({ toasts: [] })
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Toaster', () => {
  it('sin avisos no pinta nada', () => {
    const { container } = render(<Toaster />)

    expect(container.innerHTML).toBe('')
  })

  it('pinta el aviso invocado con notify desde cualquier lado', () => {
    render(<Toaster />)

    act(() => notify.error('No hay conexión con el servidor'))

    expect(screen.getByRole('alert').textContent).toContain('No hay conexión con el servidor')
  })

  it('apila varios avisos y respeta el severity de cada uno', () => {
    render(<Toaster />)

    act(() => {
      notify.error('Fallo')
      notify.success('Listo')
    })

    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(2)
    expect(alerts[0].classList.contains('MuiAlert-colorError')).toBe(true)
    expect(alerts[1].classList.contains('MuiAlert-colorSuccess')).toBe(true)
  })

  it('muestra una barra de progreso lineal por alerta', () => {
    render(<Toaster />)

    act(() => notify.info('Cargando'))

    const progress = document.querySelector('.toast-progress--info')
    expect(progress).toBeTruthy()
  })

  it('se oculta automáticamente a los 6 segundos', () => {
    render(<Toaster />)

    act(() => notify.warning('Atención'))
    expect(screen.getByRole('alert')).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    // cierre suave antes de desmontar
    act(() => {
      vi.advanceTimersByTime(220)
    })

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('no muestra bot?n de cierre', () => {
    render(<Toaster />)

    act(() => notify.error('Fallo'))

    const [alert] = screen.getAllByRole('alert')
    expect(within(alert).queryByRole('button')).toBeNull()
  })
})
