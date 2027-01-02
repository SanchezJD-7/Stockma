import { useEffect, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type {
  PlatformTenantListItem,
  PlatformTenantsFilters,
  PlatformTenantsResponse,
} from '../../api/platform-service'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { useDateRangeGuard } from '../../../../shared/hooks/useDateRangeGuard'
import {
  TENANT_DEFAULT_DRAFT,
  type TenantDraftFilters,
  type TenantSortValue,
} from '../OwnerTenantsPage/TenantGroupedFilter'

const PAGE_SIZE = 10
const platformService = new PlatformService()

const SORT_TO_API: Record<TenantSortValue, PlatformTenantsFilters['sort']> = {
  recent: 'recent',
  oldest: 'oldest',
  az: 'az',
}

function sameDraft(a: TenantDraftFilters, b: TenantDraftFilters) {
  return (
    a.search === b.search &&
    a.sort === b.sort &&
    a.from === b.from &&
    a.to === b.to &&
    a.statuses.join('|') === b.statuses.join('|') &&
    a.plans.join('|') === b.plans.join('|') &&
    a.businessTypes.join('|') === b.businessTypes.join('|')
  )
}

function toApiFilters(filters: TenantDraftFilters, page: number): PlatformTenantsFilters {
  return {
    search: filters.search.trim() || undefined,
    status: filters.statuses.length > 0 ? filters.statuses : undefined,
    plan: filters.plans.length > 0 ? filters.plans : undefined,
    businessType: filters.businessTypes.length > 0 ? filters.businessTypes : undefined,
    from: filters.from ? new Date(`${filters.from}T00:00:00`).toISOString() : undefined,
    to: filters.to ? new Date(`${filters.to}T23:59:59.999`).toISOString() : undefined,
    sort: SORT_TO_API[filters.sort],
    page,
    pageSize: PAGE_SIZE,
  }
}

const EMPTY_RESPONSE: PlatformTenantsResponse = {
  items: [],
  pagination: { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 },
  charts: { byStatus: [], byPlan: [], byBusinessType: [] },
}

export type TenantChipField = 'statuses' | 'plans' | 'businessTypes'

export type TenantFilterChip = {
  key: string
  field: TenantChipField
  value: string
  label: string
}

export function useOwnerTenantsPage() {
  const [draft, setDraft] = useState<TenantDraftFilters>(TENANT_DEFAULT_DRAFT)
  const [applied, setApplied] = useState<TenantDraftFilters>(TENANT_DEFAULT_DRAFT)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<PlatformTenantListItem | null>(null)
  const [data, setData] = useState<PlatformTenantsResponse>(EMPTY_RESPONSE)
  const [isLoading, setIsLoading] = useState(true)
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
      .getTenants(toApiFilters(applied, page), controller.signal)
      .then((response) => {
        if (cancelled) return
        setData(response)
        if (response.pagination.page !== page) setPage(response.pagination.page)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudieron cargar los tenants. Intenta de nuevo.')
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
    setDraft(TENANT_DEFAULT_DRAFT)
    setApplied(TENANT_DEFAULT_DRAFT)
    setPage(1)
  }

  const removeChip = (field: TenantChipField, value?: string) => {
    const next: TenantDraftFilters = {
      ...draft,
      statuses: [...draft.statuses],
      plans: [...draft.plans],
      businessTypes: [...draft.businessTypes],
    }

    if (field === 'statuses') next.statuses = next.statuses.filter((item) => item !== value)
    if (field === 'plans') next.plans = next.plans.filter((item) => item !== value)
    if (field === 'businessTypes')
      next.businessTypes = next.businessTypes.filter((item) => item !== value)

    setDraft(next)
  }

  return {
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
  }
}
