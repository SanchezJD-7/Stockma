import type { RefObject } from 'react'
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined'
import { displayValue, ownerInitials, type OwnerLocalProfile } from '../../owner-profile-store'
import './ProfileHero.css'

type Props = {
  profile: OwnerLocalProfile
  avatarInputRef: RefObject<HTMLInputElement | null>
  onPickAvatar: () => void
  onAvatarFileChange: (file: File | null) => void
}

export function ProfileHero({ profile, avatarInputRef, onPickAvatar, onAvatarFileChange }: Props) {
  return (
    <div className='owner-profile__hero'>
      <div className='owner-profile__avatar-wrap'>
        <div className='owner-profile__avatar'>
          {profile.avatarDataUrl ? (
            <img
              className='owner-profile__avatar-image'
              src={profile.avatarDataUrl}
              alt='Foto de perfil'
            />
          ) : (
            ownerInitials(profile.name)
          )}
        </div>
        <button
          type='button'
          id='profile-avatar-edit'
          className='owner-profile__avatar-edit'
          aria-label='Cambiar foto de perfil'
          disabled
          onClick={onPickAvatar}
        >
          <PhotoCameraOutlinedIcon aria-hidden='true' />
        </button>
        <input
          ref={avatarInputRef}
          type='file'
          id='profile-avatar-input'
          accept='image/*'
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null
            e.currentTarget.value = ''
            onAvatarFileChange(file)
          }}
        />
      </div>
      <div className='owner-profile__hero-main'>
        <div className='owner-profile__hero-name'>{displayValue(profile.name)}</div>
        <div className='owner-profile__hero-email'>{displayValue(profile.email)}</div>
      </div>
    </div>
  )
}
