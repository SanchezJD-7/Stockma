import type { ReactNode } from 'react'
import './ProfileSectionCard.css'

type Props = {
  id: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function ProfileSectionCard({ id, title, subtitle, children, footer }: Props) {
  const titleId = `${id}-title`

  return (
    <section className='profile-section-card' aria-labelledby={titleId}>
      <div className='profile-section-card__head'>
        <h2 className='profile-section-card__title' id={titleId}>
          {title}
        </h2>
        <p className='profile-section-card__sub'>{subtitle}</p>
      </div>
      {children}
      {footer ? <div className='profile-section-card__footer'>{footer}</div> : null}
    </section>
  )
}
