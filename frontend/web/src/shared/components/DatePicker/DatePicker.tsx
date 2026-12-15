import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  MONTHS_ES,
  WEEKDAYS_ES,
  formatLongDate,
  parseDateParts,
  toIsoDate,
  todayIso,
} from '../../utils/date'
import { TextActionButton } from '../../../styles/components/buttons.styles'
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined'
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined'
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined'
import './DatePicker.css'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

type CalendarCell = { iso: string; day: number; outside: boolean }

function monthStart(iso: string) {
  const parts = parseDateParts(iso) ?? parseDateParts(todayIso())
  if (!parts) return new Date()
  return new Date(parts.year, parts.month - 1, 1)
}

function buildCells(view: Date): CalendarCell[] {
  const year = view.getFullYear()
  const month = view.getMonth()
  const startDay = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()
  const cells: CalendarCell[] = []

  for (let index = 0; index < 42; index++) {
    const dayNumber = index - startDay + 1
    let day: number
    let monthOffset: number
    let outside = false

    if (dayNumber < 1) {
      day = daysInPrevMonth + dayNumber
      monthOffset = -1
      outside = true
    } else if (dayNumber > daysInMonth) {
      day = dayNumber - daysInMonth
      monthOffset = 1
      outside = true
    } else {
      day = dayNumber
      monthOffset = 0
    }

    cells.push({ iso: toIsoDate(new Date(year, month + monthOffset, day)), day, outside })
  }

  return cells
}

export function DatePicker({ label, value, onChange, placeholder = 'Seleccionar fecha' }: Props) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<Date>(() => monthStart(value))
  const rootRef = useRef<HTMLDivElement>(null)
  const labelId = useId()
  const valueId = useId()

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

  const cells = useMemo(() => buildCells(view), [view])
  const today = todayIso()
  const monthLabel = `${MONTHS_ES[view.getMonth()]} ${view.getFullYear()}`

  const handleTrigger = () => {
    if (open) {
      setOpen(false)
      return
    }
    setView(monthStart(value))
    setOpen(true)
  }

  const selectDate = (iso: string) => {
    onChange(iso)
    setOpen(false)
  }

  const moveMonth = (delta: number) => {
    setView(new Date(view.getFullYear(), view.getMonth() + delta, 1))
  }

  return (
    <div className={`datepicker${open ? ' is-open' : ''}`} ref={rootRef}>
      <span className='datepicker__label' id={labelId}>
        {label}
      </span>
      <button
        type='button'
        className='datepicker__trigger'
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={handleTrigger}
      >
        <span className={`datepicker__value${value ? '' : ' is-placeholder'}`} id={valueId}>
          {value ? formatLongDate(value) : placeholder}
        </span>
        <CalendarTodayOutlinedIcon
          className='datepicker__icon'
          aria-hidden='true'
          fontSize='small'
        />
      </button>
      {open ? (
        <div className='datepicker__menu' role='dialog' aria-label={`Seleccionar ${label}`}>
          <div className='datepicker__head'>
            <button
              type='button'
              className='datepicker__nav'
              aria-label='Mes anterior'
              onClick={() => moveMonth(-1)}
            >
              <ChevronLeftOutlinedIcon aria-hidden='true' fontSize='small' />
            </button>
            <div className='datepicker__month'>{monthLabel}</div>
            <button
              type='button'
              className='datepicker__nav'
              aria-label='Mes siguiente'
              onClick={() => moveMonth(1)}
            >
              <ChevronRightOutlinedIcon aria-hidden='true' fontSize='small' />
            </button>
          </div>

          <div className='datepicker__weekdays'>
            {WEEKDAYS_ES.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>

          <div className='datepicker__days'>
            {cells.map((cell) => {
              const classNames = ['datepicker__day']
              if (cell.outside) classNames.push('is-outside')
              if (cell.iso === today) classNames.push('is-today')
              if (cell.iso === value) classNames.push('is-selected')
              return (
                <button
                  key={cell.iso}
                  type='button'
                  className={classNames.join(' ')}
                  aria-label={formatLongDate(cell.iso)}
                  aria-pressed={cell.iso === value}
                  onClick={() => selectDate(cell.iso)}
                >
                  {cell.day}
                </button>
              )
            })}
          </div>

          <div className='datepicker__foot'>
            <TextActionButton type='button' $muted onClick={() => selectDate('')}>
              Limpiar
            </TextActionButton>
            <TextActionButton
              type='button'
              onClick={() => {
                const iso = todayIso()
                setView(monthStart(iso))
                selectDate(iso)
              }}
            >
              Hoy
            </TextActionButton>
          </div>
        </div>
      ) : null}
    </div>
  )
}
