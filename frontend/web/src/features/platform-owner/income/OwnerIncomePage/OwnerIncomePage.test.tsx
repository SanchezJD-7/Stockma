import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { OwnerIncomePage } from './OwnerIncomePage'

const { getIncomeMock, downloadIncomeExportMock } = vi.hoisted(() => ({
  getIncomeMock: vi.fn(),
  downloadIncomeExportMock: vi.fn(),
}))

const INCOME_RESPONSE = {
  summary: {
    totalReceivedCop: 12840000,
    completedCount: 24,
    pendingAmountCop: 1850000,
    pendingCount: 3,
    movementCount: 29,
  },
  items: [
    {
      id: 'm1',
      tenantId: 't1',
      date: '2026-05-10T14:32:00Z',
      tenantName: 'Ferretería El Tornillo',
      concept: 'Suscripción mensual - Plan Pro',
      method: 'Card',
      brand: 'Visa',
      maskedAccount: '**** 4242',
      reference: 'PAY-2026-0510',
      amountCop: 89000,
      status: 'Completed',
    },
  ],
  charts: {
    evolution: [
      { date: '2026-05-06', amountCop: 89000 },
      { date: '2026-05-10', amountCop: 178000 },
    ],
    byMethod: [
      { label: 'Card', amountCop: 178000 },
      { label: 'Transfer', amountCop: 98000 },
    ],
    byStatus: [
      { label: 'Completed', count: 24 },
      { label: 'Pending', count: 3 },
      { label: 'Failed', count: 2 },
    ],
  },
  pagination: { page: 1, pageSize: 10, totalItems: 29, totalPages: 3 },
}

vi.mock('../../api/platform-service', () => {
  class PlatformService {
    getIncome = getIncomeMock
    downloadIncomeExport = downloadIncomeExportMock
  }
  return { default: PlatformService }
})

vi.mock('chart.js', () => {
  class ChartMock {
    static register() {}
    destroy() {}
  }
  return {
    Chart: ChartMock,
    ArcElement: {},
    BarController: {},
    BarElement: {},
    CategoryScale: {},
    DoughnutController: {},
    Filler: {},
    Legend: {},
    LineController: {},
    LineElement: {},
    LinearScale: {},
    PointElement: {},
    Tooltip: {},
  }
})

describe('OwnerIncomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getIncomeMock.mockResolvedValue(INCOME_RESPONSE)
    downloadIncomeExportMock.mockResolvedValue({ blob: new Blob(['ok']), fileName: 'ingresos.pdf' })
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:mock'), revokeObjectURL: vi.fn() })
  })

  it('renderiza resumen, tabla y charts', async () => {
    render(<OwnerIncomePage />)

    expect(await screen.findByText('Ingresos')).toBeTruthy()
    expect(screen.getByText('12,8M')).toBeTruthy()
    expect(screen.getByText('Pagos completados')).toBeTruthy()
    expect(screen.getAllByText('Ferretería El Tornillo').length).toBeGreaterThan(0)
    expect(screen.getByText('Ingresos por método de pago')).toBeTruthy()
    expect(screen.getByText('Estado de los pagos')).toBeTruthy()
  })

  it('permite filtrar por estado y periodo con chips', async () => {
    render(<OwnerIncomePage />)
    await screen.findByText('Ingresos')

    fireEvent.click(screen.getByRole('button', { name: /^filtros$/i }))
    const listbox = screen.getByRole('listbox')
    fireEvent.click(within(listbox).getByRole('option', { name: /completado/i }))
    fireEvent.click(within(listbox).getByRole('option', { name: /último mes/i }))

    expect(screen.getByRole('button', { name: /quitar filtro estado: completado/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /quitar filtro periodo: último mes/i })).toBeTruthy()
  })

  it('abre modal de exportación y permite personalizar filtros', async () => {
    render(<OwnerIncomePage />)
    await screen.findByText('Ingresos')

    fireEvent.click(screen.getByRole('button', { name: /exportar reporte/i }))
    const dialog = await screen.findByRole('dialog', { name: /exportar reporte/i })

    fireEvent.change(
      within(dialog).getByLabelText(/buscar por tenant o referencia para exportar/i),
      {
        target: { value: 'Ferretería' },
      },
    )
    expect(within(dialog).getByDisplayValue('Ferretería')).toBeTruthy()
    fireEvent.click(within(dialog).getByLabelText(/pdf/i))
    expect(within(dialog).getByRole('button', { name: /descargar/i })).toBeTruthy()
  })
})
