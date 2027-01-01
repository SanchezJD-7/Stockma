import { useState } from 'react'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import { activityIcon } from '../../activity/activity-icons'
import type { RecentTenant } from '../../api/platform-service'
import { DASHBOARD_STAT_CARDS, TENANT_COLUMNS } from '../../owner.constants'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { LinkButton } from '../../../../styles/components/buttons.styles'
import { formatLongDateTime } from '../../../../shared/utils/date'
import { paginate } from '../../../../shared/utils/pagination'
import { TenantDetailModal } from '../../components/TenantDetailModal/TenantDetailModal'
import { OwnerStatCards } from '../../components/OwnerStatCards/OwnerStatCards'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { useOwnerDashboard } from '../hooks/useOwnerDashboard'
import './OwnerDashboardPage.css'

const PAGE_SIZE = 5

type Props = {
  onNavigate: (path: string) => void
}

export function OwnerDashboardPage({ onNavigate }: Props) {
  const { dashboard } = useOwnerDashboard()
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
      <PageHeader
        title='Dashboard'
        subtitle='Estado operacional de los tenants, su suscripción y actividad reciente de la plataforma.'
      />

      {summary ? (
        <>
          <OwnerStatCards
            items={DASHBOARD_STAT_CARDS.map((card) => ({
              key: card.key,
              label: card.label,
              value: summary[card.key],
              meta: card.meta,
            }))}
          />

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
                rowKey={(item) => item.id}
                emptyMessage='Sin actividad registrada'
                pagination={{
                  page: activityPage,
                  totalPages: activityTotalPages,
                  onPageChange: setActivityPage,
                }}
                renderRow={(item) => (
                  <div className='owner-dashboard__activity'>
                    <div className='owner-dashboard__activity-dot' aria-hidden='true'>
                      <span className='owner-dashboard__activity-icon'>
                        {activityIcon(item.icon)}
                      </span>
                    </div>
                    <div>
                      <div className='owner-dashboard__activity-text'>
                        {item.action}
                        {item.tenantName ? (
                          <span className='owner-dashboard__activity-tenant'>
                            {' '}
                            · {item.tenantName}
                          </span>
                        ) : null}
                      </div>
                      <div className='owner-dashboard__activity-time'>
                        {formatLongDateTime(item.at)}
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
