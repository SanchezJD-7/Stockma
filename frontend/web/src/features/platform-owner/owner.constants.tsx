import { useState, type MouseEvent } from 'react'
import Tooltip from '@mui/material/Tooltip'
import type { RecentTenant, TenantStatus, TenantSummary } from '../../services/platform-service'
import type { DataTableColumn } from '../../shared/components/DataTable/DataTable'

export type DashboardStatKey = keyof TenantSummary

export interface DashboardStatCardConfig {
  key: DashboardStatKey
  label: string
  meta: string
}

export const DASHBOARD_STAT_CARDS: DashboardStatCardConfig[] = [
  { key: 'total', label: 'TENANTS TOTALES', meta: 'Organizaciones registradas en Stockma.' },
  { key: 'active', label: 'ACTIVOS', meta: 'Con suscripción activa y operando.' },
  { key: 'trial', label: 'EN PRUEBA', meta: 'En prueba con seguimiento.' },
  { key: 'suspended', label: 'SUSPENDIDOS', meta: 'Acceso pausado por revisión o pago.' },
]

export const TENANT_STATUS_LABEL: Record<TenantStatus, string> = {
  Active: 'Activo',
  Trial: 'En prueba',
  Suspended: 'Suspendido',
}

export const TENANT_STATUS_CLASS: Record<TenantStatus, string> = {
  Active: 'owner-dashboard__pill owner-dashboard__pill--active',
  Trial: 'owner-dashboard__pill owner-dashboard__pill--trial',
  Suspended: 'owner-dashboard__pill owner-dashboard__pill--suspended',
}

export function formatTenantDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const formatted = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
  return formatted.replace(
    / de ([a-záéíóúñ])/u,
    (_match: string, letter: string) => ` de ${letter.toUpperCase()}`,
  )
}

function TenantNameCell({ name }: { name: string }) {
  const [open, setOpen] = useState(false)

  function handleMouseEnter(e: MouseEvent<HTMLDivElement>) {
    const el = e.currentTarget
    setOpen(el.scrollWidth > el.clientWidth)
  }

  return (
    <Tooltip
      open={open}
      onClose={() => setOpen(false)}
      title={name}
      placement='bottom'
      slotProps={{
        tooltip: { className: 'owner-dashboard__tenant-tooltip' },
        popper: { modifiers: [{ name: 'offset', options: { offset: [0, -8] } }] },
      }}
    >
      <div
        className='owner-dashboard__cell-primary owner-dashboard__cell-primary--truncate'
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setOpen(false)}
      >
        {name}
      </div>
    </Tooltip>
  )
}

export const TENANT_COLUMNS: DataTableColumn<RecentTenant>[] = [
  {
    key: 'name',
    label: 'Tenant',
    render: (tenant) => <TenantNameCell name={tenant.name} />,
  },
  {
    key: 'plan',
    label: 'Plan',
    render: (tenant) => tenant.plan ?? 'Sin plan',
  },
  {
    key: 'status',
    label: 'Estado',
    render: (tenant) => (
      <span className={TENANT_STATUS_CLASS[tenant.status]}>
        {TENANT_STATUS_LABEL[tenant.status]}
      </span>
    ),
  },
  {
    key: 'createdAt',
    label: 'Fecha de alta',
    render: (tenant) => (
      <span className='owner-dashboard__date'>{formatTenantDate(tenant.createdAt)}</span>
    ),
  },
]
