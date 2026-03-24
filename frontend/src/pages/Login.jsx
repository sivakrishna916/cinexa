import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginUser } from '../api/axios'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await loginUser(form)
      login(res.data.token, res.data.user)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#080810',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{
        background: '#0f0f1a', border: '1px solid #1e1e2e',
        borderRadius: 16, padding: 40, width: '100%', maxWidth: 400
      }}>
        <h1 style={{ color: '#fff', marginBottom: 8, fontSize: 28 }}>🎬 Cinexa</h1>
        <p style={{ color: '#64748b', marginBottom: 32 }}>Sign in to your account</p>

        {error && (
          <div style={{
            background: '#2d1b1b', border: '1px solid #ff4444',
            color: '#ff4444', padding: '10px 16px', borderRadius: 8, marginBottom: 20
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              required
              style={{
                width: '100%', padding: '10px 14px', background: '#1a1a2e',
                border: '1px solid #2e2e3e', borderRadius: 8, color: '#fff',
                fontSize: 14, boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
              style={{
                width: '100%', padding: '10px 14px', background: '#1a1a2e',
                border: '1px solid #2e2e3e', borderRadius: 8, color: '#fff',
                fontSize: 14, boxSizing: 'border-box'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '12px', background: '#e8651a',
              color: '#fff', border: 'none', borderRadius: 8,
              fontSize: 15, fontWeight: 600, cursor: 'pointer'
            }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ color: '#64748b', textAlign: 'center', marginTop: 24, fontSize: 14 }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: '#e8651a', textDecoration: 'none' }}>
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}