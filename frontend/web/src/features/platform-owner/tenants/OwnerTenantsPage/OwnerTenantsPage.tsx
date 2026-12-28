import { useEffect, useState } from 'react'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined'
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined'
import StackedBarChartOutlinedIcon from '@mui/icons-material/StackedBarChartOutlined'

import PlatformService from '../../api/platform-service'
import type {
  PlatformTenantListItem,
  PlatformTenantsFilters,
  PlatformTenantsResponse,
} from '../../api/platform-service'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { notify } from '../../../../shared/notify/notify'
import { validateDateRange } from '../../../../shared/utils/date'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { ChipButton, LinkButton, PrimaryButton } from '../../../../styles/components/buttons.styles'
import { TenantDetailModal } from '../../components/TenantDetailModal/TenantDetailModal'
import { getTenantColumns, tenantStatusLabel } from '../tenants.columns'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { OwnerChartCard } from '../../../../shared/components/OwnerChartCard/OwnerChartCard'
import {
  TENANT_DEFAULT_DRAFT,
  TenantGroupedFilter,
  type TenantDraftFilters,
  type TenantSortValue,
} from './TenantGroupedFilter'
import './OwnerTenantsPage.css'

const PAGE_SIZE = 10
const platformService = new PlatformService()

const SORT_TO_API: Record<TenantSortValue, PlatformTenantsFilters['sort']> = {
  recent: 'recent',
  oldest: 'oldest',
  az: 'az',
}

function sameDraft(a: TenantDraftFilters, b: TenantDraftFilters) {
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

function toApiFilters(filters: TenantDraftFilters, page: number): PlatformTenantsFilters {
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

const EMPTY_RESPONSE: PlatformTenantsResponse = {
  items: [],
  pagination: { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 },
  charts: { byStatus: [], byPlan: [], byBusinessType: [] },
}

type ChipField = 'statuses' | 'plans' | 'businessTypes'

type FilterChip = {
  key: string
  field: ChipField
  value: string
  label: string
}

export function OwnerTenantsPage() {
  const [draft, setDraft] = useState<TenantDraftFilters>(TENANT_DEFAULT_DRAFT)
  const [applied, setApplied] = useState<TenantDraftFilters>(TENANT_DEFAULT_DRAFT)
  const [rejectedDateKey, setRejectedDateKey] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<PlatformTenantListItem | null>(null)
  const [data, setData] = useState<PlatformTenantsResponse>(EMPTY_RESPONSE)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    let ended = false
    const controller = new AbortController()
    const loading = useGlobalLoadingStore.getState()
    const finish = () => {
      if (ended) return
      ended = true
      setIsLoading(false)
      loading.end()
    }
    loading.begin()
    setIsLoading(true)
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

  const dateKey = `${draft.from}|${draft.to}`
  const incompleteRange = Boolean(draft.from) !== Boolean(draft.to)
  const applyDisabled = sameDraft(draft, applied) || incompleteRange || dateKey === rejectedDateKey

  const applyFilters = () => {
    const error = validateDateRange(draft.from, draft.to)
    if (error) {
      setRejectedDateKey(dateKey)
      notify.error(error)
      return
    }
    setRejectedDateKey('')
    setPage(1)
    setApplied({ ...draft })
  }

  const clearFilters = () => {
    setRejectedDateKey('')
    setDraft(TENANT_DEFAULT_DRAFT)
    setApplied(TENANT_DEFAULT_DRAFT)
    setPage(1)
  }

  const removeChip = (field: ChipField, value?: string) => {
    const next: TenantDraftFilters = {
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
      label: `Estado: ${tenantStatusLabel(value)}`,
    })
  })
  draft.plans.forEach((value) => {
    chips.push({ key: `plans-${value}`, field: 'plans', value, label: `Plan: ${value}` })
  })

  return (
    <section className='owner-tenants'>
      <PageHeader
        title='Tenants'
        subtitle='Gestión de tenants suscritos, búsqueda, detalle y estado de los negocios en la plataforma.'
      />

      <div className='owner-tenants__panel'>
        <DataTable
          title='Listado de tenants'
          icon={<StorefrontOutlinedIcon aria-hidden='true' />}
          loading={isLoading}
          action={
            <LinkButton type='button' onClick={clearFilters}>
              Limpiar filtros{' '}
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
                <TenantGroupedFilter draft={draft} onChange={setDraft} />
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
          columns={getTenantColumns()}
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
        <OwnerChartCard
          type='doughnut'
          title='Tenants por estado'
          icon={<DonutLargeOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byStatus.map((item) => item.label)}
          values={data.charts.byStatus.map((item) => item.count)}
        />
        <OwnerChartCard
          type='bar'
          title='Tenants por plan'
          icon={<BarChartOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byPlan.map((item) => item.label)}
          values={data.charts.byPlan.map((item) => item.count)}
        />
        <OwnerChartCard
          type='bar'
          title='Tenants por rubro'
          icon={<StackedBarChartOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byBusinessType.map((item) => item.label)}
          values={data.charts.byBusinessType.map((item) => item.count)}
        />
      </div>

      {selected ? (
        <TenantDetailModal tenant={selected} showActions onClose={() => setSelected(null)} />
      ) : null}
    </section>
  )
}
