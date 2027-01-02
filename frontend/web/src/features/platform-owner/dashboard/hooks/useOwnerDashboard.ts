import { useEffect, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type { PlatformDashboard } from '../../api/platform-service'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'

const platformService = new PlatformService()
let cachedDashboard: PlatformDashboard | null = null
let inflight: Promise<PlatformDashboard> | null = null

export function resetOwnerDashboardCache() {
  cachedDashboard = null
  inflight = null
}

export function useOwnerDashboard() {
  const [dashboard, setDashboard] = useState<PlatformDashboard | null>(cachedDashboard)

  useEffect(() => {
    if (cachedDashboard) {
      setDashboard(cachedDashboard)
      return
    }

    let cancelled = false
    const loading = useGlobalLoadingStore.getState()
    loading.begin()

    inflight ??= platformService.getDashboard()
    inflight
      .then((data) => {
        cachedDashboard = data
        if (!cancelled) setDashboard(data)
      })
      .catch(() => {
        if (!cancelled) notify.error('No se pudo cargar el dashboard')
      })
      .finally(() => {
        inflight = null
        loading.end()
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { dashboard }
}
