import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { formatDateEs, profilePillClass, type OwnerLocalProfile } from '../../owner-profile-store'
import { ProfileSectionCard } from '../ProfileSectionCard/ProfileSectionCard'
import './SecuritySection.css'

type Props = {
  profile: OwnerLocalProfile
  onChangePassword: () => void
  onManageTwoFactor: () => void
}

export function SecuritySection({ profile }: Props) {
  return (
    <ProfileSectionCard
      id='profile-security'
      title='Seguridad'
      subtitle='Administra el acceso de tu cuenta'
    >
      <div className='owner-profile__rows'>
        <button type='button' id='profile-row-password' className='owner-profile__row' disabled>
          <span className='owner-profile__row-label'>Contraseña</span>
          <span className='owner-profile__row-value'>
            ••••••••••••
            <span className='owner-profile__row-meta'>
              Último cambio:{' '}
              {profile.passwordUpdatedAt
                ? formatDateEs(profile.passwordUpdatedAt)
                : 'Sin información'}
            </span>
          </span>
          <span className='owner-profile__row-action'>
            <ChevronRightIcon aria-hidden='true' />
          </span>
        </button>
        <button type='button' id='profile-row-2fa' className='owner-profile__row' disabled>
          <span className='owner-profile__row-label'>Verificación en dos pasos (2FA)</span>
          <span className='owner-profile__row-value'>
            {profile.twoFactor ? (
              <span className={profilePillClass('green')}>Activa</span>
            ) : (
              <span className={profilePillClass('yellow')}>No configurada</span>
            )}
            <span className='owner-profile__row-meta'>
              Protege el inicio de sesión con un paso adicional.
            </span>
          </span>
          <span className='owner-profile__row-action'>
            <ChevronRightIcon aria-hidden='true' />
          </span>
        </button>
      </div>
    </ProfileSectionCard>
  )
}
