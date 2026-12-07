import { GhostButton, PrimaryButton } from '../../../../styles/components/buttons.styles'
import './SessionExpiryModal.css'

type Props = {
  secondsLeft: number | null
  onKeepSession: () => void
  onLogout: () => void
}

export function SessionExpiryModal({ secondsLeft, onKeepSession, onLogout }: Props) {
  if (secondsLeft === null) return null

  return (
    <div
      className='session-expiry__backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby='session-expiry-title'
    >
      <div className='session-expiry__card'>
        <h3 className='session-expiry__title' id='session-expiry-title'>
          Tu sesión está por cerrarse
        </h3>
        <p className='session-expiry__text'>
          Por inactividad, la sesión se cerrará en <strong>{secondsLeft}</strong> segundo
          {secondsLeft === 1 ? '' : 's'}.
        </p>
        <div className='session-expiry__actions'>
          <GhostButton type='button' onClick={onLogout}>
            Cerrar sesión
          </GhostButton>
          <PrimaryButton type='button' onClick={onKeepSession}>
            Mantener sesión abierta
          </PrimaryButton>
        </div>
      </div>
    </div>
  )
}
