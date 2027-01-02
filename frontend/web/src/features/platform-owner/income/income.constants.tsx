import type { DataTableColumn } from '../../../shared/components/DataTable/DataTable'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined'
import { formatLongDate } from '../../../shared/utils/date'
import type {
  PlatformIncomeFilters,
  PlatformIncomeItem,
  PlatformIncomePeriod,
  PlatformPaymentMethod,
  PlatformPaymentStatus,
} from '../api/platform-service'
import { StatusPill, type StatusPillTone } from '../components/StatusPill/StatusPill'

const INCOME_PAGE_SIZE = 10

export type IncomeDraftFilters = {
  search: string
  statuses: PlatformPaymentStatus[]
  methods: PlatformPaymentMethod[]
  period: PlatformIncomePeriod
  from: string
  to: string
}

export type IncomeChipField = 'statuses' | 'methods' | 'period'

export type IncomeFilterChip = {
  key: string
  label: string
  field: IncomeChipField
  value?: string
}

export const INCOME_STATUS_LABEL: Record<PlatformPaymentStatus, string> = {
  Completed: 'Completado',
  Pending: 'Pendiente',
  Failed: 'Fallido',
  Refunded: 'Reembolsado',
}

export const INCOME_METHOD_LABEL: Record<PlatformPaymentMethod, string> = {
  Card: 'Tarjeta',
  Transfer: 'Transferencia',
}

export const INCOME_PERIOD_LABEL: Record<PlatformIncomePeriod, string> = {
  all: 'Todo el tiempo',
  last_week: 'Última semana',
  last_month: 'Último mes',
  last_3_months: 'Últimos 3 meses',
  last_6_months: 'Último semestre',
}

export const INCOME_DEFAULT_DRAFT: IncomeDraftFilters = {
  search: '',
  statuses: [],
  methods: [],
  period: 'all',
  from: '',
  to: '',
}

export const INCOME_CHART_STATUS_LABEL: Record<string, string> = {
  Completed: 'Completado',
  Pending: 'Pendiente',
  Failed: 'Fallido',
  Refunded: 'Reembolsado',
}

export const INCOME_CHART_METHOD_LABEL: Record<string, string> = {
  Card: 'Tarjeta',
  Transfer: 'Transferencia',
}

export function formatCop(value: number) {
  return Number(value || 0).toLocaleString('es-CO')
}

function formatCopAmount(value: number) {
  return `${formatCop(value)} COP`
}

export function sameIncomeDraft(a: IncomeDraftFilters, b: IncomeDraftFilters) {
  return (
    a.search === b.search &&
    a.period === b.period &&
    a.from === b.from &&
    a.to === b.to &&
    a.statuses.join('|') === b.statuses.join('|') &&
    a.methods.join('|') === b.methods.join('|')
  )
}

export function toggleIncomeListValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

function toIsoBoundary(date: string, endOfDay: boolean) {
  if (!date) return undefined
  return new Date(`${date}T${endOfDay ? '23:59:59.999' : '00:00:00'}`).toISOString()
}

export function toIncomeApiFilters(
  filters: IncomeDraftFilters,
  page: number,
): PlatformIncomeFilters {
  return {
    search: filters.search.trim() || undefined,
    status: filters.statuses.length > 0 ? filters.statuses : undefined,
    method: filters.methods.length > 0 ? filters.methods : undefined,
    period: filters.period,
    from: toIsoBoundary(filters.from, false),
    to: toIsoBoundary(filters.to, true),
    page,
    pageSize: INCOME_PAGE_SIZE,
  }
}

function incomeStatusTone(status: PlatformPaymentStatus): StatusPillTone {
  if (status === 'Completed') return 'completed'
  if (status === 'Pending') return 'pending'
  if (status === 'Failed') return 'failed'
  return 'refunded'
}

export function periodRange(period: PlatformIncomePeriod): { from: string; to: string } {
  if (period === 'all') return { from: '', to: '' }
  const end = new Date()
  const start = new Date(end)
  if (period === 'last_week') start.setDate(end.getDate() - 7)
  if (period === 'last_month') start.setMonth(end.getMonth() - 1)
  if (period === 'last_3_months') start.setMonth(end.getMonth() - 3)
  if (period === 'last_6_months') start.setMonth(end.getMonth() - 6)
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return { from: toIso(start), to: toIso(end) }
}

