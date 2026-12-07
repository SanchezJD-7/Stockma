import { create } from 'zustand'

export const AUTH_SESSION_STORAGE_KEY = 'stockma.auth.session'

export interface AuthSession {
  accessToken: string
  expiresAt: number
  sessionIdleTimeoutSeconds: number
  refreshToken: string
  refreshedAt: number
}

interface AuthState {
  session: AuthSession | null
  refreshKey: number
  setSession: (
    accessToken: string,
    expiresIn: number,
    sessionIdleTimeoutSeconds?: number,
    refreshToken?: string,
  ) => void
  clearSession: () => void
}

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const { accessToken, expiresAt } = value as Record<string, unknown>
  return (
    typeof accessToken === 'string' &&
    accessToken.length > 0 &&
    typeof expiresAt === 'number' &&
    Number.isFinite(expiresAt)
  )
}

function readIdleTimeoutSeconds(value: unknown): number {
  if (typeof value !== 'object' || value === null) return 30 * 60
  const { sessionIdleTimeoutSeconds } = value as Record<string, unknown>
  return typeof sessionIdleTimeoutSeconds === 'number' &&
    Number.isFinite(sessionIdleTimeoutSeconds) &&
    sessionIdleTimeoutSeconds > 0
    ? sessionIdleTimeoutSeconds
    : 30 * 60
}

function readRefreshToken(value: unknown): string {
  if (typeof value !== 'object' || value === null) return ''
  const { refreshToken } = value as Record<string, unknown>
  return typeof refreshToken === 'string' ? refreshToken : ''
}

function removeStoredSession(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
  } catch {
    return
  }
}

export function readStoredSession(): AuthSession | null {
  let raw: string | null

  try {
    raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY)
  } catch {
    return null
  }

  if (!raw) {
    return null
  }

  try {
    const session: unknown = JSON.parse(raw)

    if (isAuthSession(session) && session.expiresAt > Date.now()) {
      const sessionIdleTimeoutSeconds = readIdleTimeoutSeconds(session)
      const raw = session as unknown as Record<string, unknown>
      const refreshedAt =
        typeof raw.refreshedAt === 'number' && Number.isFinite(raw.refreshedAt)
          ? raw.refreshedAt
          : Date.now() - sessionIdleTimeoutSeconds * 1000

      return {
        ...session,
        sessionIdleTimeoutSeconds,
        refreshToken: readRefreshToken(session),
        refreshedAt,
      }
    }
  } catch {
    removeStoredSession()
    return null
  }

  removeStoredSession()
  return null
}

function writeStoredSession(session: AuthSession): void {
  try {
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    return
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  session: readStoredSession(),
  refreshKey: 0,
  setSession: (accessToken, expiresIn, sessionIdleTimeoutSeconds = 30 * 60, refreshToken = '') => {
    const now = Date.now()
    const idleSeconds =
      Number.isFinite(sessionIdleTimeoutSeconds) && sessionIdleTimeoutSeconds > 0
        ? sessionIdleTimeoutSeconds
        : 30 * 60

    const session: AuthSession = {
      accessToken,
      expiresAt: now + expiresIn * 1000,
      sessionIdleTimeoutSeconds: idleSeconds,
      refreshToken,
      refreshedAt: now,
    }
    writeStoredSession(session)
    set({ session, refreshKey: now })
  },
  clearSession: () => {
    removeStoredSession()
    set({ session: null })
  },
}))
