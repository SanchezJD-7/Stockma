import { useEffect, useRef, useState } from 'react'
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined'
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined'
import CheckBoxOutlineBlankOutlinedIcon from '@mui/icons-material/CheckBoxOutlineBlankOutlined'

import type {
  PlatformPaymentMethod,
  PlatformPaymentStatus,
  PlatformIncomePeriod,
} from '../../api/platform-service'
import {
  INCOME_METHOD_LABEL,
  INCOME_PERIOD_LABEL,
  INCOME_STATUS_LABEL,
  periodRange,
  toggleIncomeListValue,
  type IncomeDraftFilters,
} from '../income.constants'

type Props = {
  draft: IncomeDraftFilters
  onChange: (next: IncomeDraftFilters) => void
  idPrefix?: string
}

export function IncomeGroupedFilter({ draft, onChange, idPrefix = 'income-filter' }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      className={`owner-income__select owner-income__group-filter${open ? ' is-open' : ''}`}
      ref={rootRef}
    >
      <button
        type='button'
        className='owner-income__select-trigger'
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-label='Filtros'
        onClick={() => setOpen((value) => !value)}
      >
        <span className='owner-income__select-label'>Filtros</span>
        <ExpandMoreOutlinedIcon
          className='owner-income__select-arrow'
          aria-hidden='true'
          fontSize='small'
        />
      </button>
      <div
        className='owner-income__select-menu owner-income__group-menu'
        role='listbox'
        aria-multiselectable='true'
      >
        <div className='owner-income__select-group'>Estado</div>
        {(Object.keys(INCOME_STATUS_LABEL) as PlatformPaymentStatus[]).map((status) => {
          const selected = draft.statuses.includes(status)
          return (
            <button
              key={`${idPrefix}-status-${status}`}
              type='button'
              role='option'
              aria-selected={selected}
              className={`owner-income__select-option${selected ? ' is-selected' : ''}`}
              onClick={() =>
                onChange({ ...draft, statuses: toggleIncomeListValue(draft.statuses, status) })
              }
            >
              {selected ? (
                <CheckBoxOutlinedIcon
                  className='owner-income__select-check'
                  aria-hidden='true'
                  fontSize='small'
                />
              ) : (
                <CheckBoxOutlineBlankOutlinedIcon
                  className='owner-income__select-check'
                  aria-hidden='true'
                  fontSize='small'
                />
              )}
              <span className='owner-income__select-option-label'>
                {INCOME_STATUS_LABEL[status]}
              </span>
            </button>
          )
        })}

        <div className='owner-income__select-group'>Método</div>
        {(Object.keys(INCOME_METHOD_LABEL) as PlatformPaymentMethod[]).map((method) => {
          const selected = draft.methods.includes(method)
          return (
            <button
              key={`${idPrefix}-method-${method}`}
              type='button'
              role='option'
              aria-selected={selected}
              className={`owner-income__select-option${selected ? ' is-selected' : ''}`}
              onClick={() =>
                onChange({ ...draft, methods: toggleIncomeListValue(draft.methods, method) })
              }
            >
              {selected ? (
                <CheckBoxOutlinedIcon
                  className='owner-income__select-check'
                  aria-hidden='true'
                  fontSize='small'
                />
              ) : (
                <CheckBoxOutlineBlankOutlinedIcon
                  className='owner-income__select-check'
                  aria-hidden='true'
                  fontSize='small'
                />
              )}
              <span className='owner-income__select-option-label'>
                {INCOME_METHOD_LABEL[method]}
              </span>
            </button>
          )
        })}

        <div className='owner-income__select-group'>Periodo</div>
        {(Object.keys(INCOME_PERIOD_LABEL) as PlatformIncomePeriod[]).map((period) => {
          const selected = draft.period === period
          return (
            <button
              key={`${idPrefix}-period-${period}`}
              type='button'
              role='option'
              aria-selected={selected}
              className={`owner-income__select-option${selected ? ' is-selected' : ''}`}
              onClick={() => {
                const range = periodRange(period)
                onChange({ ...draft, period, from: range.from, to: range.to })
                setOpen(false)
              }}
            >
              <span className='owner-income__select-option-label'>
                {INCOME_PERIOD_LABEL[period]}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
