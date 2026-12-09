import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import MenuOutlinedIcon from '@mui/icons-material/MenuOutlined'
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import { useState } from 'react'
import logoHorizontal from '../../../../assets/Stockma_horizontal.png'
import logoHorizontalDark from '../../../../assets/Stockma_horizontal_dark.png'
import { OWNER_ROUTES } from '../../owner-routes'
import { MobileMenuOverlayButton } from '../../../../styles/components/buttons.styles'
import './OwnerShell.css'

const NAV_ITEMS = [
  { path: OWNER_ROUTES[0], label: 'Dashboard', Icon: DashboardOutlinedIcon },
  { path: OWNER_ROUTES[1], label: 'Tenants', Icon: StorefrontOutlinedIcon },
  { path: OWNER_ROUTES[2], label: 'Ingresos', Icon: PaymentsOutlinedIcon },
  { path: OWNER_ROUTES[3], label: 'Usuarios y roles', Icon: GroupOutlinedIcon },
  { path: OWNER_ROUTES[4], label: 'Actividad', Icon: HistoryOutlinedIcon },
] as const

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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const isProfile = pathname === '/owner/profile'

  function handleNavigate(path: string) {
    onNavigate(path)
    setIsMobileMenuOpen(false)
  }

  return (
    <div className='owner-shell'>
      <aside className='owner-shell__sidebar'>
        <div className='owner-shell__brand'>
          <div className='owner-shell__brand-logo'>
            <img className='owner-shell__brand-logo-image' src={logoHorizontalDark} alt='Stockma' />
          </div>
        </div>
        <nav className='owner-shell__nav' aria-label='Navegación principal'>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.path}
              type='button'
              className={`owner-shell__nav-button${item.path === pathname ? ' is-active' : ''}`}
              data-label={item.label}
              onClick={() => handleNavigate(item.path)}
            >
              <item.Icon aria-hidden='true' />
              <span className='owner-shell__nav-label label'>{item.label}</span>
            </button>
          ))}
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
              id='owner-mobile-menu-toggle'
              className='owner-shell__icon-button owner-shell__mobile-menu-toggle'
              aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMobileMenuOpen}
              aria-controls='owner-mobile-nav'
              onClick={() => setIsMobileMenuOpen((open) => !open)}
            >
              {isMobileMenuOpen ? (
                <CloseOutlinedIcon aria-hidden='true' />
              ) : (
                <MenuOutlinedIcon aria-hidden='true' />
              )}
            </button>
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
              onClick={() => handleNavigate('/owner/profile')}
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
        <nav
          id='owner-mobile-nav'
          className={'owner-shell__mobile-nav' + (isMobileMenuOpen ? ' is-open' : '')}
          aria-label='Navegación móvil'
          hidden={!isMobileMenuOpen}
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.path}
              type='button'
              className={
                'owner-shell__mobile-nav-button' + (item.path === pathname ? ' is-active' : '')
              }
              onClick={() => handleNavigate(item.path)}
            >
              <item.Icon aria-hidden='true' className='owner-shell__mobile-nav-icon' />
              <span className='owner-shell__mobile-nav-label'>{item.label}</span>
            </button>
          ))}
        </nav>
        {isMobileMenuOpen ? (
          <MobileMenuOverlayButton onClick={() => setIsMobileMenuOpen(false)} />
        ) : null}
        <div className='owner-shell__content'>{children}</div>
      </div>
    </div>
  )
}
