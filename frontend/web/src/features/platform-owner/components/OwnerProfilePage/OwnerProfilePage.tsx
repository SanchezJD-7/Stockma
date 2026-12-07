import { useRef, useState } from 'react'
import { AvatarCropModal } from '../AvatarCropModal/AvatarCropModal'
import { AccessLogSection } from '../AccessLogSection/AccessLogSection'
import { BasicInfoSection } from '../BasicInfoSection/BasicInfoSection'
import { EditProfileModal } from '../EditProfileModal/EditProfileModal'
import { PasswordModal } from '../PasswordModal/PasswordModal'
import { TwoFactorModal } from '../TwoFactorModal/TwoFactorModal'
import { ProfileHero } from '../ProfileHero/ProfileHero'
import { SecuritySection } from '../SecuritySection/SecuritySection'
import { SessionsSection } from '../SessionsSection/SessionsSection'
import {
  roleLabel,
  type OwnerAccessLog,
  type OwnerLocalProfile,
  type OwnerSession,
} from '../../owner-profile-store'
import './OwnerProfilePage.css'

type Props = {
  profile: OwnerLocalProfile
  sessions: OwnerSession[]
  accessLog: OwnerAccessLog[]
  onChangeProfile: (next: OwnerLocalProfile) => void
  onChangeSessions: (next: OwnerSession[]) => void
}

export function OwnerProfilePage({
  profile,
  sessions,
  accessLog,
  onChangeProfile,
  onChangeSessions,
}: Props) {
  const [editOpen, setEditOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState(false)
  const [cropOpen, setCropOpen] = useState(false)
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null)
  const [draftName, setDraftName] = useState(profile.name)
  const [draftEmail, setDraftEmail] = useState(profile.email)
  const [draftPhone, setDraftPhone] = useState(profile.phone)
  const [editError, setEditError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  function openEdit() {
    setDraftName(profile.name)
    setDraftEmail(profile.email)
    setDraftPhone(profile.phone)
    setEditError('')
    setEditOpen(true)
  }

  function saveEdit() {
    const name = draftName.trim()
    const email = draftEmail.trim()
    const phone = draftPhone.trim()
    if (!name || !email) {
      setEditError('Nombre y correo son obligatorios.')
      return
    }
    onChangeProfile({ ...profile, name, email, phone })
    setEditOpen(false)
  }

  function openPassword() {
    setCurrentPassword('')
    setNewPassword('')
    setRepeatPassword('')
    setPasswordError('')
    setShowCurrentPassword(false)
    setShowNewPassword(false)
    setPasswordOpen(true)
  }

  function savePassword() {
    if (!currentPassword.trim() || !newPassword.trim() || !repeatPassword.trim()) {
      setPasswordError('Completa todos los campos.')
      return
    }
    if (newPassword.trim().length < 8) {
      setPasswordError('La nueva contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (newPassword !== repeatPassword) {
      setPasswordError('Las contraseñas no coinciden.')
      return
    }
    onChangeProfile({ ...profile, passwordUpdatedAt: '2026-12-04' })
    setPasswordOpen(false)
  }

  function openAvatarPicker() {
    avatarInputRef.current?.click()
  }

  function handleAvatarFileChange(file: File | null) {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null
      if (!result) return
      setCropImageSrc(result)
      setCropOpen(true)
    }
    reader.readAsDataURL(file)
  }

  function handleCropSave(dataUrl: string) {
    onChangeProfile({ ...profile, avatarDataUrl: dataUrl })
    setCropOpen(false)
    setCropImageSrc(null)
  }

  return (
    <section className='owner-profile'>
      <ProfileHero
        profile={profile}
        avatarInputRef={avatarInputRef}
        onPickAvatar={openAvatarPicker}
        onAvatarFileChange={handleAvatarFileChange}
      />

      <div className='owner-profile__sections'>
        <BasicInfoSection profile={profile} onEdit={openEdit} />
        <SecuritySection
          profile={profile}
          onChangePassword={openPassword}
          onManageTwoFactor={() => setTwoFactorOpen(true)}
        />
        <SessionsSection
          sessions={sessions}
          onCloseSession={(sessionId) =>
            onChangeSessions(sessions.filter((item) => item.current || item.id !== sessionId))
          }
          onCloseOtherSessions={() =>
            onChangeSessions(sessions.filter((session) => session.current))
          }
        />
        <AccessLogSection accessLog={accessLog} />
      </div>

      <AvatarCropModal
        open={cropOpen}
        imageSrc={cropImageSrc}
        onCancel={() => {
          setCropOpen(false)
          setCropImageSrc(null)
        }}
        onSave={handleCropSave}
      />

      <EditProfileModal
        open={editOpen}
        role={roleLabel(profile.role)}
        draftName={draftName}
        draftEmail={draftEmail}
        draftPhone={draftPhone}
        error={editError}
        onName={setDraftName}
        onEmail={setDraftEmail}
        onPhone={setDraftPhone}
        onCancel={() => setEditOpen(false)}
        onSave={saveEdit}
      />

      <PasswordModal
        open={passwordOpen}
        currentPassword={currentPassword}
        newPassword={newPassword}
        repeatPassword={repeatPassword}
        showCurrent={showCurrentPassword}
        showNew={showNewPassword}
        error={passwordError}
        onCurrent={setCurrentPassword}
        onNew={setNewPassword}
        onRepeat={setRepeatPassword}
        onToggleCurrent={() => setShowCurrentPassword((v) => !v)}
        onToggleNew={() => setShowNewPassword((v) => !v)}
        onCancel={() => setPasswordOpen(false)}
        onSave={savePassword}
      />

      <TwoFactorModal
        open={twoFactorOpen}
        enabled={profile.twoFactor}
        onCancel={() => setTwoFactorOpen(false)}
        onConfirm={() => {
          onChangeProfile({ ...profile, twoFactor: !profile.twoFactor })
          setTwoFactorOpen(false)
        }}
      />
    </section>
  )
}
