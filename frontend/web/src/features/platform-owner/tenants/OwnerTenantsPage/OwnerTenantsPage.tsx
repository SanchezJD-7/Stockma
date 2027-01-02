import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined'
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { SearchInput } from '../../../../shared/components/SearchInput/SearchInput'
import { ChipButton, LinkButton, PrimaryButton } from '../../../../styles/components/buttons.styles'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { OwnerChartCard } from '../../../../shared/components/OwnerChartCard/OwnerChartCard'
import { TenantGroupedFilter } from './TenantGroupedFilter'
import { TenantDetailModal } from '../../components/TenantDetailModal/TenantDetailModal'
import { getTenantColumns, tenantStatusLabel } from '../tenants.columns'
import { useOwnerTenantsPage, type TenantFilterChip } from '../hooks/useOwnerTenantsPage'
import './OwnerTenantsPage.css'

export function OwnerTenantsPage() {
  const {
    draft,
    setDraft,
    data,
    isLoading,
    setPage,
    selected,
    setSelected,
    incompleteRange,
    applyDisabled,
    applyFilters,
    clearFilters,
    removeChip,
  } = useOwnerTenantsPage()

  const chips: TenantFilterChip[] = []
  draft.businessTypes.forEach((value) => {
    chips.push({
      key: `businessTypes-${value}`,
      field: 'businessTypes',
      value,
      label: `Rubro: ${value}`,
    })
  })
  draft.statuses.forEach((value) => {
    chips.push({
      key: `statuses-${value}`,
      field: 'statuses',
      value,
      label: `Estado: ${tenantStatusLabel(value)}`,
    })
  })
  draft.plans.forEach((value) => {
    chips.push({ key: `plans-${value}`, field: 'plans', value, label: `Plan: ${value}` })
  })

  return (
    <section className='owner-tenants'>
      <PageHeader
        title='Tenants'
        subtitle='Gestión de tenants suscritos, búsqueda, detalle y estado de los negocios en la plataforma.'
      />

      <div className='owner-tenants__panel'>
        <DataTable
          title='Listado de tenants'
          icon={<StorefrontOutlinedIcon aria-hidden='true' />}
          loading={isLoading}
          action={
            <LinkButton type='button' onClick={clearFilters}>
              Limpiar filtros
            </LinkButton>
          }
          toolbar={
            <div className='owner-tenants__filters'>
              <div className='owner-tenants__toolbar'>
                <SearchInput
                  aria-label='Buscar por negocio o administrador'
                  value={draft.search}
                  onChange={(event) => setDraft({ ...draft, search: event.target.value })}
                  placeholder='Buscar por negocio o administrador'
                />
                <TenantGroupedFilter draft={draft} onChange={setDraft} />
                <DatePicker
                  label='Fecha desde'
                  value={draft.from}
                  placeholder='Seleccionar'
                  onChange={(value) => setDraft({ ...draft, from: value })}
                />
                <DatePicker
                  label='Fecha hasta'
                  value={draft.to}
                  placeholder='Seleccionar'
                  onChange={(value) => setDraft({ ...draft, to: value })}
                />
                <PrimaryButton
                  type='button'
                  onClick={applyFilters}
                  disabled={applyDisabled}
                  title={incompleteRange ? 'Selecciona la fecha desde y la fecha hasta' : undefined}
                >
                  Aplicar filtros
                </PrimaryButton>
              </div>
              {chips.length > 0 ? (
                <div className='owner-tenants__chips'>
                  {chips.map((chip) => (
                    <ChipButton
                      type='button'
                      key={chip.key}
                      aria-label={`Quitar filtro ${chip.label}`}
                      onClick={() => removeChip(chip.field, chip.value)}
                    >
                      {chip.label}
                    </ChipButton>
                  ))}
                </div>
              ) : null}
            </div>
          }
          columns={getTenantColumns()}
          rows={data.items}
          rowKey={(row) => row.id}
          emptyMessage='No hay tenants que coincidan con los filtros.'
          pagination={{
            page: data.pagination.page,
            totalPages: Math.max(1, data.pagination.totalPages),
            onPageChange: setPage,
          }}
          onRowClick={(row) => setSelected(row)}
        />
      </div>

      <div className='owner-tenants__charts'>
        <OwnerChartCard
          type='doughnut'
          title='Tenants por estado'
          icon={<DonutLargeOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byStatus.map((item) => item.label)}
          values={data.charts.byStatus.map((item) => item.count)}
        />
        <OwnerChartCard
          type='bar'
          title='Tenants por plan'
          icon={<BarChartOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byPlan.map((item) => item.label)}
          values={data.charts.byPlan.map((item) => item.count)}
        />
        <OwnerChartCard
          type='bar'
          title='Tenants por tipo de negocio'
          icon={<CategoryOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byBusinessType.map((item) => item.label)}
          values={data.charts.byBusinessType.map((item) => item.count)}
        />
      </div>

      {selected ? (
        <TenantDetailModal tenant={selected} onClose={() => setSelected(null)} showActions />
      ) : null}
    </section>
  )
}
