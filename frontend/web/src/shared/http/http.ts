import axios from 'axios'
import { useAuthStore } from '../../features/auth/store/auth-store'
import { useGlobalLoadingStore } from '../state/loading-store'

export const api = axios

declare module 'axios' {
  export interface AxiosRequestConfig {
    silentLoading?: boolean
  }
}

function finishGlobalLoading(config: { silentLoading?: boolean } | undefined): void {
  if (config?.silentLoading) return
  useGlobalLoadingStore.getState().end()
}

function readTenantIdFromAccessToken(accessToken: string): string | null {
  const parts = accessToken.split('.')
  if (parts.length < 2) return null

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const payload = JSON.parse(atob(padded)) as { tid?: unknown }
    return typeof payload.tid === 'string' && payload.tid.length > 0 ? payload.tid : null
  } catch {
    return null
  }
}

api.interceptors.request.use(
  (config) => {
    const session = useAuthStore.getState().session

    if (session) {
      config.headers.Authorization = `Bearer ${session.accessToken}`
      const tenantId = readTenantIdFromAccessToken(session.accessToken)
      if (tenantId) {
        config.headers['X-Tenant-ID'] = tenantId
      }
    }

    if (!config.silentLoading) {
      useGlobalLoadingStore.getState().begin()
    }

    return config
  },
  undefined,
  { synchronous: true },
)

api.interceptors.response.use(
  (response) => {
    finishGlobalLoading(response.config)
    return response
  },
  (error) => {
    if (error && typeof error === 'object' && 'config' in error) {
      finishGlobalLoading((error as { config?: { silentLoading?: boolean } }).config)
    }

    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? ''
      const isAuthRequest = url.includes('/api/auth/login') || url.includes('/api/auth/refresh')
      if (!isAuthRequest && useAuthStore.getState().session) {
        useAuthStore.getState().clearSession()
        if (window.location.pathname.startsWith('/owner')) {
          window.location.replace('/login')
        }
      }
    }

    return Promise.reject(toApiError(error))
  },
)

export class ApiError extends Error {
  status: number
  errorCode: string | null
  fieldErrors: Record<string, string[]> | null

  constructor(
    status: number,
    errorCode: string | null = null,
    fieldErrors: Record<string, string[]> | null = null,
  ) {
    super(`La solicitud de autenticación falló con status ${status}`)
    this.status = status
    this.errorCode = errorCode
    this.fieldErrors = fieldErrors
  }
}

function readErrorCode(data: unknown): string | null {
  if (data !== null && typeof data === 'object' && 'errorCode' in data) {
    const { errorCode } = data as { errorCode: unknown }
    if (typeof errorCode === 'string') {
      return errorCode
    }
  }

  return null
}

function readFieldErrors(data: unknown): Record<string, string[]> | null {
  if (data === null || typeof data !== 'object' || !('errors' in data)) {
    return null
  }

  const { errors } = data as { errors: unknown }
  if (errors === null || typeof errors !== 'object' || Array.isArray(errors)) {
    return null
  }

  const fieldErrors: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(errors)) {
    if (
      Array.isArray(messages) &&
      messages.length > 0 &&
      messages.every((message) => typeof message === 'string')
    ) {
      fieldErrors[field] = messages as string[]
    }
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null
}

function toApiError(error: unknown): unknown {
  if (!axios.isAxiosError(error) || !error.response) {
    return error
  }

  const { data } = error.response
  return new ApiError(error.response.status, readErrorCode(data), readFieldErrors(data))
}

export type HttpPost = <T>(path: string, body?: unknown) => Promise<T>

export async function postJson<T>(path: string, body?: unknown): Promise<T> {
  try {
    const response = await api.post<T>(path, body)
    return response.data
  } catch (error) {
    throw toApiError(error)
  }
}
