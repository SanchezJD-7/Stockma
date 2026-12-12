import axios from 'axios'
import { config } from '../../../config'
import '../../../shared/http/http'

export interface LoginRequest {
  email: string
  password: string
  deviceId: string
}

export type LoginResult =
  | {
      kind: 'authenticated'
      accessToken: string
      expiresIn: number
      sessionIdleTimeoutSeconds: number
      refreshToken: string
    }
  | { kind: 'requires-confirmation' }

export interface ConfirmDeviceRequest {
  email: string
  deviceId: string
  fingerprint: string
  otp: string
}

export interface ConfirmDeviceResult {
  accessToken: string
  expiresIn: number
  deviceTrusted: boolean
  sessionIdleTimeoutSeconds: number
  refreshToken: string
}

export interface RefreshRequest {
  deviceId: string
  refreshToken?: string
}

export interface RefreshResult {
  accessToken: string
  expiresIn: number
  sessionIdleTimeoutSeconds: number
  refreshToken: string
}

interface LoginResponseBody {
  accessToken?: string
  expiresIn?: number
  requiresDeviceConfirmation?: boolean
  sessionIdleTimeoutSeconds?: number
  refreshToken?: string
}

class AuthService {
  async login(request: LoginRequest): Promise<LoginResult> {
    const { data } = await axios.post<LoginResponseBody>(
      `${config.API_URL}/api/auth/login`,
      request,
      { withCredentials: true },
    )

    if (data.requiresDeviceConfirmation) {
      return { kind: 'requires-confirmation' }
    }

    const { accessToken, expiresIn, sessionIdleTimeoutSeconds, refreshToken } = data

    if (typeof accessToken !== 'string' || accessToken === '' || typeof expiresIn !== 'number') {
      throw new Error('El login respondió 200 sin token ni pedido de confirmación')
    }

    return {
      kind: 'authenticated',
      accessToken,
      expiresIn,
      refreshToken: typeof refreshToken === 'string' ? refreshToken : '',
      sessionIdleTimeoutSeconds:
        typeof sessionIdleTimeoutSeconds === 'number' && sessionIdleTimeoutSeconds > 0
          ? sessionIdleTimeoutSeconds
          : 30 * 60,
    }
  }

  async confirmDevice(request: ConfirmDeviceRequest): Promise<ConfirmDeviceResult> {
    const { data } = await axios.post<ConfirmDeviceResult>(
      `${config.API_URL}/api/auth/confirm-device`,
      request,
      { withCredentials: true },
    )

    return data
  }

  async refresh(request: RefreshRequest): Promise<RefreshResult> {
    const { data } = await axios.post<RefreshResult>(
      `${config.API_URL}/api/auth/refresh`,
      request,
      {
        silentLoading: true,
        withCredentials: true,
      },
    )

    return data
  }

  async logout(refreshToken?: string): Promise<void> {
    await axios.post(
      `${config.API_URL}/api/auth/logout`,
      refreshToken ? { refreshToken } : undefined,
      { silentLoading: true, withCredentials: true },
    )
  }
}

export default AuthService
