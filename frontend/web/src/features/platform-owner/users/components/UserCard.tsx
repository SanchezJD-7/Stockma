import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import { GhostButton } from '../../../../styles/components/buttons.styles'
import type { PlatformUserListItem } from '../../api/platform-service'
import { StatusPill } from '../../components/StatusPill/StatusPill'
import type { StatusPillTone } from '../../components/StatusPill/StatusPill'
import {
  formatUserDate,
  formatUserDateTime,
  userRoleLabel,
  userStatusLabel,
} from '../users.constants'
import './UserCard.css'

type Props = {
  user: PlatformUserListItem
  onHistory: (user: PlatformUserListItem) => void
}

function userStatusTone(status: string): StatusPillTone {
  if (status === 'Active') return 'active'
  if (status === 'Trial') return 'trial'
  return 'suspended'
}

export function UserCard({ user, onHistory }: Props) {
  const isAdmin = user.role === 'TenantAdmin'

  return (
    <article className={`owner-user-card${isAdmin ? ' is-admin' : ''}`}>
      <div className='owner-user-card__name'>{user.name}</div>
      <div className='owner-user-card__divider' />
      <div className='owner-user-card__email'>{user.email}</div>
      <div className='owner-user-card__chips'>
        <span className='owner-user_role'>{userRoleLabel(user.role)}</span>
        <StatusPill tone={userStatusTone(user.status)} label={userStatusLabel(user.status)} />
      </div>
      <div className='owner-user-card__divider' />
      <div className='owner-user-card__dates'>
        <div className='owner-user-card__date'>
          Último acceso: {formatUserDateTime(user.lastAccessAt)}
        </div>
        <div className='owner-user-card__date'>Alta: {formatUserDate(user.createdAt)}</div>
        {user.status === 'Suspended' ? (
          <div className='owner-user-card__date'>
            Suspendido el: {formatUserDate(user.suspendedAt)}
          </div>
        ) : null}
      </div>
      <GhostButton type='button' $fs='var(--fs-12)' onClick={() => onHistory(user)}>
        <HistoryOutlinedIcon aria-hidden='true' fontSize='inherit' />
        Ver cambios de estado
      </GhostButton>
    </article>
  )
}
