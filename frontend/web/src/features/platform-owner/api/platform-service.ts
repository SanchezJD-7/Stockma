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
  createdAt: string
}

export interface PlatformDashboard {
  tenantSummary: TenantSummary
  recentTenants: RecentTenant[]
  recentActivity: unknown[]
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
}

export default PlatformService
