import { useEffect } from 'react'
import './ProfileModalShell.css'

type Props = {
  id: string
  title: string
  subtitle: string
  open: boolean
  onCancel: () => void
  cardSize?: 'small' | 'narrow'
  children: React.ReactNode
  footer: React.ReactNode
}

export function ProfileModalShell({
  id,
  title,
  subtitle,
  open,
  onCancel,
  cardSize = 'small',
  children,
  footer,
}: Props) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open) return null

  const titleId = `${id}-title`
  return (
    <div
      className='profile-modal__backdrop'
      id={id}
      aria-hidden='false'
      onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className={`profile-modal__card is-${cardSize}`}
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
      >
        <div className='profile-modal__head'>
          <div className='profile-modal__head-main'>
            <h3 className='profile-modal__title' id={titleId}>
              {title}
            </h3>
            <p className='profile-modal__sub'>{subtitle}</p>
          </div>
        </div>
        <div className='profile-modal__body'>{children}</div>
        <div className='profile-modal__footer'>{footer}</div>
      </div>
    </div>
  )
}
