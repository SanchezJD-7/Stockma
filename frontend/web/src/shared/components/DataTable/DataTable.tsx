import type { ReactNode } from 'react'
import LinearProgress from '@mui/material/LinearProgress'
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined'
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined'
import {
  PaginationIconButton,
  PaginationNumberButton,
} from '../../../styles/components/buttons.styles'
import './DataTable.css'

export interface DataTableColumn<T> {
  key: string
  label: string
  render: (row: T) => ReactNode
}

export interface DataTablePagination {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

interface Props<T> {
  columns?: DataTableColumn<T>[]
  rows: T[]
  rowKey: (row: T, index: number) => string
  emptyMessage: string
  pagination?: DataTablePagination
  showHeader?: boolean
  renderRow?: (row: T) => ReactNode
  onRowClick?: (row: T) => void
  title?: string
  icon?: ReactNode
  action?: ReactNode
  toolbar?: ReactNode
  loading?: boolean
}

export function DataTable<T>({
  columns = [],
  rows,
  rowKey,
  emptyMessage,
  pagination,
  showHeader = true,
  renderRow,
  onRowClick,
  title,
  icon,
  action,
  toolbar,
  loading = false,
}: Props<T>) {
  const isList = typeof renderRow === 'function'

  return (
    <div className='data-table'>
      {title ? (
        <div className='data-table__head'>
          <h2 className='data-table__title'>
            {icon} {title}
          </h2>
          {action ? <div className='data-table__action'>{action}</div> : null}
        </div>
      ) : null}
      {toolbar}
      {loading ? <LinearProgress className='data-table__progress' /> : null}
      {rows.length === 0 ? (
        loading ? null : (
          <div className='data-table__empty'>{emptyMessage}</div>
        )
      ) : isList ? (
        <div className='data-table__list'>
          {rows.map((row, index) => (
            <div key={rowKey(row, index)} className='data-table__list-row'>
              {renderRow(row)}
            </div>
          ))}
        </div>
      ) : (
        <div className='data-table__wrap'>
          <table className='data-table__table'>
            {showHeader ? (
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={rowKey(row, index)}
                  className={
                    onRowClick ? 'data-table__row data-table__row--clickable' : 'data-table__row'
                  }
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((column) => (
                    <td key={column.key}>{column.render(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > 0 && pagination && pagination.totalPages > 1 ? (
        <div className='data-table__pagination'>
          <div className='data-table__page-btns'>
            <PaginationIconButton
              onClick={() => pagination.onPageChange(Math.max(1, pagination.page - 1))}
              disabled={pagination.page === 1}
              aria-label='Página anterior'
            >
              <ChevronLeftOutlinedIcon aria-hidden='true' className='data-table__page-icon' />
            </PaginationIconButton>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
              <PaginationNumberButton
                key={page}
                data-active={page === pagination.page}
                onClick={() => pagination.onPageChange(page)}
              >
                {page}
              </PaginationNumberButton>
            ))}
            <PaginationIconButton
              onClick={() =>
                pagination.onPageChange(Math.min(pagination.totalPages, pagination.page + 1))
              }
              disabled={pagination.page === pagination.totalPages}
              aria-label='Página siguiente'
            >
              <ChevronRightOutlinedIcon aria-hidden='true' className='data-table__page-icon' />
            </PaginationIconButton>
          </div>
        </div>
      ) : null}
    </div>
  )
}
