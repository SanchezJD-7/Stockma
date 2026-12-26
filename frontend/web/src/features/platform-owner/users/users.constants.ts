import type { UserStatus } from '../api/platform-service'

export const USERS_PAGE_SIZE = 12

export function userStatusLabel(status: UserStatus): string {
  const labels: Record<UserStatus, string> = {
    Active: 'Activo',
    Trial: 'Prueba',
    Suspended: 'Suspendido',
  }
  return labels[status]
}

export function userRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    PlatformOwner: 'Platform Owner',
    TenantAdmin: 'Administrador',
    Member: 'Miembro',
    NoAccess: 'Sin acceso',
  }
  return labels[role] ?? role
}

export function formatUserDate(value: string | null): string {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  const day = String(date.getDate()).padStart(2, '0')
  const monthRaw = date.toLocaleDateString('es-CO', { month: 'long' })
  const month = monthRaw.charAt(0).toUpperCase() + monthRaw.slice(1)
  const year = date.getFullYear()
  return `${day} de ${month} del ${year}`
}

export function formatUserDateTime(value: string | null): string {
  return formatUserDate(value)
}
