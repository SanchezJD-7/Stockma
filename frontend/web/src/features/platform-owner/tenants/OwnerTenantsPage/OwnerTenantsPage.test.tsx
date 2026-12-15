import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useNotify } from '../../../../shared/notify/notify'
import { MONTHS_ES } from '../../../../shared/utils/date'
import { Toaster } from '../../../../styles/components/Toaster'
import type {
  PlatformTenantListItem,
  PlatformTenantsFilters,
  PlatformTenantsResponse,
  TenantStatus,
} from '../../api/platform-service'
import { OwnerTenantsPage } from './OwnerTenantsPage'

const MOCK_ITEMS: PlatformTenantListItem[] = [
  {
    id: 'm1',
    name: 'La Trattoria',
    status: 'Active',
    plan: 'Intermedio',
    businessType: 'Supermercado',
    details: {
      city: 'Bogotá',
      contactPhone: '+57 300 111 2233',
      adminName: 'María López',
      adminEmail: 'maria@latrattoria.co',
      usersCount: 4,
      generatedRevenue: 0,
      createdAt: '2026-10-01T10:00:00Z',
      updatedAt: '2026-12-10T15:00:00Z',
      lastActivityAt: '2026-12-10T14:30:00Z',
    },
  },
  {
    id: 'm2',
    name: 'Clínica Dental Sonrisa',
    status: 'Active',
    plan: 'Avanzado',
    businessType: 'Droguerías',
    details: {
      city: 'Medellín',
      contactPhone: '+57 301 222 3344',
      adminName: 'Carlos Pérez',
      adminEmail: 'admin@sonrisa.co',
      usersCount: 8,
      generatedRevenue: 0,
      createdAt: '2026-09-15T10:00:00Z',
      updatedAt: '2026-12-09T11:00:00Z',
      lastActivityAt: '2026-12-09T10:45:00Z',
    },
  },
  {
    id: 'm3',
    name: 'Taller Mecánico Rápido',
    status: 'Trial',
    plan: null,
    businessType: 'Veterinaria',
    details: {
      city: null,
      contactPhone: '',
      adminName: 'Juan Ruiz',
      adminEmail: '',
      usersCount: 2,
      generatedRevenue: 0,
      createdAt: '2026-11-20T10:00:00Z',
      updatedAt: '2026-12-08T09:00:00Z',
      lastActivityAt: null,
    },
  },
  {
    id: 'm4',
    name: 'Hotel Casa Blanca',
    status: 'Active',
    plan: 'Personalizado',
    businessType: 'Supermercado',
    details: {
      city: 'Cartagena',
      contactPhone: '+57 303 444 5566',
      adminName: 'Ana Torres',
      adminEmail: 'ana@casablanca.co',
      usersCount: 12,
      generatedRevenue: 0,
      createdAt: '2026-08-01T10:00:00Z',
      updatedAt: '2026-12-11T12:00:00Z',
      lastActivityAt: '2026-12-11T11:50:00Z',
    },
  },
  {
    id: 'm5',
    name: 'Gimnasio FitLife',
    status: 'Suspended',
    plan: 'Intermedio',
    businessType: 'Droguerías',
    details: {
      city: 'Barranquilla',
      contactPhone: '+57 304 555 6677',
      adminName: 'Pedro Gómez',
      adminEmail: 'pedro@fitlife.co',
      usersCount: 3,
      generatedRevenue: 0,
      createdAt: '2026-07-10T10:00:00Z',
      updatedAt: '2026-11-30T18:00:00Z',
      lastActivityAt: '2026-11-30T17:40:00Z',
    },
  },
  {
    id: 'm6',
    name: 'Cafetería Aroma',
    status: 'Active',
    plan: 'Básico',
    businessType: 'Veterinaria',
    details: {
      city: 'Bogotá',
      contactPhone: '+57 305 666 7788',
      adminName: 'Laura Díaz',
      adminEmail: 'laura@aroma.co',
      usersCount: 2,
      generatedRevenue: 0,
      createdAt: '2026-10-20T10:00:00Z',
      updatedAt: '2026-12-10T08:00:00Z',
      lastActivityAt: '2026-12-10T07:45:00Z',
    },
  },
  {
    id: 'm7',
    name: 'Librería Central',
    status: 'Trial',
    plan: 'Básico',
    businessType: 'Supermercado',
    details: {
      city: 'Bogotá',
      contactPhone: '+57 306 777 8899',
      adminName: 'Sofía Méndez',
      adminEmail: 'sofia@libreriacentral.co',
      usersCount: 1,
      generatedRevenue: 0,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-05T10:00:00Z',
      lastActivityAt: '2026-12-05T09:30:00Z',
    },
  },
  {
    id: 'm8',
    name: 'Spa Relajarte',
    status: 'Active',
    plan: 'Intermedio',
    businessType: 'Droguerías',
    details: {
      city: 'Medellín',
      contactPhone: '+57 307 888 9900',
      adminName: 'Camila Ríos',
      adminEmail: 'camila@relajarte.co',
      usersCount: 5,
      generatedRevenue: 0,
      createdAt: '2026-09-01T10:00:00Z',
      updatedAt: '2026-12-07T16:00:00Z',
      lastActivityAt: '2026-12-07T15:20:00Z',
    },
  },
  {
    id: 'm9',
    name: 'Ferretería El Tornillo',
    status: 'Active',
    plan: 'Básico',
    businessType: 'Veterinaria',
    details: {
      city: 'Cali',
      contactPhone: '+57 308 999 0011',
      adminName: 'Diego Castro',
      adminEmail: 'diego@eltornillo.co',
      usersCount: 3,
      generatedRevenue: 0,
      createdAt: '2026-06-15T10:00:00Z',
      updatedAt: '2026-12-06T13:00:00Z',
      lastActivityAt: '2026-12-06T12:10:00Z',
    },
  },
  {
    id: 'm10',
    name: 'Veterinaria Huellitas',
    status: 'Trial',
    plan: 'Intermedio',
    businessType: 'Veterinaria',
    details: {
      city: 'Bogotá',
      contactPhone: '+57 309 000 1122',
      adminName: 'Valentina Mora',
      adminEmail: 'vale@huellitas.co',
      usersCount: 4,
      generatedRevenue: 0,
      createdAt: '2026-11-25T10:00:00Z',
      updatedAt: '2026-12-03T10:00:00Z',
      lastActivityAt: '2026-12-03T09:00:00Z',
    },
  },
  {
    id: 'm11',
    name: 'Panadería La Espiga',
    status: 'Active',
    plan: 'Básico',
    businessType: 'Supermercado',
    details: {
      city: 'Bucaramanga',
      contactPhone: '+57 310 111 2233',
      adminName: 'Andrés León',
      adminEmail: 'andres@laespiga.co',
      usersCount: 2,
      generatedRevenue: 0,
      createdAt: '2026-05-01T10:00:00Z',
      updatedAt: '2026-12-02T07:00:00Z',
      lastActivityAt: '2026-12-02T06:30:00Z',
    },
  },
  {
    id: 'm12',
    name: 'Academia Nova',
    status: 'Suspended',
    plan: 'Avanzado',
    businessType: 'Droguerías',
    details: {
      city: 'Bogotá',
      contactPhone: '+57 311 222 3344',
      adminName: 'Ricardo Peña',
      adminEmail: 'ricardo@nova.edu.co',
      usersCount: 10,
      generatedRevenue: 0,
      createdAt: '2026-04-10T10:00:00Z',
      updatedAt: '2026-10-15T10:00:00Z',
      lastActivityAt: '2026-10-15T09:00:00Z',
    },
  },
]

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function statusLabel(status: TenantStatus) {
  if (status === 'Active') return 'Activo'
  if (status === 'Trial') return 'En prueba'
  return 'Suspendido'
}

