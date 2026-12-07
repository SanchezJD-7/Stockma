import ComputerOutlinedIcon from '@mui/icons-material/ComputerOutlined'
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined'
import { ChipButton, PrimaryButton } from '../../../../styles/components/buttons.styles'
import { formatDateEs, type OwnerSession } from '../../owner-profile-store'
import { ProfileSectionCard } from '../ProfileSectionCard/ProfileSectionCard'
import './SessionsSection.css'

type Props = {
  sessions: OwnerSession[]
  onCloseSession: (sessionId: string) => void
  onCloseOtherSessions: () => void
}

export function SessionsSection({ sessions, onCloseSession }: Props) {
  const hasOtherSessions = sessions.some((session) => !session.current)

  return (
    <ProfileSectionCard
      id='profile-sessions'
      title='Dispositivos y sesiones activas'
      subtitle='Controla dónde está abierta tu cuenta'
      footer={
        hasOtherSessions ? (
          <PrimaryButton type='button' id='profile-close-other-sessions' disabled>
            Cerrar otras sesiones
          </PrimaryButton>
        ) : undefined
      }
    >
      <div className='owner-profile__session-list'>
        {sessions.length === 0 ? (
          <div className='owner-profile__empty'>No hay sesiones para mostrar</div>
        ) : (
          sessions.map((session) => (
            <div className='owner-profile__session-item' key={session.id}>
              <div className='owner-profile__session-main'>
                <div className='owner-profile__session-icon'>
                  {session.device.toLowerCase().includes('iphone') ||
                  session.device.toLowerCase().includes('android') ? (
                    <SmartphoneOutlinedIcon aria-hidden='true' />
                  ) : (
                    <ComputerOutlinedIcon aria-hidden='true' />
                  )}
                </div>
                <div>
                  <div className='owner-profile__session-title'>{session.device}</div>
                  <div className='owner-profile__session-meta'>
                    {session.location} · Última actividad: {formatDateEs(session.lastActive)}
                  </div>
                </div>
              </div>
              {session.current ? (
                <span className='owner-profile__session-badge'>Esta sesión</span>
              ) : (
                <ChipButton
                  type='button'
                  data-close-session={session.id}
                  disabled
                  onClick={() => onCloseSession(session.id)}
                >
                  Cerrar sesión
                </ChipButton>
              )}
            </div>
          ))
        )}
      </div>
    </ProfileSectionCard>
  )
}
