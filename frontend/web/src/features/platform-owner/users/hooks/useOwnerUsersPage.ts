import { useEffect, useRef, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type { PlatformTenantListItem, PlatformUserListItem } from '../../api/platform-service'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { USERS_PAGE_SIZE } from '../users.constants'

const platformService = new PlatformService()

type UsersResponseState = {
  items: PlatformUserListItem[]
  pagination: { page: number; pageSize: number; totalItems: number; totalPages: number }
}

const EMPTY_USERS: UsersResponseState = {
  items: [],
  pagination: { page: 1, pageSize: USERS_PAGE_SIZE, totalItems: 0, totalPages: 1 },
}

export function useOwnerUsersPage() {
  const [tenantOptions, setTenantOptions] = useState<PlatformTenantListItem[]>([])
  const [tenantSearch, setTenantSearch] = useState('')
  const [tenantSearchApplied, setTenantSearchApplied] = useState('')
  const [selectedTenantId, setSelectedTenantId] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [appliedUserSearch, setAppliedUserSearch] = useState('')
  const [page, setPage] = useState(1)
  const [users, setUsers] = useState<UsersResponseState>(EMPTY_USERS)
  const [selectedUser, setSelectedUser] = useState<PlatformUserListItem | null>(null)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [tenantsLoaded, setTenantsLoaded] = useState(false)
  const usersPagesCacheRef = useRef(new Map<string, UsersResponseState>())

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const loading = useGlobalLoadingStore.getState()
    loading.begin()

    platformService
      .getTenants(
        { search: tenantSearchApplied.trim() || undefined, page: 1, pageSize: 10 },
        controller.signal,
      )
      .then((response) => {
        if (cancelled) return
        setTenantOptions(response.items)
        setSelectedTenantId((current) => {
          if (current && response.items.some((item) => item.id === current)) return current
          return response.items[0]?.id ?? ''
        })
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudieron cargar los tenants.')
        setTenantOptions([])
        setSelectedTenantId('')
      })
      .finally(() => {
        if (!cancelled) setTenantsLoaded(true)
        loading.end()
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [tenantSearchApplied])

  useEffect(() => {
    if (!selectedTenantId) {
      setUsers(EMPTY_USERS)
      setLoadingUsers(!tenantsLoaded)
      return
    }

    const cacheKey = `${selectedTenantId}::${appliedUserSearch.trim()}::${USERS_PAGE_SIZE}::${page}`
    const cached = usersPagesCacheRef.current.get(cacheKey)
    if (cached) {
      setUsers(cached)
      setLoadingUsers(false)
      return
    }

    let cancelled = false
    let ended = false
    const controller = new AbortController()
    const loading = useGlobalLoadingStore.getState()
    const finish = () => {
      if (ended) return
      ended = true
      setLoadingUsers(false)
      loading.end()
    }

    loading.begin()
    setLoadingUsers(true)
    platformService
      .getTenantUsers(
        {
          tenantId: selectedTenantId,
          search: appliedUserSearch.trim() || undefined,
          page,
          pageSize: USERS_PAGE_SIZE,
        },
        controller.signal,
      )
      .then((response) => {
        if (cancelled) return
        const responseKey = `${selectedTenantId}::${appliedUserSearch.trim()}::${USERS_PAGE_SIZE}::${response.pagination.page}`
        usersPagesCacheRef.current.set(responseKey, response)
        setUsers(response)
        if (response.pagination.page !== page) setPage(response.pagination.page)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudieron cargar los usuarios.')
        setUsers(EMPTY_USERS)
      })
      .finally(finish)

    return () => {
      cancelled = true
      controller.abort()
      finish()
    }
  }, [selectedTenantId, appliedUserSearch, page, tenantsLoaded])

  useEffect(() => {
    if (tenantSearch === tenantSearchApplied) return
    const handle = window.setTimeout(() => {
      setTenantSearchApplied(tenantSearch)
    }, 350)
    return () => window.clearTimeout(handle)
  }, [tenantSearch, tenantSearchApplied])

  function applyTenantSearch() {
    setTenantSearchApplied(tenantSearch)
  }

  useEffect(() => {
    if (userSearch === appliedUserSearch) return
    const handle = window.setTimeout(() => {
      setPage(1)
      setAppliedUserSearch(userSearch)
    }, 350)
    return () => window.clearTimeout(handle)
  }, [userSearch, appliedUserSearch])

  function applyUserSearch() {
    setPage(1)
    setAppliedUserSearch(userSearch)
  }

  function clearUserSearch() {
    setUserSearch('')
    setAppliedUserSearch('')
    setPage(1)
  }

  function selectTenant(tenantId: string) {
    setSelectedTenantId(tenantId)
    setPage(1)
  }

  return {
    tenantOptions,
    tenantSearch,
    setTenantSearch,
    applyTenantSearch,
    selectedTenantId,
    selectTenant,
    userSearch,
    setUserSearch,
    applyUserSearch,
    clearUserSearch,
    page,
    setPage,
    users,
    loadingUsers,
    selectedUser,
    setSelectedUser,
  }
}
