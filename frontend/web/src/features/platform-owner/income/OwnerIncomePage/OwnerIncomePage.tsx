import { useEffect, useState } from 'react'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined'
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined'
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { formatCompactNumber } from '../../../../shared/utils/number'
import { formatLongDate, validateDateRange } from '../../../../shared/utils/date'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import {
  ChipButton,
  PrimaryButton,
  LinkButton,
  ExportButton,
} from '../../../../styles/components/buttons.styles'
import { OwnerStatCards } from '../../components/OwnerStatCards/OwnerStatCards'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import PlatformService from '../../api/platform-service'
import type { PlatformIncomeResponse } from '../../api/platform-service'
import {
  INCOME_CHART_METHOD_LABEL,
  INCOME_CHART_STATUS_LABEL,
  INCOME_DEFAULT_DRAFT,
  INCOME_METHOD_LABEL,
  INCOME_PERIOD_LABEL,
  INCOME_STATUS_LABEL,
  formatCop,
  getIncomeColumns,
  sameIncomeDraft,
  toIncomeApiFilters,
  type IncomeChipField,
  type IncomeDraftFilters,
  type IncomeFilterChip,
} from '../income.constants'
import { OwnerChartCard } from '../../../../shared/components/OwnerChartCard/OwnerChartCard'
import { IncomeGroupedFilter } from './IncomeGroupedFilter'
import { ExportIncomeModal } from './ExportIncomeModal'
import './OwnerIncomePage.css'

const PAGE_SIZE = 10
const platformService = new PlatformService()

const EMPTY_RESPONSE: PlatformIncomeResponse = {
  summary: {
    totalReceivedCop: 0,
    completedCount: 0,
    pendingCount: 0,
    pendingAmountCop: 0,
    movementCount: 0,
  },
  items: [],
  charts: { evolution: [], byMethod: [], byStatus: [] },
  pagination: { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 },
}

function buildChips(draft: IncomeDraftFilters): IncomeFilterChip[] {
  const chips: IncomeFilterChip[] = []
  draft.statuses.forEach((value) =>
    chips.push({
      key: `status-${value}`,
      field: 'statuses',
      value,
      label: `Estado: ${INCOME_STATUS_LABEL[value]}`,
    }),
  )
  draft.methods.forEach((value) =>
    chips.push({
      key: `method-${value}`,
      field: 'methods',
      value,
      label: `Método: ${INCOME_METHOD_LABEL[value]}`,
    }),
  )
  if (draft.period !== 'all')
    chips.push({
      key: `period-${draft.period}`,
      field: 'period',
      label: `Periodo: ${INCOME_PERIOD_LABEL[draft.period]}`,
    })
  return chips
}