function tenantActivity(item: PlatformTenantListItem) {
  return item.details.lastActivityAt ?? item.details.createdAt
}

function buildResponse(filters: PlatformTenantsFilters): PlatformTenantsResponse {
  const search = normalizeText((filters.search ?? '').trim())
  const from = filters.from ? String(filters.from).slice(0, 10) : ''
  const to = filters.to ? String(filters.to).slice(0, 10) : ''

  const items = MOCK_ITEMS.filter((item) => {
    if (search.length >= 3) {
      const haystack = normalizeText(
        [item.name, item.details.adminName ?? '', item.details.adminEmail ?? ''].join(' '),
      )
      if (!haystack.includes(search)) return false
    }
    if (filters.status && filters.status.length > 0 && !filters.status.includes(item.status))
      return false
    if (filters.plan && filters.plan.length > 0 && !filters.plan.includes(item.plan ?? ''))
      return false
    if (
      filters.businessType &&
      filters.businessType.length > 0 &&
      !filters.businessType.includes(item.businessType ?? '')
    )
      return false
    const created = String(item.details.createdAt).slice(0, 10)
    if (from && created < from) return false
    if (to && created > to) return false
    return true
  })

  items.sort((a, b) => {
    if (filters.sort === 'name_asc') return a.name.localeCompare(b.name, 'es')
    if (filters.sort === 'created_asc') return tenantActivity(a).localeCompare(tenantActivity(b))
    return tenantActivity(b).localeCompare(tenantActivity(a))
  })

  const byStatus = Object.entries(
    items.reduce<Record<string, number>>((acc, item) => {
      const key = statusLabel(item.status)
      acc[key] = (acc[key] ?? 0) + 1
      return acc
    }, {}),
  ).map(([label, count]) => ({ label, count }))

  const byPlan = Object.entries(
    items.reduce<Record<string, number>>((acc, item) => {
      const key = item.plan ?? 'Sin plan'
      acc[key] = (acc[key] ?? 0) + 1
      return acc
    }, {}),
  ).map(([label, count]) => ({ label, count }))

  const byBusinessType = Object.entries(
    items.reduce<Record<string, number>>((acc, item) => {
      const key = item.businessType ?? 'Sin rubro'
      acc[key] = (acc[key] ?? 0) + 1
      return acc
    }, {}),
  ).map(([label, count]) => ({ label, count }))

  const pageSize = filters.pageSize ?? 10
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const page = Math.min(Math.max(1, filters.page ?? 1), totalPages)
  const start = (page - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    pagination: { page, pageSize, totalItems, totalPages },
    charts: { byStatus, byPlan, byBusinessType },
  }
}

