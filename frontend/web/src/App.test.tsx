import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { useAuthStore } from './features/auth/store/auth-store'

describe('App routing', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
    useAuthStore.setState({ session: null, refreshKey: 0 })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('muestra landing en la ruta raíz', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: /automatiza tu inventario/i })).toBeTruthy()
  })

  it('muestra login en /login', () => {
    window.history.pushState({}, '', '/login')

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('muestra error en rutas desconocidas cuando no hay sesión', () => {
    window.history.pushState({}, '', '/foo')

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Página no disponible' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /volver/i }).getAttribute('href')).toBe('/')
  })
})