function PaymentMethodIcon({
  brand,
  method,
}: {
  brand?: string | null
  method: PlatformPaymentMethod
}) {
  const b = (brand ?? '').toLowerCase()
  if (b.includes('visa')) {
    return (
      <svg
        className='owner-income__pay-brand-icon'
        viewBox='0 0 36 24'
        width='28'
        height='18'
        aria-label='Visa'
        role='img'
      >
        <rect width='36' height='24' rx='4' fill='#1A1F71' />
        <text
          x='18'
          y='15.5'
          textAnchor='middle'
          fontSize='9'
          fontWeight='800'
          fill='#fff'
          fontFamily='Arial Black,Arial,sans-serif'
        >
          VISA
        </text>
      </svg>
    )
  }
  if (b.includes('master')) {
    return (
      <svg
        className='owner-income__pay-brand-icon'
        viewBox='0 0 36 24'
        width='28'
        height='18'
        aria-label='Mastercard'
        role='img'
      >
        <rect width='36' height='24' rx='4' fill='#252525' />
        <circle cx='14' cy='12' r='6' fill='#EB001B' />
        <circle cx='22' cy='12' r='6' fill='#F79E1B' />
        <path d='M18 7.5a6 6 0 0 0 0 9 6 6 0 0 0 0-9z' fill='#FF5F00' />
      </svg>
    )
  }
  if (b.includes('amex') || b.includes('american')) {
    return (
      <svg
        className='owner-income__pay-brand-icon'
        viewBox='0 0 36 24'
        width='28'
        height='18'
        aria-label='Amex'
        role='img'
      >
        <rect width='36' height='24' rx='4' fill='#2E77BB' />
        <text
          x='18'
          y='14.5'
          textAnchor='middle'
          fontSize='5.5'
          fontWeight='800'
          fill='#fff'
          fontFamily='Arial Black,Arial,sans-serif'
        >
          AMEX
        </text>
      </svg>
    )
  }
  const Icon = method === 'Transfer' ? AccountBalanceOutlinedIcon : CreditCardOutlinedIcon
  return <Icon className='owner-income__pay-generic-icon' aria-hidden='true' fontSize='small' />
}

export function buildIncomeChips(draft: IncomeDraftFilters): IncomeFilterChip[] {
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
  if (draft.period !== 'all') {
    chips.push({
      key: `period-${draft.period}`,
      field: 'period',
      label: `Periodo: ${INCOME_PERIOD_LABEL[draft.period]}`,
    })
  }
  return chips
}

export function getIncomeColumns(): DataTableColumn<PlatformIncomeItem>[] {
  return [
    {
      key: 'date',
      label: 'Fecha',
      render: (row) => <span className='owner-income__cell-date'>{formatLongDate(row.date)}</span>,
    },
    {
      key: 'tenant',
      label: 'Tenant',
      render: (row) => <div className='owner-income__cell-primary'>{row.tenantName}</div>,
    },
    {
      key: 'concept',
      label: 'Concepto',
      render: (row) => <span className='owner-income__concept'>{row.concept}</span>,
    },
    {
      key: 'method',
      label: 'Método / Cuenta',
      render: (row) => (
        <div className='owner-income__method'>
          <PaymentMethodIcon brand={row.brand} method={row.method} />
          <span className='owner-income__method-account'>
            {(row.brand ?? INCOME_METHOD_LABEL[row.method]) +
              (row.maskedAccount ? ` ${row.maskedAccount}` : '')}
          </span>
        </div>
      ),
    },
    {
      key: 'reference',
      label: 'Referencia',
      render: (row) => <span className='owner-income__reference'>{row.reference}</span>,
    },
    {
      key: 'amount',
      label: 'Monto',
      render: (row) => (
        <span className='owner-income__amount'>{formatCopAmount(row.amountCop)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Estado',
      render: (row) => (
        <StatusPill tone={incomeStatusTone(row.status)} label={INCOME_STATUS_LABEL[row.status]} />
      ),
    },
  ]
}
