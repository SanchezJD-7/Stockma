import { Fragment, useEffect, useRef, useState } from 'react'
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import PlatformService from '../../api/platform-service'
import type {
  PlatformTenantChartPoint,
  PlatformTenantListItem,
  PlatformTenantsFilters,
  PlatformTenantsResponse,
  TenantStatus,
} from '../../api/platform-service'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { formatLongDate, todayIso } from '../../../../shared/utils/date'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { ChipButton, LinkButton, PrimaryButton } from '../../../../styles/components/buttons.styles'
import { TenantDetailModal } from '../../components/TenantDetailModal/TenantDetailModal'
import './OwnerTenantsPage.css'

ChartJS.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
)

const PAGE_SIZE = 10
const platformService = new PlatformService()

type SortValue = 'recent' | 'oldest' | 'az'

type DraftFilters = {
  search: string
  sort: SortValue
  statuses: TenantStatus[]
  plans: string[]
  businessTypes: string[]
  from: string
  to: string
}

type ChipField = 'statuses' | 'plans' | 'businessTypes'

type FilterChip = {
  key: string
  label: string
  field: ChipField
  value?: string
}

const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: 'recent', label: 'Más reciente' },
  { value: 'oldest', label: 'Más antiguo' },
  { value: 'az', label: 'A-Z' },
]

const STATUS_OPTIONS: Array<{ value: TenantStatus; label: string }> = [
  { value: 'Active', label: 'Activo' },
  { value: 'Trial', label: 'En prueba' },
  { value: 'Suspended', label: 'Suspendido' },
]

const PLAN_OPTIONS = ['Básico', 'Intermedio', 'Avanzado', 'Personalizado']

const BUSINESS_TYPE_OPTIONS = ['Droguerías', 'Supermercado', 'Veterinaria']

const DEFAULT_DRAFT: DraftFilters = {
  search: '',
  sort: 'recent',
  statuses: [],
  plans: [],
  businessTypes: [],
  from: '',
  to: '',
}

const SORT_TO_API: Record<SortValue, string> = {
  recent: 'last_activity_desc',
  oldest: 'created_asc',
  az: 'name_asc',
}

function sameDraft(a: DraftFilters, b: DraftFilters) {
  return (
    a.search === b.search &&
    a.sort === b.sort &&
    a.from === b.from &&
    a.to === b.to &&
    a.statuses.join('|') === b.statuses.join('|') &&
    a.plans.join('|') === b.plans.join('|') &&
    a.businessTypes.join('|') === b.businessTypes.join('|')
  )
}

function toggleListValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

function toApiFilters(filters: DraftFilters, page: number): PlatformTenantsFilters {
  return {
    search: filters.search.trim() || undefined,
    status: filters.statuses.length > 0 ? filters.statuses : undefined,
    plan: filters.plans.length > 0 ? filters.plans : undefined,
    businessType: filters.businessTypes.length > 0 ? filters.businessTypes : undefined,
    from: filters.from ? new Date(`${filters.from}T00:00:00`).toISOString() : undefined,
    to: filters.to ? new Date(`${filters.to}T23:59:59.999`).toISOString() : undefined,
    sort: SORT_TO_API[filters.sort],
    page,
    pageSize: PAGE_SIZE,
  }
}

function validateDateRange(from: string, to: string): string | null {
  const today = todayIso()
  if (from && from > today) return 'La fecha desde no puede ser posterior a la fecha actual.'
  if (to && to > today) return 'La fecha hasta no puede ser posterior a la fecha actual.'
  if (from && to && from >= to)
    return 'La fecha desde debe ser anterior a la fecha hasta (mínimo un día de diferencia).'
  return null
}

function statusLabel(status: TenantStatus) {
  if (status === 'Active') return 'Activo'
  if (status === 'Trial') return 'En prueba'
  return 'Suspendido'
}

function statusPillClass(status: TenantStatus) {
  if (status === 'Active') return 'owner-tenants__pill owner-tenants__pill--active'
  if (status === 'Trial') return 'owner-tenants__pill owner-tenants__pill--trial'
  return 'owner-tenants__pill owner-tenants__pill--suspended'
}

