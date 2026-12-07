import { PrimaryButton, SecondaryButton } from '../../../../styles/components/buttons.styles'
import { ProfileModalShell } from '../ProfileModalShell/ProfileModalShell'

type Props = {
  open: boolean
  role: string
  draftName: string
  draftEmail: string
  draftPhone: string
  error: string
  onName: (value: string) => void
  onEmail: (value: string) => void
  onPhone: (value: string) => void
  onCancel: () => void
  onSave: () => void
}

export function EditProfileModal(props: Props) {
  return (
    <ProfileModalShell
      id='profile-edit-modal'
      title='Editar información básica'
      subtitle='Actualiza tus datos visibles. El rol es asignado por la plataforma.'
      open={props.open}
      onCancel={props.onCancel}
      footer={
        <>
          <SecondaryButton type='button' id='profile-edit-cancel' onClick={props.onCancel}>
            Cancelar
          </SecondaryButton>
          <PrimaryButton type='submit' form='profile-edit-form' id='profile-edit-save'>
            Guardar
          </PrimaryButton>
        </>
      }
    >
      <form
        className='profile-modal__form'
        id='profile-edit-form'
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          props.onSave()
        }}
      >
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-edit-name'>
            Nombre
          </label>
          <input
            className='profile-modal__input'
            id='profile-edit-name'
            type='text'
            autoComplete='off'
            value={props.draftName}
            onChange={(e) => props.onName(e.target.value)}
          />
        </div>
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-edit-email'>
            Correo electrónico
          </label>
          <input
            className='profile-modal__input'
            id='profile-edit-email'
            type='email'
            autoComplete='off'
            value={props.draftEmail}
            onChange={(e) => props.onEmail(e.target.value)}
          />
        </div>
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-edit-phone'>
            Teléfono
          </label>
          <input
            className='profile-modal__input'
            id='profile-edit-phone'
            type='tel'
            autoComplete='off'
            value={props.draftPhone}
            onChange={(e) => props.onPhone(e.target.value)}
          />
        </div>
        <div className='profile-modal__field'>
          <label className='profile-modal__label' htmlFor='profile-edit-role'>
            Rol
          </label>
          <input
            className='profile-modal__input'
            id='profile-edit-role'
            type='text'
            value={props.role}
            disabled
          />
        </div>
      </form>
      <div
        className={`profile-modal__inline-msg${props.error ? ' is-error' : ''}`}
        id='profile-edit-msg'
        aria-live='polite'
      >
        {props.error}
      </div>
    </ProfileModalShell>
  )
}
