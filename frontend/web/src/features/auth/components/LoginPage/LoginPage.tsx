import TextField from '@mui/material/TextField'
import { useRef, useState, type FormEvent } from 'react'
import AuthService from '../../../../services/auth-service'
import { FormAlert } from '../../../../styles/components/FormAlert'
import { FormBody, FormTitle, SubmitButton } from '../../styles/auth-form.styles'
import { useFlashError } from '../../hooks/useFlashError'
import { authErrorMessage } from '../../utils/auth-error-message'

interface LoginPageProps {
  initialEmail?: string
  deviceId: string
  onAuthenticated: (
    accessToken: string,
    expiresIn: number,
    sessionIdleTimeoutSeconds: number,
    refreshToken: string,
  ) => void
  onRequiresConfirmation: (email: string) => void
}

export function LoginPage({
  initialEmail = '',
  deviceId,
  onAuthenticated,
  onRequiresConfirmation,
}: LoginPageProps) {
  const authService = new AuthService()
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const { error, showError, clearError } = useFlashError()
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (inFlight.current) return

    inFlight.current = true
    clearError()
    setSubmitting(true)

    try {
      const result = await authService.login({ email, password, deviceId })

      if (result.kind === 'requires-confirmation') {
        onRequiresConfirmation(email)
        return
      }

      onAuthenticated(
        result.accessToken,
        result.expiresIn,
        result.sessionIdleTimeoutSeconds,
        result.refreshToken,
      )
    } catch (err) {
      showError(authErrorMessage(err))
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormTitle>Iniciar sesión</FormTitle>
      <FormBody>
        <TextField
          label='Email'
          variant='filled'
          type='email'
          autoComplete='email'
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          fullWidth
        />
        <TextField
          label='Contraseña'
          variant='filled'
          type='password'
          autoComplete='current-password'
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          fullWidth
        />
        {error && <FormAlert>{error}</FormAlert>}
        <SubmitButton type='submit' disabled={submitting}>
          Ingresar
        </SubmitButton>
      </FormBody>
    </form>
  )
}
