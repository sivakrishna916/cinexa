import { useState, useEffect } from 'react'
import { getUserRatings } from '../api/axios'
import { useAuth } from '../context/AuthContext'

export default function Profile() {
  const { user } = useAuth()
  const [ratings, setRatings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRatings = async () => {
      try {
        const res = await getUserRatings(user.postgresId)
        setRatings(res.data.ratings)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    if (user?.postgresId) fetchRatings()
    else setLoading(false)
  }, [user])

  return (
    <div style={{ minHeight: '100vh', background: '#080810', padding: 32 }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>

        {/* Profile Header */}
        <div style={{
          background: '#0f0f1a', border: '1px solid #1e1e2e',
          borderRadius: 16, padding: 32, marginBottom: 32,
          display: 'flex', alignItems: 'center', gap: 24
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: '#e8651a', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 700, color: '#fff'
          }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 style={{ color: '#fff', fontSize: 24, margin: 0 }}>{user?.name}</h1>
            <p style={{ color: '#64748b', margin: '4px 0 0' }}>{user?.email}</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              {user?.favoriteGenres?.map(genre => (
                <span key={genre} style={{
                  background: '#1a1a2e', border: '1px solid #e8651a',
                  color: '#e8651a', padding: '3px 12px',
                  borderRadius: 20, fontSize: 12
                }}>{genre}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16, marginBottom: 32
        }}>
          {[
            { label: 'Movies Rated', value: ratings.length, icon: '⭐' },
            { label: 'Favourite Genres', value: user?.favoriteGenres?.length || 0, icon: '🎭' },
            { label: 'Member Since', value: new Date(user?.createdAt).getFullYear() || '2024', icon: '📅' },
          ].map((stat, i) => (
            <div key={i} style={{
              background: '#0f0f1a', border: '1px solid #1e1e2e',
              borderRadius: 12, padding: '20px 24px', textAlign: 'center'
            }}>
              <div style={{ fontSize: 28 }}>{stat.icon}</div>
              <div style={{ color: '#fff', fontSize: 24, fontWeight: 700, marginTop: 8 }}>
                {stat.value}
              </div>
              <div style={{ color: '#64748b', fontSize: 13 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Rated Movies */}
        <div style={{
          background: '#0f0f1a', border: '1px solid #1e1e2e',
          borderRadius: 16, padding: 24
        }}>
          <h2 style={{ color: '#fff', fontSize: 20, marginBottom: 20 }}>
            ⭐ Your Rated Movies
          </h2>
          {loading ? (
            <p style={{ color: '#64748b' }}>Loading...</p>
          ) : ratings.length === 0 ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: 40 }}>
              You haven't rated any movies yet. Go to Movies page to start rating!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {ratings.map((r, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', padding: '12px 16px',
                  background: '#1a1a2e', borderRadius: 8
                }}>
                  <div>
                    <p style={{ color: '#fff', margin: 0, fontSize: 14, fontWeight: 600 }}>
                      {r.title}
                    </p>
                    <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 12 }}>
                      {r.genres}
                    </p>
                  </div>
                  <div style={{
                    background: '#e8651a', color: '#fff',
                    padding: '4px 12px', borderRadius: 20,
                    fontSize: 13, fontWeight: 700
                  }}>
                    {r.rating}★
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}