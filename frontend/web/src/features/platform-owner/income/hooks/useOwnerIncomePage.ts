import { useEffect, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type { PlatformIncomeResponse } from '../../api/platform-service'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { useDateRangeGuard } from '../../../../shared/hooks/useDateRangeGuard'
import {
  INCOME_DEFAULT_DRAFT,
  sameIncomeDraft,
  toIncomeApiFilters,
  type IncomeDraftFilters,
  type IncomeChipField,
} from '../income.constants'

const platformService = new PlatformService()
const EMPTY_RESPONSE: PlatformIncomeResponse = {
  summary: {
    totalReceivedCop: 0,
    completedCount: 0,
    pendingAmountCop: 0,
    pendingCount: 0,
    movementCount: 0,
  },
  charts: { evolution: [], byMethod: [], byStatus: [] },
  items: [],
  pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
}

export function useOwnerIncomePage() {
  const [draft, setDraft] = useState<IncomeDraftFilters>(INCOME_DEFAULT_DRAFT)
  const [applied, setApplied] = useState<IncomeDraftFilters>(INCOME_DEFAULT_DRAFT)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<PlatformIncomeResponse>(EMPTY_RESPONSE)
  const [isLoading, setIsLoading] = useState(true)
  const [exportOpen, setExportOpen] = useState(false)
  const { incompleteRange, isRejected, validate, clearRejected } = useDateRangeGuard(
    draft.from,
    draft.to,
  )

  useEffect(() => {
    let cancelled = false
    let ended = false
    const controller = new AbortController()
    const loading = useGlobalLoadingStore.getState()
    const finish = () => {
      if (ended) return
      ended = true
      setIsLoading(false)
      loading.end()
    }
    loading.begin()
    setIsLoading(true)
    platformService
      .getIncome(toIncomeApiFilters(applied, page), controller.signal)
      .then((response) => {
        if (cancelled) return
        setData(response)
        if (response.pagination.page !== page) setPage(response.pagination.page)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudieron cargar los ingresos. Intenta de nuevo.')
        setData(EMPTY_RESPONSE)
      })
      .finally(finish)

    return () => {
      cancelled = true
      controller.abort()
      finish()
    }
  }, [applied, page])

  const applyDisabled = sameIncomeDraft(draft, applied) || incompleteRange || isRejected
  const applyFilters = () => {
    if (!validate()) return
    setPage(1)
    setApplied({ ...draft, statuses: [...draft.statuses], methods: [...draft.methods] })
  }
  const clearFilters = () => {
    clearRejected()
    setDraft({ ...INCOME_DEFAULT_DRAFT })
    setApplied({ ...INCOME_DEFAULT_DRAFT })
    setPage(1)
  }
  const removeChip = (field: IncomeChipField, value?: string) => {
    const next: IncomeDraftFilters = {
      ...draft,
      statuses: [...draft.statuses],
      methods: [...draft.methods],
    }
    if (field === 'statuses') next.statuses = next.statuses.filter((item) => item !== value)
    if (field === 'methods') next.methods = next.methods.filter((item) => item !== value)
    if (field === 'period') {
      next.period = 'all'
      next.from = ''
      next.to = ''
    }
    setDraft(next)
  }
  const onDateFromChange = (value: string) =>
    setDraft((prev) => ({ ...prev, from: value, period: 'all' }))
  const onDateToChange = (value: string) =>
    setDraft((prev) => ({ ...prev, to: value, period: 'all' }))

  return {
    draft,
    setDraft,
    applied,
    data,
    isLoading,
    page,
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
  }
}
