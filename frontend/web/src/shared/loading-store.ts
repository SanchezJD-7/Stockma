import { create } from 'zustand'

const SHOW_DELAY_MS = 200
const HIDE_DELAY_MS = 150

let showTimer: ReturnType<typeof setTimeout> | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null

function clearShowTimer() {
  if (showTimer) {
    clearTimeout(showTimer)
    showTimer = null
  }
}

function clearHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

interface GlobalLoadingState {
  pending: number
  visible: boolean
  begin: () => void
  end: () => void
}

export const useGlobalLoadingStore = create<GlobalLoadingState>((set, get) => ({
  pending: 0,
  visible: false,
  begin: () => {
    clearHideTimer()
    const pending = get().pending + 1
    set({ pending })

    if (!get().visible && !showTimer) {
      showTimer = setTimeout(() => {
        showTimer = null
        if (get().pending > 0) {
          set({ visible: true })
        }
      }, SHOW_DELAY_MS)
    }
  },
  end: () => {
    const pending = Math.max(0, get().pending - 1)
    set({ pending })

    if (pending > 0) return

    clearShowTimer()
    clearHideTimer()
    hideTimer = setTimeout(() => {
      hideTimer = null
      if (get().pending === 0) {
        set({ visible: false })
      }
    }, HIDE_DELAY_MS)
  },
}))
