import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined'
import { useEffect } from 'react'
import { ActionButton } from '../../../../styles/components/buttons.styles'
import type { PlatformUserListItem } from '../../api/platform-service'
import { useUserStatusHistory } from '../hooks/useUserStatusHistory'
import { formatUserDateTime, userStatusLabel } from '../users.constants'
import './UserStatusHistoryModal.css'

type Props = {
  user: PlatformUserListItem
  onClose: () => void
}

function statusItemClass(status: string) {
  if (status === 'Active') return 'owner-user-history__item is-active'
  if (status === 'Trial') return 'owner-user-history__item is-trial'
  return 'owner-user-history__item is-suspended'
}

export function UserStatusHistoryModal({ user, onClose }: Props) {
  const { items } = useUserStatusHistory(user.tenantId, user.id)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className='owner-user-history__backdrop'
      role='dialog'
      aria-modal='true'
      aria-label='Historial de cambios de estado'
      onClick={onClose}
    >
      <div className='owner-user-history__modal' onClick={(event) => event.stopPropagation()}>
        <div className='owner-user-history__head'>
          <h3 className='owner-user-history__title'>Historial de cambios de estado</h3>
          <p className='owner-user-history__sub'>
            <span className='owner-user-history__user-name'>{user.name}</span>
            <span className='owner-user-history__user-email'>{user.email}</span>
          </p>
        </div>

        <div className='owner-user-history__body'>
          {items.length === 0 ? (
            <div className='owner-user-history__empty'>
              Este usuario no tiene cambios de estado registrados.
            </div>
          ) : (
            <div className='owner-user-history__list'>
              {items.map((item, index) => (
                <div key={`${item.occurredAt}-${index}`} className={statusItemClass(item.toStatus)}>
                  <div className='owner-user-history__item-head'>
                    <div className='owner-user-history__flow'>
                      <span>{item.fromStatus ? userStatusLabel(item.fromStatus) : '--'}</span>
                      <ArrowForwardOutlinedIcon aria-hidden='true' fontSize='inherit' />
                      <span>{userStatusLabel(item.toStatus)}</span>
                    </div>
                    <div className='owner-user-history__at'>
                      {formatUserDateTime(item.occurredAt)}
                    </div>
                  </div>
                  <div className='owner-user-history__meta'>
                    <div>
                      <strong>Motivo:</strong> {item.reason}
                    </div>
                    <div>
                      <strong>Responsable:</strong> {item.actorName}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className='owner-user-history__footer'>
          <ActionButton type='button' $tone='neutral' onClick={onClose}>
            Cerrar
          </ActionButton>
        </div>
      </div>
    </div>
  )
}
