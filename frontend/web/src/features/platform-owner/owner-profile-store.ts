export type OwnerLocalProfile = {
  name: string
  email: string
  phone: string
  role: string
  avatarDataUrl: string | null
  twoFactor: boolean
  passwordUpdatedAt: string
}

export type OwnerSession = {
  id: string
  device: string
  location: string
  lastActive: string
  current?: boolean
}
export type OwnerAccessLog = {
  id: string
  when: string
  device: string
  ip: string
  status: 'Exitoso' | 'Fallido'
}

export const EMPTY_OWNER_PROFILE: OwnerLocalProfile = {
  name: '',
  email: '',
  phone: '',
  role: '',
  avatarDataUrl: null,
  twoFactor: false,
  passwordUpdatedAt: '',
}

export function formatDateEs(value: string): string {
  const match = String(value)
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})/)
  const months = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ]
  if (!match) return value
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  return `${d} de ${months[m - 1]} del ${y}`
}

export function ownerInitials(name: string): string {
  const source = name.trim()
  if (!source) return '--'
  const parts = source.split(/\s+/).filter(Boolean)
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || '--'
  )
}

export function displayValue(value: string): string {
  return value.trim() || 'Sin información'
}

export function profilePillClass(tone: 'green' | 'yellow' | 'red' | 'neutral'): string {
  return tone === 'neutral'
    ? 'owner-profile__pill'
    : `owner-profile__pill owner-profile__pill--${tone}`
}

export function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    PlatformOwner: 'Dueño de plataforma',
    TenantAdmin: 'Administrador de tenant',
    Member: 'Miembro',
  }
  const normalized = role.trim()
  return labels[normalized] ?? (normalized || 'Sin información')
}
