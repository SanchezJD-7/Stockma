import { useEffect, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type { PlatformActivityFilters, PlatformActivityResponse } from '../../api/platform-service'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { useDateRangeGuard } from '../../../../shared/hooks/useDateRangeGuard'

const PAGE_SIZE = 12
const platformService = new PlatformService()

const EMPTY_RESPONSE: PlatformActivityResponse = {
  items: [],
  pagination: { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 0 },
}

export type ActivityDraftFilters = {
  search: string
  dateFrom: string
  dateTo: string
}

const DEFAULT_DRAFT: ActivityDraftFilters = { search: '', dateFrom: '', dateTo: '' }

function sameDraft(a: ActivityDraftFilters, b: ActivityDraftFilters) {
  return a.search === b.search && a.dateFrom === b.dateFrom && a.dateTo === b.dateTo
}

function toApiFilters(filters: ActivityDraftFilters, page: number): PlatformActivityFilters {
  return {
    search: filters.search.trim() || undefined,
    dateFrom: filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`).toISOString() : undefined,
    dateTo: filters.dateTo ? new Date(`${filters.dateTo}T23:59:59.999`).toISOString() : undefined,
    page,
    pageSize: PAGE_SIZE,
  }
}

export function useOwnerActivityPage() {
  const [draft, setDraft] = useState<ActivityDraftFilters>(DEFAULT_DRAFT)
  const [applied, setApplied] = useState<ActivityDraftFilters>(DEFAULT_DRAFT)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<PlatformActivityResponse>(EMPTY_RESPONSE)
  const [isLoading, setIsLoading] = useState(true)
  const { incompleteRange, isRejected, validate, clearRejected } = useDateRangeGuard(
    draft.dateFrom,
    draft.dateTo,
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
      .getActivity(toApiFilters(applied, page), controller.signal)
      .then((response) => {
        if (cancelled) return
        setData(response)
        if (response.pagination.page !== page) setPage(response.pagination.page)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudo cargar la actividad')
        setData(EMPTY_RESPONSE)
      })
      .finally(finish)

    return () => {
      cancelled = true
      controller.abort()
      finish()
    }
  }, [applied, page])

  const applyDisabled = sameDraft(draft, applied) || incompleteRange || isRejected

  const applyFilters = () => {
    if (!validate()) return
    setPage(1)
    setApplied({ ...draft })
  }

  const clearFilters = () => {
    clearRejected()
    setDraft(DEFAULT_DRAFT)
    setApplied(DEFAULT_DRAFT)
    setPage(1)
  }

  const hasAppliedFilters = Boolean(applied.search || applied.dateFrom || applied.dateTo)

  return {
    draft,
    setDraft,
    data,
    isLoading,
    page,
    setPage,
    incompleteRange,
    applyDisabled,
    applyFilters,
    clearFilters,
    hasAppliedFilters,
  }
}
