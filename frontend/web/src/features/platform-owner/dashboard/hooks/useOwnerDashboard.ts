import { useCallback, useEffect, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type { PlatformDashboard } from '../../api/platform-service'
import { notify } from '../../../../shared/notify/notify'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'

const platformService = new PlatformService()

export function useOwnerDashboard() {
  const [dashboard, setDashboard] = useState<PlatformDashboard | null>(null)

  const load = useCallback(async (signal?: AbortSignal) => {
    const loading = useGlobalLoadingStore.getState()
    loading.begin()
    try {
      const data = await platformService.getDashboard()
      if (signal?.aborted) return
      setDashboard(data)
    } catch {
      if (signal?.aborted) return
      notify.error('No se pudo cargar el dashboard')
    } finally {
      loading.end()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  return { dashboard }
}
