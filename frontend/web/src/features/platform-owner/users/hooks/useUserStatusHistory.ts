import { useEffect, useState } from 'react'
import PlatformService from '../../api/platform-service'
import type { PlatformUserStatusHistoryItem } from '../../api/platform-service'
import { useGlobalLoadingStore } from '../../../../shared/state/loading-store'
import { notify } from '../../../../shared/notify/notify'

const platformService = new PlatformService()

export function useUserStatusHistory(tenantId: string, userId: string) {
  const [items, setItems] = useState<PlatformUserStatusHistoryItem[]>([])

  useEffect(() => {
    let cancelled = false
    let ended = false
    const controller = new AbortController()
    const loading = useGlobalLoadingStore.getState()
    const finish = () => {
      if (ended) return
      ended = true
      loading.end()
    }

    loading.begin()
    platformService
      .getUserStatusHistory(tenantId, userId, controller.signal)
      .then((response) => {
        if (cancelled) return
        setItems(response.items)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return
        notify.error('No se pudo cargar el historial de estado')
        setItems([])
      })
      .finally(finish)

    return () => {
      cancelled = true
      controller.abort()
      finish()
    }
  }, [tenantId, userId])

  return { items }
}
