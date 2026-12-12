import { create } from 'zustand'

export type NotifySeverity = 'error' | 'warning' | 'info' | 'success'

export const TOAST_DURATION_MS = 6000

export interface Toast {
  id: number
  message: string
  severity: NotifySeverity
  durationMs: number
}

interface NotifyState {
  toasts: Toast[]
  push: (message: string, severity: NotifySeverity) => void
  dismiss: (id: number) => void
}

let nextId = 0

export const useNotify = create<NotifyState>((set) => ({
  toasts: [],
  push: (message, severity) => {
    const id = ++nextId
    set((state) => ({
      toasts: [...state.toasts, { id, message, severity, durationMs: TOAST_DURATION_MS }],
    }))
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}))

export const notify = {
  error: (message: string) => useNotify.getState().push(message, 'error'),
  warning: (message: string) => useNotify.getState().push(message, 'warning'),
  info: (message: string) => useNotify.getState().push(message, 'info'),
  success: (message: string) => useNotify.getState().push(message, 'success'),
}
