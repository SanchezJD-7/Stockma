import { useEffect, useState } from 'react'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import PlatformService from '../../api/platform-service'
import { ActionButton, ChipButton, LinkButton } from '../../../../styles/components/buttons.styles'
import { Modal } from '../../../../shared/components/Modal/Modal'
import { DatePicker } from '../../../../shared/components/DatePicker/DatePicker'
import { validateDateRange } from '../../../../shared/utils/date'
import {
  INCOME_DEFAULT_DRAFT,
  INCOME_METHOD_LABEL,
  INCOME_PERIOD_LABEL,
  INCOME_STATUS_LABEL,
  toIncomeApiFilters,
  type IncomeDraftFilters,
  type IncomeFilterChip,
} from '../income.constants'
import { IncomeGroupedFilter } from './IncomeGroupedFilter'

type Props = {
  open: boolean
  onClose: () => void
  initialFilters: IncomeDraftFilters
}

const platformService = new PlatformService()

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function normalizeFileName(value: string) {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatDateToken(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return ''
  return `${match[3]}-${match[2]}-${match[1]}`
}

function buildDefaultFileName(draft: IncomeDraftFilters) {
  const from = formatDateToken(draft.from)
  const to = formatDateToken(draft.to)
  if (from && to) return `Report_${from}_${to}`
  if (from) return `Report_${from}`
  if (to) return `Report_${to}`
  const now = new Date()
  const today = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`
  return `Report_${today}`
}

function buildChips(draft: IncomeDraftFilters): IncomeFilterChip[] {
  const chips: IncomeFilterChip[] = []
  draft.statuses.forEach((value) =>
    chips.push({
      key: `status-${value}`,
      field: 'statuses',
      value,
      label: `Estado: ${INCOME_STATUS_LABEL[value]}`,
    }),
  )
  draft.methods.forEach((value) =>
    chips.push({
      key: `method-${value}`,
      field: 'methods',
      value,
      label: `Método: ${INCOME_METHOD_LABEL[value]}`,
    }),
  )
  if (draft.period !== 'all')
    chips.push({
      key: `period-${draft.period}`,
      field: 'period',
      label: `Periodo: ${INCOME_PERIOD_LABEL[draft.period]}`,
    })
  return chips
}

export function ExportIncomeModal({ open, onClose, initialFilters }: Props) {
  const [draft, setDraft] = useState<IncomeDraftFilters>(initialFilters)
  const [format, setFormat] = useState<'csv' | 'pdf'>('csv')
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [rejectedDateKey, setRejectedDateKey] = useState('')

  useEffect(() => {
    if (!open) return
    setDraft({
      ...initialFilters,
      statuses: [...initialFilters.statuses],
      methods: [...initialFilters.methods],
    })
    setFormat('csv')
    setFileName('')
    setBusy(false)
    setRejectedDateKey('')
  }, [open, initialFilters])

  const onDateFromChange = (value: string) =>
    setDraft((prev) => ({ ...prev, from: value, period: 'all' }))
  const onDateToChange = (value: string) =>
    setDraft((prev) => ({ ...prev, to: value, period: 'all' }))

  const removeChip = (chip: IncomeFilterChip) => {
    const next: IncomeDraftFilters = {
      ...draft,
      statuses: [...draft.statuses],
      methods: [...draft.methods],
    }
    if (chip.field === 'statuses')
      next.statuses = next.statuses.filter((item) => item !== chip.value)
    if (chip.field === 'methods') next.methods = next.methods.filter((item) => item !== chip.value)
    if (chip.field === 'period') {
      next.period = 'all'
      next.from = ''
      next.to = ''
    }
    setDraft(next)
  }

  const dateKey = `${draft.from}|${draft.to}`
  const incompleteRange = Boolean(draft.from) !== Boolean(draft.to)
  const downloadDisabled = busy || incompleteRange || dateKey === rejectedDateKey

  const handleDownload = async () => {
    if (busy) return
    const error = validateDateRange(draft.from, draft.to)
    if (error) {
      setRejectedDateKey(dateKey)
      notify.error(error)
      return
    }
    const safeName = normalizeFileName(fileName) || buildDefaultFileName(draft)
    setBusy(true)
    const loading = useGlobalLoadingStore.getState()
    loading.begin()
    try {
      const { blob, fileName: downloadedName } = await platformService.downloadIncomeExport(
        toIncomeApiFilters(draft, 1),
        format,
        safeName || undefined,
      )
      triggerBlobDownload(blob, downloadedName)
      notify.success('Archivo descargado correctamente.')
      setFileName('')
    } catch {
      notify.error('No se pudo exportar el reporte. Intenta de nuevo.')
    } finally {
      loading.end()
      setBusy(false)
    }
  }

  const chips = buildChips(draft)

  return (
    <Modal
      open={open}
      title='Exportar reporte'
      subtitle='Configura los filtros y descarga el historial.'
      onClose={onClose}
      className='owner-income__modal--export'
      footer={
        <>
          <ActionButton type='button' $tone='neutral' onClick={onClose} disabled={busy}>
            Cancelar
          </ActionButton>
          <ActionButton
            type='button'
            $tone='positive'
            onClick={() => void handleDownload()}
            disabled={downloadDisabled}
          >
            Descargar
          </ActionButton>
        </>
      }
    >
      <div className='owner-income__modal-label-row'>
        <div className='owner-income__modal-label'>Filtros del reporte</div>
        <LinkButton type='button' onClick={() => setDraft({ ...INCOME_DEFAULT_DRAFT })}>
          Limpiar filtros
        </LinkButton>
      </div>
      <div className='owner-income__modal-filters'>
        <input
          className='owner-income__input'
          aria-label='Buscar por tenant o referencia para exportar'
          value={draft.search}
          onChange={(event) => setDraft({ ...draft, search: event.target.value })}
          placeholder='Buscar por tenant o referencia'
        />
        <IncomeGroupedFilter draft={draft} onChange={setDraft} idPrefix='export-filter' />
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
      </div>
      {chips.length > 0 ? (
        <div className='owner-income__chips'>
          {chips.map((chip) => (
            <ChipButton
              type='button'
              key={chip.key}
              aria-label={`Quitar filtro ${chip.label}`}
              onClick={() => removeChip(chip)}
            >
              {chip.label}
            </ChipButton>
          ))}
        </div>
      ) : null}

      <div className='owner-income__modal-label owner-income__modal-label--section'>Formato</div>
      <div className='owner-income__format-options'>
        {(['csv', 'pdf'] as const).map((fmt) => (
          <label
            key={fmt}
            className={`owner-income__format-option${format === fmt ? ' is-selected' : ''}`}
          >
            <input
              type='radio'
              name='income-export-format'
              value={fmt}
              checked={format === fmt}
              onChange={() => setFormat(fmt)}
            />
            <span className='owner-income__format-radio' aria-hidden='true' />
            <span>
              <span className='owner-income__format-name'>{fmt.toUpperCase()}</span>
              <span className='owner-income__format-desc'>
                {fmt === 'csv'
                  ? 'Compatible con Excel y hojas de cálculo'
                  : 'Documento listo para compartir o imprimir'}
              </span>
            </span>
          </label>
        ))}
      </div>

      <div className='owner-income__modal-label owner-income__modal-label--section'>
        Nombre del archivo
      </div>
      <input
        className='owner-income__input'
        aria-label='Nombre del archivo'
        value={fileName}
        onChange={(event) => setFileName(event.target.value)}
        onBlur={() => setFileName((current) => normalizeFileName(current))}
      />
      <p className='owner-income__field-hint'>Puedes personalizar el nombre del archivo</p>
    </Modal>
  )
}
