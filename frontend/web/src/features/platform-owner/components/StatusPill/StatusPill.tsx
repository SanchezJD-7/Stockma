import './StatusPill.css'

export type StatusPillTone =
  'active' | 'trial' | 'suspended' | 'completed' | 'pending' | 'failed' | 'refunded' | 'neutral'

type Props = {
  label: string
  tone: StatusPillTone
  className?: string
}

export function StatusPill({ label, tone, className }: Props) {
  const classes = ['owner-pill', `owner-pill--${tone}`, className].filter(Boolean).join(' ')
  return <span className={classes}>{label}</span>
}
