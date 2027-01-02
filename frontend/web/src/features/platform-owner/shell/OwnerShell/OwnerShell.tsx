import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import logoHorizontal from '../../../../assets/Stockma_horizontal.png'
import logoHorizontalDark from '../../../../assets/Stockma_horizontal_dark.png'
import type { ElementType } from 'react'
import { OWNER_ROUTES } from '../../owner-routes'
import './OwnerShell.css'

const NAV_ITEMS: { path: string; label: string; Icon: ElementType }[] = [
  { path: OWNER_ROUTES[0], label: 'Dashboard', Icon: DashboardOutlinedIcon },
  { path: OWNER_ROUTES[1], label: 'Tenants', Icon: StorefrontOutlinedIcon },
  { path: OWNER_ROUTES[2], label: 'Ingresos', Icon: PaymentsOutlinedIcon },
  { path: OWNER_ROUTES[3], label: 'Usuarios', Icon: GroupOutlinedIcon },
  { path: OWNER_ROUTES[4], label: 'Actividad', Icon: HistoryOutlinedIcon },
]

type Props = {
  pathname: string
  initials: string
  avatarDataUrl: string | null
  theme: 'light' | 'dark'
  onNavigate: (path: string) => void
  onToggleTheme: () => void
  onLogout: () => void
  children: React.ReactNode
}

export function OwnerShell({
  pathname,
  initials,
  avatarDataUrl,
  theme,
  onNavigate,
  onToggleTheme,
  onLogout,
  children,
}: Props) {
  const isProfile = pathname === '/owner/profile'

  return (
    <div className='owner-shell'>
      <aside className='owner-shell__sidebar'>
        <div className='owner-shell__brand'>
          <div className='owner-shell__brand-logo'>
            <img className='owner-shell__brand-logo-image' src={logoHorizontalDark} alt='Stockma' />
          </div>
        </div>
        <nav className='owner-shell__nav' aria-label='Navegación principal'>
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon
            return (
              <button
                key={item.path}
                type='button'
                className={`owner-shell__nav-button${item.path === pathname ? ' is-active' : ''}`}
                onClick={() => onNavigate(item.path)}
              >
                <Icon aria-hidden='true' />
                <span className='owner-shell__nav-label label'>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </aside>

      <div className='owner-shell__main'>
        <header className='owner-shell__topbar'>
          <div className='owner-shell__topbar-left'>
            <div className='owner-shell__topbar-logo'>
              <img
                className='owner-shell__topbar-logo-image is-light'
                src={logoHorizontal}
                alt='Stockma'
              />
              <img
                className='owner-shell__topbar-logo-image is-dark'
                src={logoHorizontalDark}
                alt='Stockma'
              />
            </div>
          </div>
          <div className='owner-shell__topbar-right'>
            <button
              type='button'
              id='theme-toggle'
              className='owner-shell__theme-button'
              aria-label='Cambiar tema'
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? (
                <LightModeOutlinedIcon aria-hidden='true' />
              ) : (
                <DarkModeOutlinedIcon aria-hidden='true' />
              )}
            </button>
            <div className='owner-shell__divider' aria-hidden='true' />
            <button
              type='button'
              id='profile-btn'
              className={`owner-shell__avatar-button${isProfile ? ' is-active' : ''}`}
              aria-label='Abrir mi perfil'
              onClick={() => onNavigate('/owner/profile')}
            >
              <span className='owner-shell__avatar' id='user-avatar' data-avatar='true'>
                {avatarDataUrl ? (
                  <img
                    className='owner-shell__avatar-image'
                    src={avatarDataUrl}
                    alt='Foto de perfil'
                  />
                ) : (
                  initials
                )}
              </span>
            </button>
            <button
              type='button'
              id='logout-btn'
              className='owner-shell__icon-button'
              aria-label='Salir'
              onClick={onLogout}
            >
              <LogoutOutlinedIcon aria-hidden='true' />
            </button>
          </div>
        </header>
        <div className='owner-shell__content'>{children}</div>
      </div>

      <nav className='owner-shell__bottom-nav' aria-label='Navegación principal móvil'>
        {NAV_ITEMS.map((item) => {
          const Icon = item.Icon
          return (
            <button
              key={item.path}
              type='button'
              className={`owner-shell__bottom-nav-button${item.path === pathname ? ' is-active' : ''}`}
              onClick={() => onNavigate(item.path)}
              aria-current={item.path === pathname ? 'page' : undefined}
            >
              <Icon aria-hidden='true' className='owner-shell__bottom-nav-icon' />
              <span className='owner-shell__bottom-nav-label'>{item.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
