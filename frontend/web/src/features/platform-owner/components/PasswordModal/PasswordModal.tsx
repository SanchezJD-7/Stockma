import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import { PrimaryButton, SecondaryButton } from '../../../../styles/components/buttons.styles'
import { ProfileModalShell } from '../ProfileModalShell/ProfileModalShell'

type Props = {
  open: boolean
  currentPassword: string
  newPassword: string
  repeatPassword: string
  showCurrent: boolean
  showNew: boolean
  error: string
  onCurrent: (value: string) => void
  onNew: (value: string) => void
  onRepeat: (value: string) => void
  onToggleCurrent: () => void
  onToggleNew: () => void
  onCancel: () => void
  onSave: () => void
}

export function PasswordModal(props: Props) {
  return (
    <ProfileModalShell
      id='profile-password-modal'
      title='Cambiar contraseña'
      subtitle='Actualiza la contraseña de tu cuenta'
      open={props.open}
      onCancel={props.onCancel}
      cardSize='narrow'
      footer={
        <>
          <SecondaryButton type='button' id='profile-password-cancel' onClick={props.onCancel}>
            Cancelar
          </SecondaryButton>
          <PrimaryButton type='submit' form='profile-password-form'>
            Guardar
          </PrimaryButton>
        </>
      }
    >
      <form
        className='profile-modal__form'
        id='profile-password-form'
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          props.onSave()
        }}
      >
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-pass-current'>
            Contraseña actual
          </label>
          <div className='profile-modal__input-password-wrap'>
            <input
              className='profile-modal__input'
              id='profile-pass-current'
              type={props.showCurrent ? 'text' : 'password'}
              autoComplete='current-password'
              value={props.currentPassword}
              onChange={(e) => props.onCurrent(e.target.value)}
            />
            <button
              type='button'
              className='profile-modal__password-toggle'
              data-toggle-password='profile-pass-current'
              aria-label={props.showCurrent ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={props.showCurrent}
              onClick={props.onToggleCurrent}
            >
              {props.showCurrent ? (
                <VisibilityOffOutlinedIcon aria-hidden='true' />
              ) : (
                <VisibilityOutlinedIcon aria-hidden='true' />
              )}
            </button>
          </div>
        </div>
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-pass-new'>
            Nueva contraseña
          </label>
          <div className='profile-modal__input-password-wrap'>
            <input
              className='profile-modal__input'
              id='profile-pass-new'
              type={props.showNew ? 'text' : 'password'}
              autoComplete='new-password'
              value={props.newPassword}
              onChange={(e) => props.onNew(e.target.value)}
            />
            <button
              type='button'
              className='profile-modal__password-toggle'
              data-toggle-password='profile-pass-new'
              aria-label={props.showNew ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={props.showNew}
              onClick={props.onToggleNew}
            >
              {props.showNew ? (
                <VisibilityOffOutlinedIcon aria-hidden='true' />
              ) : (
                <VisibilityOutlinedIcon aria-hidden='true' />
              )}
            </button>
          </div>
        </div>
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-pass-confirm'>
            Repetir contraseña
          </label>
          <input
            className='profile-modal__input'
            id='profile-pass-confirm'
            type='password'
            autoComplete='new-password'
            value={props.repeatPassword}
            onChange={(e) => props.onRepeat(e.target.value)}
          />
        </div>
      </form>
      <div
        className={`profile-modal__inline-msg${props.error ? ' is-error' : ''}`}
        id='profile-password-msg'
        aria-live='polite'
      >
        {props.error}
      </div>
    </ProfileModalShell>
  )
}
