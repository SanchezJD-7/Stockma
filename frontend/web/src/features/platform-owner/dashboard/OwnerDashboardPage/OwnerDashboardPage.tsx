import { useState } from 'react'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import type { PlatformDashboard, RecentTenant } from '../../api/platform-service'
import { DASHBOARD_STAT_CARDS, TENANT_COLUMNS } from '../../owner.constants'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { LinkButton } from '../../../../styles/components/buttons.styles'
import { formatLongDateTime } from '../../../../shared/utils/date'
import { TenantDetailModal } from '../../components/TenantDetailModal/TenantDetailModal'
import './OwnerDashboardPage.css'

const PAGE_SIZE = 5

type Props = {
  dashboard: PlatformDashboard | null
  onNavigate: (path: string) => void
}

function paginate<T>(items: T[], page: number, size: number): T[] {
  const start = (page - 1) * size
  return items.slice(start, start + size)
}

export function OwnerDashboardPage({ dashboard, onNavigate }: Props) {
  const [tenantsPage, setTenantsPage] = useState(1)
  const [activityPage, setActivityPage] = useState(1)
  const [selectedTenant, setSelectedTenant] = useState<RecentTenant | null>(null)

  const recentTenants = dashboard?.recentTenants ?? []
  const recentActivity = dashboard?.recentActivity ?? []
  const summary = dashboard?.tenantSummary
  const tenantsTotalPages = Math.max(1, Math.ceil(recentTenants.length / PAGE_SIZE))
  const activityTotalPages = Math.max(1, Math.ceil(recentActivity.length / PAGE_SIZE))
  const tenants = paginate(recentTenants, tenantsPage, PAGE_SIZE)
  const activity = paginate(recentActivity, activityPage, PAGE_SIZE)

  return (
    <section className='owner-dashboard'>
      <div className='owner-dashboard__head'>
        <h1 className='owner-dashboard__title'>Dashboard</h1>
        <p className='owner-dashboard__subtitle'>
          Estado operacional de los tenants, su suscripción y actividad reciente de la plataforma.
        </p>
      </div>

      {summary ? (
        <>
          <div className='owner-dashboard__stats'>
            {DASHBOARD_STAT_CARDS.map((card) => (
              <div className='owner-dashboard__stat-card' key={card.key}>
                <div className='owner-dashboard__stat-label'>{card.label}</div>
                <div className='owner-dashboard__stat-value'>{summary[card.key]}</div>
                <p className='owner-dashboard__stat-meta'>{card.meta}</p>
              </div>
            ))}
          </div>

          <div className='owner-dashboard__grid'>
            <div className='owner-dashboard__panel'>
              <DataTable
                title='Tenants recientes'
                icon={<StorefrontOutlinedIcon aria-hidden='true' />}
                action={
                  <LinkButton type='button' onClick={() => onNavigate('/owner/tenants')}>
                    Ver todos
                  </LinkButton>
                }
                columns={TENANT_COLUMNS}
                rows={tenants}
                rowKey={(tenant) => tenant.id}
                emptyMessage='No hay tenants registrados en el último mes.'
                pagination={{
                  page: tenantsPage,
                  totalPages: tenantsTotalPages,
                  onPageChange: setTenantsPage,
                }}
                onRowClick={(tenant) => setSelectedTenant(tenant)}
              />
            </div>

            <div className='owner-dashboard__panel'>
              <DataTable
                title='Actividad reciente'
                icon={<HistoryOutlinedIcon aria-hidden='true' />}
                action={
                  <LinkButton type='button' onClick={() => onNavigate('/owner/activity')}>
                    Ver registro
                  </LinkButton>
                }
                rows={activity}
                rowKey={(item, index) => String((item as { id?: string }).id ?? index)}
                emptyMessage='Sin actividad registrada hoy'
                pagination={{
                  page: activityPage,
                  totalPages: activityTotalPages,
                  onPageChange: setActivityPage,
                }}
                renderRow={(item) => (
                  <div className='owner-dashboard__activity'>
                    <div className='owner-dashboard__activity-dot' aria-hidden='true'>
                      <HistoryOutlinedIcon className='owner-dashboard__activity-icon' />
                    </div>
                    <div>
                      <div className='owner-dashboard__activity-text'>
                        {String((item as { action?: string }).action ?? 'Actividad')}
                      </div>
                      <div className='owner-dashboard__activity-time'>
                        {formatLongDateTime((item as { at?: string }).at)}
                      </div>
                    </div>
                  </div>
                )}
              />
            </div>
          </div>

          {selectedTenant ? (
            <TenantDetailModal tenant={selectedTenant} onClose={() => setSelectedTenant(null)} />
          ) : null}
        </>
      ) : null}
    </section>
  )
}
