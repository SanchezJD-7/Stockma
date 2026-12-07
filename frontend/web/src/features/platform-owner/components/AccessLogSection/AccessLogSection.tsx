import { formatDateEs, profilePillClass, type OwnerAccessLog } from '../../owner-profile-store'
import { ProfileSectionCard } from '../ProfileSectionCard/ProfileSectionCard'
import './AccessLogSection.css'

type Props = {
  accessLog: OwnerAccessLog[]
}

export function AccessLogSection({ accessLog }: Props) {
  return (
    <ProfileSectionCard
      id='profile-access'
      title='Actividad de acceso de la cuenta'
      subtitle='Últimos inicios de sesión del Owner.'
    >
      <div className='owner-profile__access-list'>
        {accessLog.length === 0 ? (
          <div className='owner-profile__empty'>No hay actividad de acceso para mostrar</div>
        ) : (
          accessLog.map((entry) => (
            <div className='owner-profile__access-item' key={entry.id}>
              <div>
                <div className='owner-profile__access-date'>{formatDateEs(entry.when)}</div>
                <div className='owner-profile__access-device'>{entry.device}</div>
              </div>
              <div>
                <span className={profilePillClass(entry.status === 'Exitoso' ? 'green' : 'red')}>
                  {entry.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </ProfileSectionCard>
  )
}
