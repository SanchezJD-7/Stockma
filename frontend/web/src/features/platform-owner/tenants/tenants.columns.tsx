import type { DataTableColumn } from '../../../shared/components/DataTable/DataTable'
import { formatLongDate } from '../../../shared/utils/date'
import type { PlatformTenantListItem, TenantStatus } from '../api/platform-service'

export function tenantStatusLabel(status: TenantStatus) {
  if (status === 'Active') return 'Activo'
  if (status === 'Trial') return 'En prueba'
  return 'Suspendido'
}

export function tenantStatusPillClass(status: TenantStatus) {
  if (status === 'Active') return 'owner-tenants__pill owner-tenants__pill--active'
  if (status === 'Trial') return 'owner-tenants__pill owner-tenants__pill--trial'
  return 'owner-tenants__pill owner-tenants__pill--suspended'
}

export function getTenantColumns(): DataTableColumn<PlatformTenantListItem>[] {
  return [
    {
      key: 'name',
      label: 'Tenant',
      render: (row) => <div className='owner-tenants__cell-primary'>{row.name}</div>,
    },
    { key: 'businessType', label: 'Rubro', render: (row) => row.businessType ?? '--' },
    { key: 'plan', label: 'Plan', render: (row) => row.plan ?? '--' },
    {
      key: 'status',
      label: 'Estado',
      render: (row) => (
        <span className={tenantStatusPillClass(row.status)}>{tenantStatusLabel(row.status)}</span>
      ),
    },
    {
      key: 'created',
      label: 'Fecha de alta',
      render: (row) => (
        <span className='owner-tenants__cell-date'>{formatLongDate(row.details.createdAt)}</span>
      ),
    },
    {
      key: 'activity',
      label: 'Última actividad',
      render: (row) => (
        <span className='owner-tenants__cell-date'>
          {formatLongDate(row.details.lastActivityAt)}
        </span>
      ),
    },
  ]
}
