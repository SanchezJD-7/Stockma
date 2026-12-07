import axios from 'axios'
import { config } from '../config'
import '../shared/http'

export interface PlatformProfile {
  userId: string
  tenantId: string
  email: string
  displayName: string | null
  role: string
  phoneNumber: string | null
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
}

export default PlatformService