const EMPTY_RESPONSE: PlatformTenantsResponse = {
  items: [],
  pagination: { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 },
  charts: { byStatus: [], byPlan: [], byBusinessType: [] },
}

const CHART_LABELS: Record<string, string> = {
  Active: 'Activo',
  Trial: 'En prueba',
  Suspended: 'Suspendido',
}

function chartLabel(label: string) {
  return CHART_LABELS[label] ?? label
}

function getTenantPalette() {
  const styles = getComputedStyle(document.documentElement)
  const read = (name: string) => styles.getPropertyValue(name).trim()
  return [read('--brand-teal'), read('--brand-navy'), read('--brand-teal-active')]
}

function ChartCanvas({
  type,
  data,
  title,
  icon,
}: {
  type: 'doughnut' | 'bar'
  data: PlatformTenantChartPoint[]
  title: string
  icon: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef = useRef<ChartJS | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    chartRef.current?.destroy()

    const palette = getTenantPalette()
    const styles = getComputedStyle(document.documentElement)
    const muted = styles.getPropertyValue('--owner-muted').trim()
    const border = styles.getPropertyValue('--owner-border').trim()

    try {
      chartRef.current = new ChartJS(canvas, {
        type,
        data: {
          labels: data.map((point) => chartLabel(point.label)),
          datasets: [
            {
              label: title,
              data: data.map((point) => point.count),
              backgroundColor: data.map((_, index) => palette[index % palette.length]),
              borderColor: data.map((_, index) => palette[index % palette.length]),
              borderWidth: 1,
              borderRadius: type === 'bar' ? 6 : 0,
              maxBarThickness: 44,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: type === 'doughnut' ? '62%' : undefined,
          plugins: {
            legend: {
              display: type === 'doughnut',
              position: 'bottom',
              labels: {
                usePointStyle: true,
                pointStyle: 'circle',
                boxWidth: 8,
                boxHeight: 8,
                padding: 14,
                color: muted,
                font: { size: 12 },
              },
            },
          },
          scales:
            type === 'bar'
              ? {
                  x: { ticks: { color: muted }, grid: { display: false } },
                  y: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: muted },
                    grid: { color: border },
                  },
                }
              : undefined,
        },
      })
    } catch {
      chartRef.current = null
    }

    return () => {
      chartRef.current?.destroy()
      chartRef.current = null
    }
  }, [data, title, type])

  return (
    <div className='owner-tenants__chart-card'>
      <h3 className='owner-tenants__chart-title'>
        <span className='material-icons-outlined owner-tenants__chart-icon' aria-hidden='true'>
          {icon}
        </span>
        {title}
      </h3>
      <div className='owner-tenants__chart-wrap'>
        {data.length === 0 ? (
          <div className='owner-tenants__chart-empty'>Sin datos</div>
        ) : (
          <canvas ref={canvasRef} />
        )}
      </div>
    </div>
  )
}

