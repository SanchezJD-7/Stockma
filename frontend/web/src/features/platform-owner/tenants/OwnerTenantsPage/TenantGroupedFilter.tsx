import { Fragment, useEffect, useRef, useState } from 'react'
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined'
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined'
import CheckBoxOutlineBlankOutlinedIcon from '@mui/icons-material/CheckBoxOutlineBlankOutlined'

import type { TenantStatus } from '../../api/platform-service'

export type TenantSortValue = 'recent' | 'oldest' | 'az'

export type TenantDraftFilters = {
  search: string
  sort: TenantSortValue
  statuses: TenantStatus[]
  plans: string[]
  businessTypes: string[]
  from: string
  to: string
}

const TENANT_SORT_OPTIONS: Array<{ value: TenantSortValue; label: string }> = [
  { value: 'recent', label: 'Más reciente' },
  { value: 'oldest', label: 'Más antiguo' },
  { value: 'az', label: 'A-Z' },
]

const TENANT_STATUS_OPTIONS: Array<{ value: TenantStatus; label: string }> = [
  { value: 'Active', label: 'Activo' },
  { value: 'Trial', label: 'En prueba' },
  { value: 'Suspended', label: 'Suspendido' },
]

const TENANT_PLAN_OPTIONS = ['Básico', 'Intermedio', 'Avanzado', 'Personalizado']
const TENANT_BUSINESS_TYPE_OPTIONS = ['Droguerías', 'Supermercado', 'Veterinaria']

export const TENANT_DEFAULT_DRAFT: TenantDraftFilters = {
  search: '',
  sort: 'recent',
  statuses: [],
  plans: [],
  businessTypes: [],
  from: '',
  to: '',
}

function toggleTenantListValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

type Props = {
  draft: TenantDraftFilters
  onChange: (next: TenantDraftFilters) => void
}

export function TenantGroupedFilter({ draft, onChange }: Props) {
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

  const triggerLabel =
    TENANT_SORT_OPTIONS.find((option) => option.value === draft.sort)?.label ?? 'Más reciente'

  return (
    <div
      className={`owner-tenants__select owner-tenants__group-filter${open ? ' is-open' : ''}`}
      ref={rootRef}
    >
      <button
        type='button'
        className='owner-tenants__select-trigger'
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-label='Ordenar y filtrar'
        onClick={() => setOpen((value) => !value)}
      >
        <span className='owner-tenants__select-value'>{triggerLabel}</span>
        <ExpandMoreOutlinedIcon
          className='owner-tenants__select-caret'
          aria-hidden='true'
          fontSize='small'
        />
      </button>
      <div
        className='owner-tenants__select-menu owner-tenants__group-menu'
        role='listbox'
        aria-multiselectable='true'
      >
        <div className='owner-tenants__select-group'>Ordenar</div>
        {TENANT_SORT_OPTIONS.map((option) => {
          const isSelected = draft.sort === option.value
          return (
            <button
              key={option.value}
              type='button'
              className={`owner-tenants__select-option${isSelected ? ' is-selected' : ''}`}
              role='option'
              aria-selected={isSelected}
              onClick={() => onChange({ ...draft, sort: option.value })}
            >
              <span className='owner-tenants__select-option-label'>{option.label}</span>
            </button>
          )
        })}

        {[
          {
            title: 'Rubro',
            options: TENANT_BUSINESS_TYPE_OPTIONS.map((value) => ({
              key: value,
              label: value,
              selected: draft.businessTypes.includes(value),
              toggle: () =>
                onChange({
                  ...draft,
                  businessTypes: toggleTenantListValue(draft.businessTypes, value),
                }),
            })),
          },
          {
            title: 'Estado',
            options: TENANT_STATUS_OPTIONS.map((option) => ({
              key: option.value,
              label: option.label,
              selected: draft.statuses.includes(option.value),
              toggle: () =>
                onChange({
                  ...draft,
                  statuses: toggleTenantListValue(draft.statuses, option.value),
                }),
            })),
          },
          {
            title: 'Plan',
            options: TENANT_PLAN_OPTIONS.map((value) => ({
              key: value,
              label: value,
              selected: draft.plans.includes(value),
              toggle: () =>
                onChange({ ...draft, plans: toggleTenantListValue(draft.plans, value) }),
            })),
          },
        ].map((group) => (
          <Fragment key={group.title}>
            <div className='owner-tenants__select-group'>{group.title}</div>
            {group.options.map((option) => (
              <button
                key={option.key}
                type='button'
                className={`owner-tenants__select-option${option.selected ? ' is-selected' : ''}`}
                role='option'
                aria-selected={option.selected}
                onClick={option.toggle}
              >
                {option.selected ? (
                  <CheckBoxOutlinedIcon
                    className='owner-tenants__select-check'
                    aria-hidden='true'
                    fontSize='small'
                  />
                ) : (
                  <CheckBoxOutlineBlankOutlinedIcon
                    className='owner-tenants__select-check'
                    aria-hidden='true'
                    fontSize='small'
                  />
                )}
                <span className='owner-tenants__select-option-label'>{option.label}</span>
              </button>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  )
}
