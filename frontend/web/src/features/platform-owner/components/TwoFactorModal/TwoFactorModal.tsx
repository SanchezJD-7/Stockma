import { PrimaryButton, SecondaryButton } from '../../../../styles/components/buttons.styles'
import { ProfileModalShell } from '../ProfileModalShell/ProfileModalShell'

type Props = {
  open: boolean
  enabled: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function TwoFactorModal(props: Props) {
  return (
    <ProfileModalShell
      id='profile-2fa-modal'
      title='Verificación en dos pasos'
      subtitle='Agrega una capa extra de seguridad a tu cuenta'
      open={props.open}
      onCancel={props.onCancel}
      footer={
        <>
          <SecondaryButton type='button' id='profile-2fa-cancel' onClick={props.onCancel}>
            Cancelar
          </SecondaryButton>
          <PrimaryButton type='button' id='profile-2fa-toggle' onClick={props.onConfirm}>
            {props.enabled ? 'Desactivar 2FA' : 'Activar 2FA'}
          </PrimaryButton>
        </>
      }
    >
      <div className='profile-modal__form is-compact'>
        <div className='profile-modal__notice' id='profile-2fa-status-note'>
          Estado actual: {props.enabled ? 'Activa.' : 'No configurada.'}
        </div>
        <p className='profile-modal__muted'>
          Cuando esté activa, se solicitará un código adicional al iniciar sesión.
        </p>
      </div>
    </ProfileModalShell>
  )
}
