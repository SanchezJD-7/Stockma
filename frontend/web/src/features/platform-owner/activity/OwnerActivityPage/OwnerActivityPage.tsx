import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { formatLongDate } from '../../../../shared/utils/date'
import { LinkButton, PrimaryButton } from '../../../../styles/components/buttons.styles'
import { SearchInput } from '../../../../shared/components/SearchInput/SearchInput'
import { useOwnerActivityPage } from '../hooks/useOwnerActivityPage'
import { activityIcon } from '../activity-icons'
import './OwnerActivityPage.css'

export function OwnerActivityPage() {
  const {
    draft,
    setDraft,
    data,
    isLoading,
    setPage,
    applyDisabled,
    applyFilters,
    clearFilters,
    hasAppliedFilters,
  } = useOwnerActivityPage()

  return (
    <section className='owner-activity'>
      <PageHeader
        title='Registro de actividad'
        subtitle='Consulta los eventos y acciones operativas ejecutadas en la plataforma'
      />

      <div className='owner-activity__panel'>
        <DataTable
          title='Actividad reciente'
          icon={<HistoryOutlinedIcon aria-hidden='true' />}
          loading={isLoading}
          action={
            <LinkButton type='button' onClick={clearFilters}>
              {' '}
              Limpiar filtros
            </LinkButton>
          }
          toolbar={
            <div className='owner-activity__toolbar'>
              <SearchInput
                wrapperClassName='owner-activity__search-wrap'
                placeholder='Buscar por evento o tenant'
                value={draft.search}
                onChange={(event) => setDraft((prev) => ({ ...prev, search: event.target.value }))}
                aria-label='Buscar por evento o tenant'
                autoComplete='off'
              />
              <div className='owner-activity__dates'>
                <DatePicker
                  value={draft.dateFrom}
                  onChange={(value) => setDraft((prev) => ({ ...prev, dateFrom: value }))}
                  placeholder='Seleccionar'
                  label='Fecha desde'
                />
                <DatePicker
                  value={draft.dateTo}
                  onChange={(value) => setDraft((prev) => ({ ...prev, dateTo: value }))}
                  placeholder='Seleccionar'
                  label='Fecha hasta'
                />
                <PrimaryButton type='button' onClick={applyFilters} disabled={applyDisabled}>
                  Aplicar filtros
                </PrimaryButton>
              </div>
            </div>
          }
          rows={data.items}
          rowKey={(item) => item.id}
          emptyMessage={
            hasAppliedFilters
              ? 'No hay eventos que coincidan con los filtros'
              : 'Sin registro de actividad'
          }
          pagination={{
            page: data.pagination.page,
            totalPages: data.pagination.totalPages,
            onPageChange: setPage,
          }}
          renderRow={(item) => (
            <article className='owner-activity__card'>
              <div className='owner-activity__card-head'>
                <div className='owner-activity__card-icon' aria-hidden='true'>
                  {activityIcon(item.icon)}
                </div>
                <div className='owner-activity__card-heading'>
                  <div className='owner-activity__card-title'>{item.action}</div>
                  <div className='owner-activity__card-tenant'>{item.tenantName || '--'}</div>
                </div>
              </div>
              <div className='owner-activity__card-detail'>{item.detail}</div>
              <div className='owner-activity__card-meta'>
                <div className='owner-activity__card-meta-row'>
                  <strong>Responsable:</strong> {item.actor || '--'}
                </div>
                <div className='owner-activity__card-meta-row'>
                  <strong>Fecha:</strong> {formatLongDate(item.occurredAt)}
                </div>
              </div>
            </article>
          )}
        />
      </div>
    </section>
  )
}
