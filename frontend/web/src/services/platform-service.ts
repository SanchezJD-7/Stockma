import axios from 'axios'
import { config } from '../config'
import '../shared/http'

export interface PlatformProfile {
  userId: string
  tenantId: string
  email: string
  displayName: string
  role: string
  phoneNumber: string | null
}

class PlatformService {
  async getProfile(): Promise<PlatformProfile> {
    const { data } = await axios.get<PlatformProfile>(`${config.API_URL}/api/platform/profile`)
    return data
  }
}

export default PlatformService
