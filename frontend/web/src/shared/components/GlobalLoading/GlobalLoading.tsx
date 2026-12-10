import { useGlobalLoadingStore } from '../../state/loading-store'
import { FullScreenProgress } from '../FullScreenProgress/FullScreenProgress'

export function GlobalLoading() {
  const visible = useGlobalLoadingStore((state) => state.visible)
  if (!visible) return null
  return <FullScreenProgress />
}
