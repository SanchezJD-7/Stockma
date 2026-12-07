import { PrimaryButton } from '../../../../styles/components/buttons.styles'
import {
  displayValue,
  profilePillClass,
  roleLabel,
  type OwnerLocalProfile,
} from '../../owner-profile-store'
import { ProfileSectionCard } from '../ProfileSectionCard/ProfileSectionCard'
import './BasicInfoSection.css'

type Props = {
  profile: OwnerLocalProfile
  onEdit: () => void
}

export function BasicInfoSection({ profile }: Props) {
  return (
    <ProfileSectionCard
      id='profile-basic'
      title='Información básica'
      subtitle='Datos visibles de tu cuenta de administrador'
      footer={
        <PrimaryButton type='button' id='profile-edit-basic-btn' disabled>
          Editar
        </PrimaryButton>
      }
    >
      <div className='owner-profile__basic-grid'>
        <div className='owner-profile__basic-item'>
          <div className='owner-profile__basic-label'>Nombre</div>
          <div className='owner-profile__basic-value'>{displayValue(profile.name)}</div>
        </div>
        <div className='owner-profile__basic-item'>
          <div className='owner-profile__basic-label'>Correo electrónico</div>
          <div className='owner-profile__basic-value'>{displayValue(profile.email)}</div>
        </div>
        <div className='owner-profile__basic-item'>
          <div className='owner-profile__basic-label'>Teléfono</div>
          <div className='owner-profile__basic-value'>{displayValue(profile.phone)}</div>
        </div>
        <div className='owner-profile__basic-item'>
          <div className='owner-profile__basic-label'>Rol</div>
          <div className='owner-profile__basic-value'>
            {profile.role ? (
              <span className={profilePillClass('neutral')}>{roleLabel(profile.role)}</span>
            ) : (
              'Sin información'
            )}
          </div>
        </div>
      </div>
    </ProfileSectionCard>
  )
}
