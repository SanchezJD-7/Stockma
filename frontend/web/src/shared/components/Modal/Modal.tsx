import type { ReactNode } from 'react'
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined'
import './Modal.css'

type Props = {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  ariaLabel?: string
  className?: string
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  ariaLabel,
  className,
}: Props) {
  if (!open) return null

  return (
    <div
      className='app-modal__backdrop'
      role='dialog'
      aria-modal='true'
      aria-label={ariaLabel ?? title}
    >
      <div className={`app-modal${className ? ` ${className}` : ''}`}>
        <div className='app-modal__head'>
          <div>
            <h3 className='app-modal__title'>{title}</h3>
            {subtitle ? <p className='app-modal__subtitle'>{subtitle}</p> : null}
          </div>
          <button type='button' className='app-modal__close' aria-label='Cerrar' onClick={onClose}>
            <CloseOutlinedIcon aria-hidden='true' fontSize='small' />
          </button>
        </div>
        <div className='app-modal__body'>{children}</div>
        {footer ? <div className='app-modal__footer'>{footer}</div> : null}
      </div>
    </div>
  )
}
