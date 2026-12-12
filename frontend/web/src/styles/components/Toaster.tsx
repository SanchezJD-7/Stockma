import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
import { useNotify, type Toast as ToastModel } from '../../shared/notify/notify'
import { FormAlert } from './FormAlert'
import { ProgressBar, ProgressTrack, ToastCard, ToastItem, Viewport } from './Toaster.styles'

const EXIT_MS = 220

function ToastRow({ toast, onDismiss }: { toast: ToastModel; onDismiss: (id: number) => void }) {
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setClosing(true), toast.durationMs)
    return () => window.clearTimeout(timer)
  }, [toast.durationMs, toast.id])

  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(() => onDismiss(toast.id), EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [closing, onDismiss, toast.id])

  return (
    <ToastItem
      $closing={closing}
      className={closing ? 'toast-item toast-item--closing' : 'toast-item'}
    >
      <ToastCard>
        <FormAlert severity={toast.severity}>{toast.message}</FormAlert>
        <ProgressTrack $severity={toast.severity} aria-hidden='true'>
          <ProgressBar
            $durationMs={toast.durationMs}
            $closing={closing}
            className={`toast-progress toast-progress--${toast.severity}`}
          />
        </ProgressTrack>
      </ToastCard>
    </ToastItem>
  )
}

export function Toaster() {
  const toasts = useNotify((state) => state.toasts)
  const dismiss = useNotify((state) => state.dismiss)

  if (toasts.length === 0) return null

  return createPortal(
    <Viewport aria-live='polite' aria-label='Notificaciones'>
      {toasts.map((toast) => (
        <ToastRow key={toast.id} toast={toast} onDismiss={dismiss} />
      ))}
    </Viewport>,
    document.body,
  )
}
