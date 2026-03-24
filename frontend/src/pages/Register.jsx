import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '../api/axios'
import { useAuth } from '../context/AuthContext'

const GENRES = ['Action', 'Comedy', 'Drama', 'Thriller', 'Romance',
  'Sci-Fi', 'Horror', 'Adventure', 'Animation', 'Documentary']

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [selectedGenres, setSelectedGenres] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const toggleGenre = (genre) => {
    setSelectedGenres(prev =>
      prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (selectedGenres.length === 0) {
      setError('Please select at least one genre')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await registerUser({ ...form, favoriteGenres: selectedGenres })
      login(res.data.token, res.data.user)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#080810',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20
    }}>
      <div style={{
        background: '#0f0f1a', border: '1px solid #1e1e2e',
        borderRadius: 16, padding: 40, width: '100%', maxWidth: 480
      }}>
        <h1 style={{ color: '#fff', marginBottom: 8, fontSize: 28 }}>🎬 Cinexa</h1>
        <p style={{ color: '#64748b', marginBottom: 32 }}>Create your account</p>

        {error && (
          <div style={{
            background: '#2d1b1b', border: '1px solid #ff4444',
            color: '#ff4444', padding: '10px 16px', borderRadius: 8, marginBottom: 20
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          {['name', 'email', 'password'].map(field => (
            <div key={field} style={{ marginBottom: 16 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6, textTransform: 'capitalize' }}>
                {field}
              </label>
              <input
                type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                value={form[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
                required
                style={{
                  width: '100%', padding: '10px 14px', background: '#1a1a2e',
                  border: '1px solid #2e2e3e', borderRadius: 8, color: '#fff',
                  fontSize: 14, boxSizing: 'border-box'
                }}
              />
            </div>
          ))}

          {/* Genre Selection */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 10 }}>
              Favourite Genres (select at least 1)
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {GENRES.map(genre => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  style={{
                    padding: '6px 14px', borderRadius: 20, fontSize: 13,
                    cursor: 'pointer', border: '1px solid',
                    background: selectedGenres.includes(genre) ? '#e8651a' : 'transparent',
                    borderColor: selectedGenres.includes(genre) ? '#e8651a' : '#2e2e3e',
                    color: selectedGenres.includes(genre) ? '#fff' : '#64748b'
                  }}>
                  {genre}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '12px', background: '#e8651a',
              color: '#fff', border: 'none', borderRadius: 8,
              fontSize: 15, fontWeight: 600, cursor: 'pointer'
            }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ color: '#64748b', textAlign: 'center', marginTop: 24, fontSize: 14 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#e8651a', textDecoration: 'none' }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}