const getTenantsMock = vi.hoisted(() => vi.fn())

vi.mock('../../api/platform-service', () => {
  return {
    default: class PlatformService {
      getTenants = getTenantsMock
    },
  }
})

vi.mock('chart.js', () => {
  class Chart {
    static register() {}
    destroy() {}
  }
  return {
    ArcElement: {},
    BarController: {},
    BarElement: {},
    CategoryScale: {},
    Chart,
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

function getApplyButton() {
  return screen.getByRole('button', { name: /aplicar filtros/i }) as HTMLButtonElement
}

function renderPage() {
  render(
    <>
      <OwnerTenantsPage />
      <Toaster />
    </>,
  )
}

function clearToasts() {
  act(() => useNotify.setState({ toasts: [] }))
}

beforeEach(() => {
  clearToasts()
  getTenantsMock.mockReset()
  getTenantsMock.mockImplementation(async (filters: PlatformTenantsFilters) =>
    buildResponse(filters),
  )
})

function getGroupTrigger() {
  return screen.getByRole('button', { name: /ordenar y filtrar/i })
}

function openGroupFilter() {
  fireEvent.click(getGroupTrigger())
  return screen.getByRole('listbox')
}

function openPicker(name: RegExp) {
  const trigger = screen.getByRole('button', { name })
  fireEvent.click(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  return trigger
}

function pickDay(dialogName: RegExp, target: Date) {
  const menu = screen.getByRole('dialog', { name: dialogName })
  const wanted = `${target.getDate()} de ${MONTHS_ES[target.getMonth()]} del ${target.getFullYear()}`

  for (let guard = 0; guard < 36; guard += 1) {
    if (within(menu).queryByRole('button', { name: wanted })) break
    const [monthName, yearText] = (within(menu).getByText(/^\w+ \d{4}$/).textContent ?? '').split(
      ' ',
    )
    const current = Number(yearText) * 12 + MONTHS_ES.indexOf(monthName)
    const wantedPosition = target.getFullYear() * 12 + target.getMonth()
    fireEvent.click(
      within(menu).getByRole('button', {
        name: current < wantedPosition ? 'Mes siguiente' : 'Mes anterior',
      }),
    )
  }

  fireEvent.click(within(menu).getByRole('button', { name: wanted }))
}

function setRange(from: Date, to: Date) {
  openPicker(/^fecha desde/i)
  pickDay(/seleccionar fecha desde/i, from)
  openPicker(/^fecha hasta/i)
  pickDay(/seleccionar fecha hasta/i, to)
}

describe('OwnerTenantsPage', () => {
  it('carga tenants del back, abre el detalle al hacer click y formatea las fechas', async () => {
    renderPage()

    const name = await screen.findByText('La Trattoria')
    expect(screen.getByText('1 de Octubre del 2026')).toBeTruthy()
    expect(screen.queryByText('Ver detalle')).toBeNull()

    const row = name.closest('tr')
    if (!row) throw new Error('No row')
    fireEvent.click(row)

    const dialog = await screen.findByRole('dialog', { name: /detalle de tenant/i })
    expect(within(dialog).getByText(/maria@latrattoria.co/)).toBeTruthy()
    expect(within(dialog).getByText('1 de Octubre del 2026')).toBeTruthy()
    const d = new Date('2026-12-10T14:30:00Z')
    const h = d.getHours()
    const m = String(d.getMinutes()).padStart(2, '0')
    const suffix = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 === 0 ? 12 : h % 12
    const day = d.getDate()
    const months = [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre',
    ]
    expect(
      within(dialog).getByText(
        `${day} de ${months[d.getMonth()]} del ${d.getFullYear()} ${h12}:${m} ${suffix}`,
      ),
    ).toBeTruthy()

    const action = within(dialog).getByRole('button', {
      name: /dar de baja al tenant/i,
    }) as HTMLButtonElement
    expect(action.disabled).toBe(false)
    fireEvent.click(action)
    expect(await screen.findByRole('dialog', { name: /detalle de tenant/i })).toBeTruthy()
  })

  it('muestra el stack de botones de recuperación cuando el tenant está suspendido', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    fireEvent.change(screen.getByLabelText(/buscar por negocio o administrador/i), {
      target: { value: 'gimnasio' },
    })
    fireEvent.click(getApplyButton())

    const name = await screen.findByText('Gimnasio FitLife')
    const row = name.closest('tr')
    if (!row) throw new Error('No row')
    fireEvent.click(row)

    const dialog = await screen.findByRole('dialog', { name: /detalle de tenant/i })
    const extend = within(dialog).getByRole('button', {
      name: /extender plazo de pago 3 días más/i,
    })
    const cancelAccess = within(dialog).getByRole('button', { name: /^cancelar acceso$/i })
    const cancelAndRemove = within(dialog).getByRole('button', {
      name: /cancelar acceso y dar de baja/i,
    })

    expect((extend as HTMLButtonElement).disabled).toBe(false)
    expect((cancelAccess as HTMLButtonElement).disabled).toBe(false)
    expect((cancelAndRemove as HTMLButtonElement).disabled).toBe(false)
    expect(within(dialog).queryByRole('button', { name: /dar de baja al tenant/i })).toBeNull()
  })

  it('filtra por búsqueda (3+ chars), mantiene aplicar deshabilitado sin cambios y limpia filtros', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    expect(getApplyButton().disabled).toBe(true)

    fireEvent.change(screen.getByLabelText(/buscar por negocio o administrador/i), {
      target: { value: 'al' },
    })
    fireEvent.click(getApplyButton())
    expect(screen.getByText('La Trattoria')).toBeTruthy()

    fireEvent.change(screen.getByLabelText(/buscar por negocio o administrador/i), {
      target: { value: 'clin' },
    })
    fireEvent.click(getApplyButton())
    await waitFor(() => {
      expect(screen.queryByText('La Trattoria')).toBeNull()
      expect(screen.getByText('Clínica Dental Sonrisa')).toBeTruthy()
    })
    expect(getApplyButton().disabled).toBe(true)
    expect(screen.queryByRole('button', { name: /quitar filtro búsqueda/i })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /limpiar filtros/i }))
    await waitFor(() => {
      expect(screen.getByText('La Trattoria')).toBeTruthy()
    })
  })

  it('selecciona filtros, muestra chips removibles y actualiza el listado', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    const listbox = openGroupFilter()
    expect(getGroupTrigger().textContent).toContain('Más reciente')
    expect(getGroupTrigger().textContent).not.toContain('+')

    fireEvent.click(within(listbox).getByRole('option', { name: 'Básico' }))
    fireEvent.click(within(listbox).getByRole('option', { name: 'Activo' }))
    expect(getGroupTrigger().textContent).toContain('Más reciente')
    expect(getGroupTrigger().textContent).not.toContain('+')

    expect(screen.getByRole('button', { name: /quitar filtro plan: básico/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /quitar filtro estado: activo/i })).toBeTruthy()

    fireEvent.click(getApplyButton())

    await waitFor(() => {
      expect(screen.getByText('Cafetería Aroma')).toBeTruthy()
      expect(screen.queryByText('La Trattoria')).toBeNull()
      expect(screen.queryByText('Librería Central')).toBeNull()
    })

    const statusChip = screen.getByRole('button', { name: /quitar filtro estado: activo/i })
    const planChip = screen.getByRole('button', { name: /quitar filtro plan: básico/i })
    expect(statusChip).toBeTruthy()
    expect(planChip).toBeTruthy()

    fireEvent.click(statusChip)
    expect(screen.queryByRole('button', { name: /quitar filtro estado: activo/i })).toBeNull()
    expect(screen.getByRole('button', { name: /quitar filtro plan: básico/i })).toBeTruthy()
    expect(screen.queryByText('Librería Central')).toBeNull()
    expect(getApplyButton().disabled).toBe(false)

    fireEvent.click(getApplyButton())
    await waitFor(() => {
      expect(screen.getByText('Librería Central')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: /quitar filtro plan: básico/i }))
    expect(getApplyButton().disabled).toBe(false)
    fireEvent.click(getApplyButton())
    await waitFor(() => {
      expect(screen.getByText('La Trattoria')).toBeTruthy()
    })
  })

  it('aplica el rango de fechas sin mostrarlo como chip', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    const fromTrigger = openPicker(/^fecha desde/i)
    pickDay(/seleccionar fecha desde/i, new Date(2026, 11, 1))
    expect(fromTrigger.textContent).toContain('1 de Diciembre del 2026')
    expect(fromTrigger.getAttribute('aria-expanded')).toBe('false')

    const toTrigger = openPicker(/^fecha hasta/i)
    fireEvent.click(
      within(screen.getByRole('dialog', { name: /seleccionar fecha hasta/i })).getByRole('button', {
        name: 'Hoy',
      }),
    )
    expect(toTrigger.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(getApplyButton())

    await waitFor(() => {
      expect(screen.getByText('Librería Central')).toBeTruthy()
      expect(screen.queryByText('La Trattoria')).toBeNull()
    })

    expect(screen.queryByRole('button', { name: /quitar filtro desde/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /quitar filtro hasta/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /quitar filtro/i })).toBeNull()
  })

  it('valida el rango de fechas antes de aplicar el filtro', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    const today = new Date()
    const past = new Date(today)
    past.setDate(past.getDate() - 10)
    const future = new Date(today)
    future.setDate(future.getDate() + 5)

    const orderingError =
      'La fecha desde debe ser anterior a la fecha hasta (mínimo un día de diferencia).'

    setRange(today, today)
    fireEvent.click(getApplyButton())
    expect(screen.getByRole('alert').textContent).toContain(orderingError)
    expect(screen.getByText('La Trattoria')).toBeTruthy()
    clearToasts()

    setRange(today, past)
    fireEvent.click(getApplyButton())
    expect(screen.getByRole('alert').textContent).toContain(orderingError)
    clearToasts()

    setRange(past, future)
    fireEvent.click(getApplyButton())
    expect(screen.getByRole('alert').textContent).toContain(
      'La fecha hasta no puede ser posterior a la fecha actual.',
    )

    expect(getApplyButton().disabled).toBe(true)
    expect(screen.getByText('La Trattoria')).toBeTruthy()
    clearToasts()

    setRange(new Date(2026, 11, 1), today)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(getApplyButton())
    await waitFor(() => {
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.getByText('Librería Central')).toBeTruthy()
      expect(screen.queryByText('La Trattoria')).toBeNull()
    })
  })

  it('deja "Aplicar filtros" deshabilitado hasta tener las dos fechas', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    fireEvent.change(screen.getByLabelText(/buscar por negocio o administrador/i), {
      target: { value: 'clin' },
    })
    expect(getApplyButton().disabled).toBe(false)

    openPicker(/^fecha desde/i)
    pickDay(/seleccionar fecha desde/i, new Date(2026, 11, 1))
    expect(getApplyButton().disabled).toBe(true)

    openPicker(/^fecha hasta/i)
    pickDay(/seleccionar fecha hasta/i, new Date(2026, 11, 5))
    expect(getApplyButton().disabled).toBe(false)

    openPicker(/^fecha desde/i)
    fireEvent.click(
      within(screen.getByRole('dialog', { name: /seleccionar fecha desde/i })).getByRole('button', {
        name: 'Limpiar',
      }),
    )
    expect(getApplyButton().disabled).toBe(true)
  })

  it('pagina el listado y muestra la segunda página', async () => {
    renderPage()
    await screen.findByText('La Trattoria')

    fireEvent.click(screen.getByRole('button', { name: '2' }))
    await waitFor(() => {
      expect(screen.getByText('Academia Nova')).toBeTruthy()
      expect(screen.queryByText('La Trattoria')).toBeNull()
    })
  })

  it('muestra estado vacío cuando no hay resultados', async () => {
    getTenantsMock.mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
      charts: { byStatus: [], byPlan: [], byBusinessType: [] },
    })
    renderPage()

    expect(await screen.findByText('No hay tenants que coincidan con los filtros.')).toBeTruthy()
    expect(screen.queryByText(/cargando/i)).toBeNull()
  })

  it('muestra error por toast cuando falla la carga y no muestra mensajes de carga', async () => {
    getTenantsMock.mockRejectedValueOnce(new Error('boom'))
    renderPage()

    expect((await screen.findByRole('alert')).textContent).toContain(
      'No se pudieron cargar los tenants. Intenta de nuevo.',
    )
    expect(screen.queryByText(/cargando/i)).toBeNull()
  })
})
