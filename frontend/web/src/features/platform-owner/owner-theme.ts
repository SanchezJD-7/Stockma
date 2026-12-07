export type OwnerTheme = 'light' | 'dark'

export const OWNER_THEME_KEY = 'stockma.owner.theme'

export function readOwnerTheme(): OwnerTheme {
  const stored = localStorage.getItem(OWNER_THEME_KEY)
  return stored === 'dark' ? 'dark' : 'light'
}

export function applyOwnerTheme(theme: OwnerTheme) {
  document.documentElement.setAttribute('data-theme', theme)
}
