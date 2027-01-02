import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined'
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined'
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { SearchInput } from '../../../../shared/components/SearchInput/SearchInput'
import { formatCompactNumber } from '../../../../shared/utils/number'
import {
  ChipButton,
  PrimaryButton,
  LinkButton,
  ExportButton,
} from '../../../../styles/components/buttons.styles'
import { OwnerStatCards } from '../../components/OwnerStatCards/OwnerStatCards'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { OwnerChartCard } from '../../../../shared/components/OwnerChartCard/OwnerChartCard'
import { buildIncomeChips, formatCop, getIncomeColumns } from '../income.constants'
import { IncomeGroupedFilter } from './IncomeGroupedFilter'
import { ExportIncomeModal } from './ExportIncomeModal'
import { useOwnerIncomePage } from '../hooks/useOwnerIncomePage'
import './OwnerIncomePage.css'

export function OwnerIncomePage() {
  const {
    draft,
    setDraft,
    applied,
    data,
    isLoading,
    setPage,
    exportOpen,
    setExportOpen,
    incompleteRange,
    applyDisabled,
    applyFilters,
    clearFilters,
    removeChip,
    onDateFromChange,
    onDateToChange,
  } = useOwnerIncomePage()

  const chips = buildIncomeChips(draft)

  return (
    <section className='owner-income'>
      <PageHeader title='Ingresos' subtitle='Seguimiento de cobros y conciliación por tenant.' />
      <OwnerStatCards
        items={[
          {
            key: 'total',
            label: 'Total recibido',
            value: formatCompactNumber(data.summary.totalReceivedCop),
            meta: 'Pagos confirmados y conciliados.',
          },
          {
            key: 'completed',
            label: 'Completados',
            value: String(data.summary.completedCount),
            meta: 'Pagos completados',
          },
          {
            key: 'pending',
            label: 'Pendiente',
            value: formatCompactNumber(data.summary.pendingAmountCop),
            meta: `${data.summary.pendingCount} facturas emitidas sin cobro.`,
          },
          {
            key: 'tx',
            label: 'Transacciones',
            value: String(data.summary.movementCount),
            meta: 'Registros en el periodo.',
          },
        ]}
      />
      <div className='owner-income__charts'>
        <OwnerChartCard
          type='line'
          title='Ingresos en el tiempo'
          icon={<ShowChartOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byStatus.map((item) => item.label)}
          values={data.charts.byStatus.map((item) => item.count)}
          tooltipLabel={(value) => formatCop(value)}
          yTickFormatter={(value) => formatCompactNumber(value)}
        />
        <OwnerChartCard
          type='doughnut'
          title='Ingresos por método de pago'
          icon={<DonutLargeOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byMethod.map((item) => item.label)}
          values={data.charts.byMethod.map((item) => item.amountCop)}
        />
        <OwnerChartCard
          type='bar'
          title='Estado de los pagos'
          icon={<RuleOutlinedIcon fontSize='inherit' />}
          labels={data.charts.byStatus.map((item) => item.label)}
          values={data.charts.byStatus.map((item) => item.count)}
        />
      </div>
      <div className='owner-income__panel'>
        <DataTable
          title='Listado de ingresos'
          icon={<PaymentsOutlinedIcon aria-hidden='true' />}
          loading={isLoading}
          action={
            <div className='owner-income__table-actions'>
              <LinkButton type='button' className='owner-income__clear-btn' onClick={clearFilters}>
                Limpiar filtros
              </LinkButton>
              <ExportButton
                type='button'
                className='owner-income__export-btn'
                onClick={() => setExportOpen(true)}
              >
                <FileDownloadIcon aria-hidden='true' fontSize='small' />
                Exportar reporte
              </ExportButton>
            </div>
          }
          toolbar={
            <div className='owner-income__filters'>
              <div className='owner-income__toolbar'>
                <SearchInput
                  aria-label='Buscar por tenant o referencia'
                  value={draft.search}
                  onChange={(event) => setDraft({ ...draft, search: event.target.value })}
                  placeholder='Buscar por tenant o referencia'
                />
                <IncomeGroupedFilter draft={draft} onChange={setDraft} />
                <DatePicker
                  label='Fecha desde'
                  value={draft.from}
                  placeholder='Seleccionar'
                  onChange={onDateFromChange}
                />
                <DatePicker
                  label='Fecha hasta'
                  value={draft.to}
                  placeholder='Seleccionar'
                  onChange={onDateToChange}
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
                <div className='owner-income__chips'>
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
          columns={getIncomeColumns()}
          rows={data.items}
          rowKey={(row) => row.id}
          emptyMessage='No hay ingresos que coincidan con los filtros.'
          pagination={{
            page: data.pagination.page,
            totalPages: Math.max(1, data.pagination.totalPages),
            onPageChange: setPage,
          }}
        />
      </div>
      <ExportIncomeModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        initialFilters={applied}
      />
    </section>
  )
}
