import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { OwnerActivityPage } from './OwnerActivityPage'

const getActivityMock = vi.hoisted(() => vi.fn())
const notifyErrorMock = vi.hoisted(() => vi.fn())

vi.mock('../../api/platform-service', () => {
  return {
    default: class PlatformService {
      getActivity = getActivityMock
    },
  }
})

vi.mock('../../../../shared/notify/notify', () => ({
  notify: { error: notifyErrorMock, success: vi.fn() },
  useNotify: () => ({ error: notifyErrorMock, success: vi.fn() }),
}))

const response = {
  items: [
    {
      id: 'a1',
      action: 'Usuario registrado',
      tenantName: 'Acme',
      detail: 'Se registró un usuario',
      actor: 'Owner',
      occurredAt: '2026-12-28T09:30:00Z',
      icon: 'user-registered',
    },
  ],
  pagination: { page: 1, pageSize: 12, totalItems: 1, totalPages: 1 },
}

describe('OwnerActivityPage', () => {
  beforeEach(() => {
    getActivityMock.mockReset()
    notifyErrorMock.mockReset()
  })

  it('renderiza actividad y consulta la primera página', async () => {
    getActivityMock.mockResolvedValue(response)
    render(<OwnerActivityPage />)

    expect(await screen.findByText('Registro de actividad')).toBeTruthy()
    expect(screen.getByText('Usuario registrado')).toBeTruthy()
    expect(screen.getByText('Acme')).toBeTruthy()
    expect(screen.getByText('Se registró un usuario')).toBeTruthy()
    expect(screen.getByText(/Responsable:/)).toBeTruthy()
    expect(screen.getByText(/Owner/)).toBeTruthy()

    await waitFor(() => {
      expect(getActivityMock).toHaveBeenCalledTimes(1)
    })
    expect(getActivityMock.mock.calls[0][0]).toMatchObject({ page: 1, pageSize: 12 })
  })

  it('muestra estado vacío cuando no hay registros', async () => {
    getActivityMock.mockResolvedValue({
      items: [],
      pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 },
    })
    render(<OwnerActivityPage />)

    expect(await screen.findByText('Sin registro de actividad')).toBeTruthy()
  })

  it('muestra mensaje de filtros cuando aplica filtros y no hay resultados', async () => {
    getActivityMock.mockResolvedValue({
      items: [],
      pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 },
    })
    render(<OwnerActivityPage />)
    await screen.findByText('Sin registro de actividad')

    fireEvent.change(screen.getByLabelText('Buscar por evento o tenant'), {
      target: { value: 'Acme' },
    })
    fireEvent.click(screen.getByRole('button', { name: /aplicar filtros/i }))

    await waitFor(() => {
      expect(getActivityMock).toHaveBeenCalledTimes(2)
    })
    expect(getActivityMock.mock.calls[1][0]).toMatchObject({ search: 'Acme', page: 1 })
    expect(await screen.findByText('No hay eventos que coincidan con los filtros')).toBeTruthy()
  })

  it('limpia filtros y vuelve a consultar', async () => {
    getActivityMock.mockResolvedValue({
      items: [],
      pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 },
    })
    render(<OwnerActivityPage />)
    await screen.findByText('Sin registro de actividad')

    fireEvent.change(screen.getByLabelText('Buscar por evento o tenant'), {
      target: { value: 'Acme' },
    })
    fireEvent.click(screen.getByRole('button', { name: /aplicar filtros/i }))
    await waitFor(() => expect(getActivityMock).toHaveBeenCalledTimes(2))

    fireEvent.click(screen.getByRole('button', { name: /limpiar filtros/i }))
    await waitFor(() => expect(getActivityMock).toHaveBeenCalledTimes(3))
    expect(getActivityMock.mock.calls[2][0]).toMatchObject({ search: undefined, page: 1 })
  })

  it('notifica error cuando falla la carga', async () => {
    getActivityMock.mockRejectedValue(new Error('boom'))
    render(<OwnerActivityPage />)

    await waitFor(() => {
      expect(notifyErrorMock).toHaveBeenCalledWith('No se pudo cargar la actividad')
    })
    expect(await screen.findByText('Sin registro de actividad')).toBeTruthy()
  })

  it('cambia de página', async () => {
    getActivityMock
      .mockResolvedValueOnce({
        items: [{ ...response.items[0] }],
        pagination: { page: 1, pageSize: 12, totalItems: 13, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        items: [{ ...response.items[0], id: 'a2' }],
        pagination: { page: 2, pageSize: 12, totalItems: 13, totalPages: 2 },
      })
    render(<OwnerActivityPage />)
    await screen.findByText('Usuario registrado')

    fireEvent.click(screen.getByRole('button', { name: /página siguiente/i }))
    await waitFor(() => expect(getActivityMock).toHaveBeenCalledTimes(2))
    expect(getActivityMock.mock.calls[1][0]).toMatchObject({ page: 2 })
  })
})
