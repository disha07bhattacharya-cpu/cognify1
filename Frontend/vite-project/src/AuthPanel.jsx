import { useState } from 'react'
import { api, getErrorMessage } from './api'

export default function AuthPanel({ mode, onModeChange, onSuccess, onClose }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const registering = mode === 'register'

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api(`/api/auth/${registering ? 'register' : 'login'}`, {
        method: 'POST',
        body: { ...(registering ? { name, role } : {}), email, password },
      })
      onSuccess(result.user)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="auth-panel" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="auth-close" type="button" aria-label="Close dialog" onClick={onClose}>×</button>
        <span className="brand-mark auth-mark">C</span>
        <p className="eyebrow">{registering ? 'Your next chapter starts here' : 'Welcome back'}</p>
        <h2 id="auth-title">{registering ? 'Create your account.' : 'Good to see you again.'}</h2>
        <p className="auth-subtitle">{registering ? 'Join Cognify and make room for something new.' : 'Sign in to pick up where you left off.'}</p>
        <form className="portal-form" onSubmit={submit}>
          {registering && <label className="field-label">Your name<input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label>}
          {registering && <label className="field-label">I’m joining as
            <select value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="student">Student — learn and take courses</option>
              <option value="instructor">Instructor — create and teach courses</option>
            </select>
            <small>Instructor accounts can publish courses and upload lessons.</small>
          </label>}
          <label className="field-label">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="field-label">Password<input required minLength={registering ? 8 : undefined} type="password" autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} />{registering && <small>At least 8 characters.</small>}</label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'} <span aria-hidden="true">→</span></button>
        </form>
        <p className="auth-switch">
          {registering ? 'Already have an account?' : 'New to Cognify?'}
          <button type="button" onClick={() => { setError(''); onModeChange(registering ? 'login' : 'register') }}>{registering ? 'Sign in' : 'Create an account'}</button>
        </p>
      </section>
    </div>
  )
}