function GroupedFilter({
  draft,
  onChange,
}: {
  draft: DraftFilters
  onChange: (next: DraftFilters) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const triggerLabel =
    SORT_OPTIONS.find((option) => option.value === draft.sort)?.label ?? 'Más reciente'

  return (
    <div
      className={`owner-tenants__select owner-tenants__group-filter${open ? ' is-open' : ''}`}
      ref={rootRef}
    >
      <button
        type='button'
        className='owner-tenants__select-trigger'
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-label='Ordenar y filtrar'
        onClick={() => setOpen((value) => !value)}
      >
        <span className='owner-tenants__select-value'>{triggerLabel}</span>
        <span className='material-icons-outlined owner-tenants__select-caret' aria-hidden='true'>
          expand_more
        </span>
      </button>
      <div
        className='owner-tenants__select-menu owner-tenants__group-menu'
        role='listbox'
        aria-multiselectable='true'
      >
        <div className='owner-tenants__select-group'>Ordenar</div>
        {SORT_OPTIONS.map((option) => {
          const isSelected = draft.sort === option.value
          return (
            <button
              key={option.value}
              type='button'
              className={`owner-tenants__select-option${isSelected ? ' is-selected' : ''}`}
              role='option'
              aria-selected={isSelected}
              onClick={() => onChange({ ...draft, sort: option.value })}
            >
              <span className='owner-tenants__select-option-label'>{option.label}</span>
            </button>
          )
        })}

        {[
          {
            title: 'Rubro',
            options: BUSINESS_TYPE_OPTIONS.map((value) => ({
              key: value,
              label: value,
              selected: draft.businessTypes.includes(value),
              toggle: () =>
                onChange({ ...draft, businessTypes: toggleListValue(draft.businessTypes, value) }),
            })),
          },
          {
            title: 'Estado',
            options: STATUS_OPTIONS.map((option) => ({
              key: option.value,
              label: option.label,
              selected: draft.statuses.includes(option.value),
              toggle: () =>
                onChange({ ...draft, statuses: toggleListValue(draft.statuses, option.value) }),
            })),
          },
          {
            title: 'Plan',
            options: PLAN_OPTIONS.map((value) => ({
              key: value,
              label: value,
              selected: draft.plans.includes(value),
              toggle: () => onChange({ ...draft, plans: toggleListValue(draft.plans, value) }),
            })),
          },
        ].map((group) => (
          <Fragment key={group.title}>
            <div className='owner-tenants__select-group'>{group.title}</div>
            {group.options.map((option) => (
              <button
                key={option.key}
                type='button'
                className={`owner-tenants__select-option${option.selected ? ' is-selected' : ''}`}
                role='option'
                aria-selected={option.selected}
                onClick={option.toggle}
              >
                <span
                  className='material-icons-outlined owner-tenants__select-check'
                  aria-hidden='true'
                >
                  {option.selected ? 'check_box' : 'check_box_outline_blank'}
                </span>
                <span className='owner-tenants__select-option-label'>{option.label}</span>
              </button>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

export function OwnerTenantsPage() {
  const [draft, setDraft] = useState<DraftFilters>(DEFAULT_DRAFT)
  const [applied, setApplied] = useState<DraftFilters>(DEFAULT_DRAFT)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<PlatformTenantListItem | null>(null)
  const [data, setData] = useState<PlatformTenantsResponse>(EMPTY_RESPONSE)

  useEffect(() => {
    let cancelled = false
    let ended = false
    const controller = new AbortController()
    const loading = useGlobalLoadingStore.getState()
    const finish = () => {
      if (ended) return
      ended = true
      loading.end()
    }
    loading.begin()
    platformService
      .getTenants(toApiFilters(applied, page), controller.signal)
      .then((response) => {
        if (cancelled) return
        setData(response)
        if (response.pagination.page !== page) setPage(response.pagination.page)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudieron cargar los tenants. Intenta de nuevo.')
        setData(EMPTY_RESPONSE)
      })
      .finally(finish)

    return () => {
      cancelled = true
      controller.abort()
      finish()
    }
  }, [applied, page])

  const incompleteRange = Boolean(draft.from) !== Boolean(draft.to)
  const applyDisabled = sameDraft(draft, applied) || incompleteRange

  const applyFilters = () => {
    const error = validateDateRange(draft.from, draft.to)
    if (error) {
      notify.error(error)
      return
    }
    setPage(1)
    setApplied({ ...draft })
  }

  const clearFilters = () => {
    setDraft(DEFAULT_DRAFT)
    setApplied(DEFAULT_DRAFT)
    setPage(1)
  }

  const removeChip = (field: ChipField, value?: string) => {
    const next: DraftFilters = {
      ...draft,
      statuses: [...draft.statuses],
      plans: [...draft.plans],
      businessTypes: [...draft.businessTypes],
    }

    if (field === 'statuses') next.statuses = next.statuses.filter((item) => item !== value)
    if (field === 'plans') next.plans = next.plans.filter((item) => item !== value)
    if (field === 'businessTypes')
      next.businessTypes = next.businessTypes.filter((item) => item !== value)

    setDraft(next)
  }

  const chips: FilterChip[] = []
  draft.businessTypes.forEach((value) => {
    chips.push({
      key: `businessTypes-${value}`,
      field: 'businessTypes',
      value,
      label: `Rubro: ${value}`,
    })
  })
  draft.statuses.forEach((value) => {
    chips.push({
      key: `statuses-${value}`,
      field: 'statuses',
      value,
      label: `Estado: ${statusLabel(value)}`,
    })
  })
  draft.plans.forEach((value) => {
    chips.push({ key: `plans-${value}`, field: 'plans', value, label: `Plan: ${value}` })
  })

  return (
    <section className='owner-tenants'>
      <div className='owner-tenants__page-head'>
        <div>
          <h1 className='owner-tenants__title'>Tenants</h1>
          <p className='owner-tenants__subtitle'>
            Gestión de tenants suscritos, búsqueda, detalle y estado de los negocios en la
            plataforma.
          </p>
        </div>
      </div>

      <div className='owner-tenants__panel'>
        <DataTable
          title='Listado de tenants'
          icon={<StorefrontOutlinedIcon aria-hidden='true' />}
          action={
            <LinkButton type='button' onClick={clearFilters}>
              Limpiar filtros
            </LinkButton>
          }
          toolbar={
            <div className='owner-tenants__filters'>
              <div className='owner-tenants__toolbar'>
                <input
                  className='owner-tenants__input'
                  aria-label='Buscar por negocio o administrador'
                  value={draft.search}
                  onChange={(event) => setDraft({ ...draft, search: event.target.value })}
                  placeholder='Buscar por negocio o administrador'
                />
                <GroupedFilter draft={draft} onChange={setDraft} />
                <DatePicker
                  label='Fecha desde'
                  value={draft.from}
                  placeholder='Seleccionar'
                  onChange={(value) => setDraft({ ...draft, from: value })}
                />
                <DatePicker
                  label='Fecha hasta'
                  value={draft.to}
                  placeholder='Seleccionar'
                  onChange={(value) => setDraft({ ...draft, to: value })}
                />
                <PrimaryButton
                  type='button'
                  onClick={applyFilters}
                  disabled={applyDisabled}
                  title={incompleteRange ? 'Selecciona la fecha desde y la fecha hasta' : undefined}
                >
                  Aplicar filtros
                </PrimaryButton>
              </div>
              {chips.length > 0 ? (
                <div className='owner-tenants__chips'>
                  {chips.map((chip) => (
                    <ChipButton
                      type='button'
                      key={chip.key}
                      aria-label={`Quitar filtro ${chip.label}`}
                      onClick={() => removeChip(chip.field, chip.value)}
                    >
                      {chip.label}
                    </ChipButton>
                  ))}
                </div>
              ) : null}
            </div>
          }
          columns={[
            {
              key: 'name',
              label: 'Tenant',
              render: (row) => <div className='owner-tenants__cell-primary'>{row.name}</div>,
            },
            { key: 'businessType', label: 'Rubro', render: (row) => row.businessType ?? '--' },
            { key: 'plan', label: 'Plan', render: (row) => row.plan ?? '--' },
            {
              key: 'status',
              label: 'Estado',
              render: (row) => (
                <span className={statusPillClass(row.status)}>{statusLabel(row.status)}</span>
              ),
            },
            {
              key: 'created',
              label: 'Fecha de alta',
              render: (row) => (
                <span className='owner-tenants__cell-date'>
                  {formatLongDate(row.details.createdAt)}
                </span>
              ),
            },
            {
              key: 'activity',
              label: 'Última actividad',
              render: (row) => (
                <span className='owner-tenants__cell-date'>
                  {formatLongDate(row.details.lastActivityAt)}
                </span>
              ),
            },
          ]}
          rows={data.items}
          rowKey={(row) => row.id}
          emptyMessage='No hay tenants que coincidan con los filtros.'
          pagination={{
            page: data.pagination.page,
            totalPages: Math.max(1, data.pagination.totalPages),
            onPageChange: setPage,
          }}
          onRowClick={(row) => setSelected(row)}
        />
      </div>

      <div className='owner-tenants__charts'>
        <ChartCanvas
          type='doughnut'
          title='Tenants por estado'
          icon='donut_large'
          data={data.charts.byStatus}
        />
        <ChartCanvas
          type='bar'
          title='Tenants por plan'
          icon='bar_chart'
          data={data.charts.byPlan}
        />
        <ChartCanvas
          type='bar'
          title='Tenants por rubro'
          icon='stacked_bar_chart'
          data={data.charts.byBusinessType}
        />
      </div>

      {selected ? (
        <TenantDetailModal tenant={selected} showActions onClose={() => setSelected(null)} />
      ) : null}
    </section>
  )
}
