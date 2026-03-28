import { useState } from 'react'
import '../styles/LoginPage.css'
import { PlayIcon, SparklesIcon } from '../components/Icons'
import { login as loginRequest } from '../api/client'

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('demo@autopilot.ai')
  const [password, setPassword] = useState('demo123')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const persistSession = (token, user) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    onLogin()
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const result = await loginRequest(email, password)
      if (!result.success) {
        setError(result.message || 'Login failed.')
        return
      }

      persistSession(result.data?.token || result.raw?.token, result.data?.user || result.raw?.user)
    } catch {
      setError('Connection issue detected. You can still preview the workspace sample.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setLoading(true)
    setError('')

    try {
      const result = await loginRequest('demo@autopilot.ai', 'demo123')
      if (!result.success) {
        setError(result.message || 'Unable to access sample workspace.')
        return
      }

      persistSession(result.data?.token || result.raw?.token, result.data?.user || result.raw?.user)
    } catch {
      setError('Connection issue detected. You can still preview the workspace sample.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-shell">
      <div className="login-ambient login-ambient-left" />
      <div className="login-ambient login-ambient-right" />

      <section className="login-panel">
        <div className="login-copy">
          <span className="login-kicker">Workflow orchestration platform</span>
          <h1>Preview your workspace and orchestrate execution.</h1>
          <p>
            AutoPilot AI converts conversations, recordings, and messy meeting notes into
            structured, prioritized, executable workflows.
          </p>

          <div className="login-benefits">
            <div>
              <SparklesIcon />
              <span>Sample workflow preview</span>
            </div>
            <div>
              <PlayIcon />
              <span>Visible multi-agent orchestration</span>
            </div>
          </div>
        </div>

        <div className="login-card">
          <div className="login-card-header">
            <p>Workspace sign in</p>
            <h2>AutoPilot AI</h2>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={loading}
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
              />
            </label>

            {error && <div className="login-error">{error}</div>}

            <button className="login-primary" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Access Your Workspace'}
            </button>
          </form>

          <button className="login-secondary" onClick={handleDemoLogin} disabled={loading}>
            Explore Sample Workspace
          </button>
        </div>
      </section>
    </div>
  )
}
