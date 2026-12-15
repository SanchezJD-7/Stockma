import axios from 'axios'
import { config } from '../../../config'
import '../../../shared/http/http'

export interface PlatformProfile {
  userId: string
  tenantId: string
  email: string
  displayName: string | null
  role: string
  phoneNumber: string | null
}

export type TenantStatus = 'Active' | 'Trial' | 'Suspended'

export interface TenantSummary {
  total: number
  active: number
  trial: number
  suspended: number
}

export interface RecentTenant {
  id: string
  name: string
  plan: string | null
  status: TenantStatus
  businessType: string | null
  details: PlatformTenantDetails
}

export interface PlatformDashboard {
  tenantSummary: TenantSummary
  recentTenants: RecentTenant[]
  recentActivity: unknown[]
}

interface PlatformTenantDetails {
  city: string | null
  contactPhone: string | null
  adminName: string | null
  adminEmail: string | null
  usersCount: number
  generatedRevenue: number
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
}

export interface PlatformTenantListItem {
  id: string
  name: string
  status: TenantStatus
  plan: string | null
  businessType: string | null
  details: PlatformTenantDetails
}

interface PlatformTenantsPagination {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

interface PlatformTenantChartPoint {
  label: string
  count: number
}

interface PlatformTenantsCharts {
  byStatus: PlatformTenantChartPoint[]
  byPlan: PlatformTenantChartPoint[]
  byBusinessType: PlatformTenantChartPoint[]
}

export interface PlatformTenantsResponse {
  items: PlatformTenantListItem[]
  pagination: PlatformTenantsPagination
  charts: PlatformTenantsCharts
}

export interface PlatformTenantsFilters {
  search?: string
  sort?: string
  businessType?: string[]
  status?: TenantStatus[]
  plan?: string[]
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export type PlatformPaymentStatus = 'Completed' | 'Pending' | 'Failed' | 'Refunded'
export type PlatformPaymentMethod = 'Card' | 'Transfer'
export type PlatformIncomePeriod =
  'all' | 'last_week' | 'last_month' | 'last_3_months' | 'last_6_months'

interface PlatformIncomeSummary {
  totalReceivedCop: number
  completedCount: number
  pendingAmountCop: number
  pendingCount: number
  movementCount: number
}

export interface PlatformIncomeItem {
  id: string
  tenantId: string
  tenantName: string
  date: string
  concept: string
  method: PlatformPaymentMethod
  brand: string | null
  maskedAccount: string | null
  reference: string
  amountCop: number
  status: PlatformPaymentStatus
}

interface PlatformIncomeEvolutionPoint {
  date: string
  amountCop: number
}

interface PlatformIncomeMethodPoint {
  label: string
  amountCop: number
}

interface PlatformIncomeStatusPoint {
  label: string
  count: number
}

interface PlatformIncomeCharts {
  evolution: PlatformIncomeEvolutionPoint[]
  byMethod: PlatformIncomeMethodPoint[]
  byStatus: PlatformIncomeStatusPoint[]
}

interface PlatformIncomePagination {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface PlatformIncomeResponse {
  summary: PlatformIncomeSummary
  items: PlatformIncomeItem[]
  charts: PlatformIncomeCharts
  pagination: PlatformIncomePagination
}

export interface PlatformIncomeFilters {
  search?: string
  status?: PlatformPaymentStatus[]
  method?: PlatformPaymentMethod[]
  period?: PlatformIncomePeriod
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

function buildIncomeParams(filters: PlatformIncomeFilters = {}): URLSearchParams {
  const params = new URLSearchParams()
  const scalar: Array<[string, string | number | undefined]> = [
    ['search', filters.search],
    ['period', filters.period],
    ['from', filters.from],
    ['to', filters.to],
    ['page', filters.page],
    ['pageSize', filters.pageSize],
  ]

  for (const [key, value] of scalar) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }

  for (const value of filters.status ?? []) params.append('status', value)
  for (const value of filters.method ?? []) params.append('method', value)

  return params
}

let inflightProfile: Promise<PlatformProfile> | null = null

class PlatformService {
  getProfile(): Promise<PlatformProfile> {
    if (inflightProfile) return inflightProfile

    inflightProfile = axios
      .get<PlatformProfile>(`${config.API_URL}/api/platform/profile`)
      .then(({ data }) => data)
      .finally(() => {
        inflightProfile = null
      })

    return inflightProfile
  }

  async getDashboard(): Promise<PlatformDashboard> {
    const { data } = await axios.get<PlatformDashboard>(`${config.API_URL}/api/platform/dashboard`)
    return data
  }

  async getTenants(
    filters: PlatformTenantsFilters = {},
    signal?: AbortSignal,
  ): Promise<PlatformTenantsResponse> {
    const params = new URLSearchParams()
    const scalar: Array<[string, string | number | undefined]> = [
      ['search', filters.search],
      ['sort', filters.sort],
      ['from', filters.from],
      ['to', filters.to],
      ['page', filters.page],
      ['pageSize', filters.pageSize],
    ]

    for (const [key, value] of scalar) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }

    for (const value of filters.businessType ?? []) params.append('businessType', value)
    for (const value of filters.status ?? []) params.append('status', value)
    for (const value of filters.plan ?? []) params.append('plan', value)

    const query = params.toString()
    const { data } = await axios.get<PlatformTenantsResponse>(
      `${config.API_URL}/api/platform/tenants${query ? `?${query}` : ''}`,
      { signal },
    )
    return data
  }

  async getIncome(
    filters: PlatformIncomeFilters = {},
    signal?: AbortSignal,
  ): Promise<PlatformIncomeResponse> {
    const query = buildIncomeParams(filters).toString()
    const { data } = await axios.get<PlatformIncomeResponse>(
      `${config.API_URL}/api/platform/income${query ? `?${query}` : ''}`,
      { signal },
    )
    return data
  }

  async downloadIncomeExport(
    filters: PlatformIncomeFilters = {},
    format: 'csv' | 'pdf',
    fileName?: string,
  ): Promise<{ blob: Blob; fileName: string }> {
    const params = buildIncomeParams(filters)
    params.set('format', format)
    if (fileName?.trim()) params.set('fileName', fileName.trim())
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (timeZone) params.set('tz', timeZone)
    const response = await axios.get<Blob>(
      `${config.API_URL}/api/platform/income/export?${params.toString()}`,
      { responseType: 'blob' },
    )
    const disposition = String(
      (response.headers?.['content-disposition'] ??
        response.headers?.['Content-Disposition'] ??
        '') as string,
    )
    const match = disposition.match(/filename="?([^";]+)"?/i)
    const requested = fileName?.trim()
    const fallbackBase = requested ? requested : `income.${format}`
    const fallback = fallbackBase.toLowerCase().endsWith(`.${format}`)
      ? fallbackBase
      : `${fallbackBase}.${format}`
    return { blob: response.data, fileName: match?.[1] ?? fallback }
  }
}

export default PlatformService
