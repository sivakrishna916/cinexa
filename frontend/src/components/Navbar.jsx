import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav style={{
      background: '#0f0f1a',
      borderBottom: '1px solid #1e1e2e',
      padding: '14px 32px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      {/* Logo */}
      <Link to="/" style={{ textDecoration: 'none' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 22, fontWeight: 800 }}>
          🎬 Cinexa
        </h1>
      </Link>

      {/* Links */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <Link to="/" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: 14 }}>
          Dashboard
        </Link>
        <Link to="/movies" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: 14 }}>
          Movies
        </Link>
        <Link to="/profile" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: 14 }}>
          Profile
        </Link>
        <button
          onClick={handleLogout}
          style={{
            background: '#e8651a',
            color: '#fff',
            border: 'none',
            padding: '8px 16px',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600
          }}>
          Logout
        </button>
      </div>
    </nav>
  )
}