export function OwnerIncomePage() {
  const [draft, setDraft] = useState<IncomeDraftFilters>(INCOME_DEFAULT_DRAFT)
  const [applied, setApplied] = useState<IncomeDraftFilters>(INCOME_DEFAULT_DRAFT)
  const [rejectedDateKey, setRejectedDateKey] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<PlatformIncomeResponse>(EMPTY_RESPONSE)
  const [isLoading, setIsLoading] = useState(true)
  const [exportOpen, setExportOpen] = useState(false)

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
      .getIncome(toIncomeApiFilters(applied, page), controller.signal)
      .then((response) => {
        if (cancelled) return
        setData(response)
        if (response.pagination.page !== page) setPage(response.pagination.page)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudieron cargar los ingresos. Intenta de nuevo.')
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
  const applyDisabled =
    sameIncomeDraft(draft, applied) || incompleteRange || dateKey === rejectedDateKey
  const applyFilters = () => {
    const error = validateDateRange(draft.from, draft.to)
    if (error) {
      setRejectedDateKey(dateKey)
      notify.error(error)
      return
    }
    setRejectedDateKey('')
    setPage(1)
    setApplied({ ...draft, statuses: [...draft.statuses], methods: [...draft.methods] })
  }
  const clearFilters = () => {
    setRejectedDateKey('')
    setDraft({ ...INCOME_DEFAULT_DRAFT })
    setApplied({ ...INCOME_DEFAULT_DRAFT })
    setPage(1)
  }
  const removeChip = (field: IncomeChipField, value?: string) => {
    const next: IncomeDraftFilters = {
      ...draft,
      statuses: [...draft.statuses],
      methods: [...draft.methods],
    }
    if (field === 'statuses') next.statuses = next.statuses.filter((item) => item !== value)
    if (field === 'methods') next.methods = next.methods.filter((item) => item !== value)
    if (field === 'period') {
      next.period = 'all'
      next.from = ''
      next.to = ''
    }
    setDraft(next)
  }
  const chips = buildChips(draft)
  const onDateFromChange = (value: string) =>
    setDraft((prev) => ({ ...prev, from: value, period: 'all' }))
  const onDateToChange = (value: string) =>
    setDraft((prev) => ({ ...prev, to: value, period: 'all' }))

  return (
    <section className='owner-income'>
      <PageHeader title='Ingresos' subtitle='Seguimiento de cobros y conciliación por tenant.' />
      <OwnerStatCards
        items={[
          {
            key: 'total',
            label: 'Total recibido',
            value: formatCompactNumber(data.summary.totalReceivedCop),
            meta: 'Recaudado en pagos completados',
          },
          {
            key: 'completed',
            label: 'Pagos completados',
            value: data.summary.completedCount,
            meta: 'Cobros acreditados',
          },
          {
            key: 'pending',
            label: 'Pendientes',
            value: data.summary.pendingCount,
            meta: `${formatCompactNumber(data.summary.pendingAmountCop)} en cobros pendientes`,
          },
          {
            key: 'movements',
            label: 'Movimientos',
            value: data.summary.movementCount,
            meta: 'Pagos en el filtro actual',
          },
        ]}
      />
      <div className='owner-income__panel'>
        <DataTable
          title='Historial de pagos'
          icon={<PaymentsOutlinedIcon aria-hidden='true' />}
          loading={isLoading}
          action={
            <div className='owner-income__table-actions'>
              <LinkButton type='button' className='owner-income__clear-btn' onClick={clearFilters}>
                Limpiar filtros
              </LinkButton>
              <ExportButton
                type='button'
                className='owner-income__export-btn'
                onClick={() => setExportOpen(true)}
              >
                <FileDownloadIcon aria-hidden='true' fontSize='small' />
                Exportar reporte
              </ExportButton>
            </div>
          }
          toolbar={
            <div className='owner-income__filters'>
              <div className='owner-income__toolbar'>
                <input
                  className='owner-income__input'
                  aria-label='Buscar por tenant o referencia'
                  value={draft.search}
                  onChange={(event) => setDraft({ ...draft, search: event.target.value })}
                  placeholder='Buscar por tenant o referencia'
                />
                <IncomeGroupedFilter draft={draft} onChange={setDraft} />
                <DatePicker
                  label='Fecha desde'
                  value={draft.from}
                  placeholder='Seleccionar'
                  onChange={onDateFromChange}
                />
                <DatePicker
                  label='Fecha hasta'
                  value={draft.to}
                  placeholder='Seleccionar'
                  onChange={onDateToChange}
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
                <div className='owner-income__chips'>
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
          columns={getIncomeColumns()}
          rows={data.items}
          rowKey={(row) => row.id}
          emptyMessage='No hay pagos que coincidan con los filtros'
          pagination={{
            page: data.pagination.page,
            totalPages: Math.max(1, data.pagination.totalPages),
            onPageChange: setPage,
          }}
        />
      </div>

      <div className='owner-income__charts'>
        <OwnerChartCard
          type='line'
          title='Evolución de ingresos'
          icon={<ShowChartOutlinedIcon fontSize='inherit' />}
          labels={data.charts.evolution.map((point) => {
            const d = new Date(point.date)
            if (Number.isNaN(d.getTime())) return formatLongDate(point.date)
            return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
          })}
          values={data.charts.evolution.map((point) => point.amountCop)}
          tooltipLabel={(value) => `Ingresos: ${formatCop(value)} COP`}
          yTickFormatter={(value) => formatCop(value)}
        />
        <OwnerChartCard
          type='doughnut'
          title='Ingresos por método de pago'
          icon={<DonutLargeOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byMethod.map(
            (point) => INCOME_CHART_METHOD_LABEL[point.label] ?? point.label,
          )}
          values={data.charts.byMethod.map((point) => point.amountCop)}
          valueFormatter={(label, value) => `${label}: ${formatCop(value)} COP`}
        />
        <OwnerChartCard
          type='doughnut'
          title='Estado de los pagos'
          icon={<RuleOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byStatus.map(
            (point) => INCOME_CHART_STATUS_LABEL[point.label] ?? point.label,
          )}
          values={data.charts.byStatus.map((point) => point.count)}
          valueFormatter={(label, value) => `${label}: ${value} pago${value === 1 ? '' : 's'}`}
        />
      </div>

      <ExportIncomeModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        initialFilters={applied}
      />
    </section>
  )
}
