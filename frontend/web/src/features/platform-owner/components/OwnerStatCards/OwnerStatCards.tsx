import type { ReactNode } from 'react'
import './OwnerStatCards.css'

export type OwnerStatCardItem = {
  key: string
  label: string
  value: ReactNode
  meta: ReactNode
}

type Props = {
  items: OwnerStatCardItem[]
}

export function OwnerStatCards({ items }: Props) {
  return (
    <div className='owner-stat-cards'>
      {items.map((card) => (
        <div className='owner-stat-cards__card' key={card.key}>
          <div className='owner-stat-cards__label'>{card.label}</div>
          <div className='owner-stat-cards__value'>{card.value}</div>
          <p className='owner-stat-cards__meta'>{card.meta}</p>
        </div>
      ))}
    </div>
  )
}
