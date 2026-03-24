import { useState, useEffect } from 'react'
import { getRecommendations, getTasteProfile } from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts'

export default function Dashboard() {
  const { user } = useAuth()
  const [recommendations, setRecommendations] = useState([])
  const [tasteProfile, setTasteProfile] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [recRes, tasteRes] = await Promise.all([
          getRecommendations(user.postgresId),
          getTasteProfile(user.postgresId)
        ])
        setRecommendations(recRes.data.recommendations)
        setTasteProfile(tasteRes.data.taste_profile.slice(0, 6))
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    if (user?.postgresId) fetchData()
    else setLoading(false)
  }, [user])

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#080810', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: '#e8651a', fontSize: 18 }}>🎬 Loading your recommendations...</p>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#080810', padding: '32px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ color: '#fff', fontSize: 28, margin: 0 }}>
            Welcome back, {user?.name} 👋
          </h1>
          <p style={{ color: '#64748b', marginTop: 8 }}>
            Here's what Cinexa picked for you today
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
          {[
            { label: 'Recommendations', value: recommendations.length, icon: '🎯' },
            { label: 'Genres Tracked', value: tasteProfile.length, icon: '🎭' },
            { label: 'Movies Rated', value: user?.totalRatings || 0, icon: '⭐' },
          ].map((stat, i) => (
            <div key={i} style={{
              background: '#0f0f1a', border: '1px solid #1e1e2e',
              borderRadius: 12, padding: '20px 24px'
            }}>
              <div style={{ fontSize: 28 }}>{stat.icon}</div>
              <div style={{ color: '#fff', fontSize: 28, fontWeight: 700, marginTop: 8 }}>{stat.value}</div>
              <div style={{ color: '#64748b', fontSize: 13 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Taste Profile Chart */}
        {tasteProfile.length > 0 && (
          <div style={{
            background: '#0f0f1a', border: '1px solid #1e1e2e',
            borderRadius: 16, padding: 24, marginBottom: 32
          }}>
            <h2 style={{ color: '#fff', fontSize: 20, marginBottom: 20 }}>🎭 Your Taste Profile</h2>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={tasteProfile.map(t => ({ genre: t.genre, count: t.count }))}>
                <PolarGrid stroke="#1e1e2e" />
                <PolarAngleAxis dataKey="genre" tick={{ fill: '#64748b', fontSize: 12 }} />
                <Radar dataKey="count" stroke="#e8651a" fill="#e8651a" fillOpacity={0.3} />
                <Tooltip contentStyle={{ background: '#0f0f1a', border: '1px solid #1e1e2e', color: '#fff' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recommendations */}
        <div>
          <h2 style={{ color: '#fff', fontSize: 20, marginBottom: 20 }}>✨ Recommended For You</h2>
          {recommendations.length === 0 ? (
            <div style={{
              background: '#0f0f1a', border: '1px solid #1e1e2e',
              borderRadius: 16, padding: 60, textAlign: 'center'
            }}>
              <p style={{ fontSize: 48 }}>🎬</p>
              <p style={{ color: '#94a3b8', fontSize: 18, marginBottom: 20 }}>
                Rate some movies to get personalized recommendations
              </p>
              <Link to="/movies" style={{
                background: '#e8651a', color: '#fff', padding: '12px 24px',
                borderRadius: 8, textDecoration: 'none', fontWeight: 600
              }}>
                Browse Movies →
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
              {recommendations.map(movie => (
                <div key={movie.id} style={{
                  background: '#0f0f1a', border: '1px solid #1e1e2e',
                  borderRadius: 12, overflow: 'hidden'
                }}>
                  <div style={{
                    background: '#1a1a2e', height: 120,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40
                  }}>🎬</div>
                  <div style={{ padding: 12 }}>
                    <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: '0 0 4px' }}>
                      {movie.title}
                    </p>
                    <p style={{ color: '#64748b', fontSize: 11, margin: '0 0 8px' }}>
                      {movie.genres}
                    </p>
                    <p style={{ color: '#e8651a', fontSize: 11, margin: 0 }}>
                      {movie.reason}
                    </p>
                    <div style={{
                      background: '#1a1a2e', borderRadius: 4, height: 4, marginTop: 8
                    }}>
                      <div style={{
                        background: '#e8651a', height: 4, borderRadius: 4,
                        width: `${Math.min(movie.score * 100, 100)}%`
                      }} />
                    </div>
                    <p style={{ color: '#475569', fontSize: 10, margin: '4px 0 0' }}>
                      {Math.round(movie.score * 100)}% match
                    </p>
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