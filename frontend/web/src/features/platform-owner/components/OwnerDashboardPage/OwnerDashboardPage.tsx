import { useEffect, useState } from 'react'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import type { PlatformDashboard } from '../../../../services/platform-service'
import PlatformService from '../../../../services/platform-service'
import { DASHBOARD_STAT_CARDS, TENANT_COLUMNS } from '../../owner.constants'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { LinkButton } from '../../../../styles/components/buttons.styles'
import { useGlobalLoadingStore } from '../../../../shared/loading-store'
import { FormAlert } from '../../../../styles/components/FormAlert'
import './OwnerDashboardPage.css'

const platformService = new PlatformService()
const PAGE_SIZE = 5

type Props = {
  onNavigate: (path: string) => void
}

function paginate<T>(items: T[], page: number, size: number): T[] {
  const start = (page - 1) * size
  return items.slice(start, start + size)
}

export function OwnerDashboardPage({ onNavigate }: Props) {
  const [dashboard, setDashboard] = useState<PlatformDashboard | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tenantsPage, setTenantsPage] = useState(1)
  const [activityPage, setActivityPage] = useState(1)
  const beginLoading = useGlobalLoadingStore((state) => state.begin)
  const endLoading = useGlobalLoadingStore((state) => state.end)

  useEffect(() => {
    let active = true

    async function load() {
      beginLoading()
      try {
        setError(null)
        const data = await platformService.getDashboard()
        if (active) setDashboard(data)
      } catch {
        if (active) setError('No se pudo cargar el dashboard')
      } finally {
        endLoading()
        if (!active) return
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [beginLoading, endLoading])

  const recentTenants = dashboard?.recentTenants ?? []
  const recentActivity = dashboard?.recentActivity ?? []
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

      {error ? (
        <div className='owner-dashboard__error-wrap'>
          <FormAlert>{error}</FormAlert>
        </div>
      ) : null}

      {!error && dashboard ? (
        <>
          <div className='owner-dashboard__stats'>
            {DASHBOARD_STAT_CARDS.map((card) => (
              <div className='owner-dashboard__stat-card' key={card.key}>
                <div className='owner-dashboard__stat-label'>{card.label}</div>
                <div className='owner-dashboard__stat-value'>
                  {dashboard.tenantSummary[card.key]}
                </div>
                <p className='owner-dashboard__stat-meta'>{card.meta}</p>
              </div>
            ))}
          </div>

          <div className='owner-dashboard__grid'>
            <div className='owner-dashboard__panel'>
              <div className='owner-dashboard__panel-head'>
                <h2 className='owner-dashboard__panel-title'>
                  <StorefrontOutlinedIcon aria-hidden='true' />
                  Tenants recientes
                </h2>
                <LinkButton type='button' onClick={() => onNavigate('/owner/tenants')}>
                  Ver todos
                </LinkButton>
              </div>
              <DataTable
                columns={TENANT_COLUMNS}
                rows={tenants}
                rowKey={(tenant) => tenant.id}
                emptyMessage='No hay tenants registrados en el último mes.'
                pagination={{
                  page: tenantsPage,
                  totalPages: tenantsTotalPages,
                  onPageChange: setTenantsPage,
                }}
              />
            </div>

            <div className='owner-dashboard__panel'>
              <div className='owner-dashboard__panel-head'>
                <h2 className='owner-dashboard__panel-title'>
                  <HistoryOutlinedIcon aria-hidden='true' />
                  Actividad reciente
                </h2>
                <LinkButton type='button' onClick={() => onNavigate('/owner/activity')}>
                  Ver registro
                </LinkButton>
              </div>
              <DataTable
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
                        {String((item as { at?: string }).at ?? '')}
                      </div>
                    </div>
                  </div>
                )}
              />
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}
