import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined'
import type { ReactNode } from 'react'
import './AccessDeniedPage.css'

type Props = {
  chipLabel: string
  title: string
  description: ReactNode
  actionLabel: string
  actionHref: string
  actionIcon: ReactNode
}

export function AccessDeniedPage({
  chipLabel,
  title,
  description,
  actionLabel,
  actionHref,
  actionIcon,
}: Props) {
  return (
    <main className='access-denied'>
      <section className='access-denied__card'>
        <div className='access-denied__icon-wrap'>
          <BlockOutlinedIcon aria-hidden='true' />
        </div>
        <p className='access-denied__chip'>{chipLabel}</p>
        <h1 className='access-denied__title'>{title}</h1>
        <p className='access-denied__description'>{description}</p>
        <a className='access-denied__action' href={actionHref}>
          {actionIcon}
          {actionLabel}{' '}
        </a>
      </section>
    </main>
  )
}
