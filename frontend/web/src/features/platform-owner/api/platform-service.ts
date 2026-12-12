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

export interface PlatformTenantDetails {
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

export interface PlatformTenantsPagination {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface PlatformTenantChartPoint {
  label: string
  count: number
}

export interface PlatformTenantsCharts {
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
}

export default PlatformService
