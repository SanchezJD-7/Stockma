import type { ReactNode } from 'react'
import './PageHeader.css'

type Props = {
  title: string
  subtitle?: string
  action?: ReactNode
}

export function PageHeader({ title, subtitle, action }: Props) {
  return (
    <div className='page-header'>
      <div>
        <h1 className='page-header__title'>{title}</h1>
        {subtitle ? <p className='page-header__subtitle'>{subtitle}</p> : null}
      </div>
      {action ? <div className='page-header__action'>{action}</div> : null}
    </div>
  )
}
