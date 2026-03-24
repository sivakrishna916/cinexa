import { useState, useEffect } from 'react'
import { getMovies, searchMovies, rateMovie } from '../api/axios'
import { useAuth } from '../context/AuthContext'

export default function Movies() {
  const { user } = useAuth()
  const [movies, setMovies] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [ratings, setRatings] = useState({})
  const [rated, setRated] = useState({})

  useEffect(() => {
    fetchMovies()
  }, [page])

  const fetchMovies = async () => {
    setLoading(true)
    try {
      const res = await getMovies(page)
      setMovies(res.data.movies)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!search.trim()) return fetchMovies()
    setLoading(true)
    try {
      const res = await searchMovies(search)
      setMovies(res.data.movies)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleRate = async (movieId, rating) => {
    try {
      await rateMovie({
        user_postgres_id: user.postgresId,
        movie_id: movieId,
        rating
      })
      setRated(prev => ({ ...prev, [movieId]: rating }))
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#080810', padding: 32 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ color: '#fff', fontSize: 28, margin: 0 }}>🎬 Browse Movies</h1>
          <p style={{ color: '#64748b', marginTop: 8 }}>Rate movies to improve your recommendations</p>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search movies..."
            style={{
              flex: 1, padding: '12px 16px', background: '#0f0f1a',
              border: '1px solid #1e1e2e', borderRadius: 8, color: '#fff', fontSize: 14
            }}
          />
          <button type="submit" style={{
            background: '#e8651a', color: '#fff', border: 'none',
            padding: '12px 24px', borderRadius: 8, cursor: 'pointer', fontWeight: 600
          }}>Search</button>
          <button type="button" onClick={() => { setSearch(''); fetchMovies() }} style={{
            background: '#1a1a2e', color: '#94a3b8', border: '1px solid #1e1e2e',
            padding: '12px 24px', borderRadius: 8, cursor: 'pointer'
          }}>Clear</button>
        </form>

        {/* Movies Grid */}
        {loading ? (
          <p style={{ color: '#e8651a', textAlign: 'center' }}>Loading movies...</p>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
              {movies.map(movie => (
                <div key={movie.id} style={{
                  background: '#0f0f1a', border: '1px solid #1e1e2e',
                  borderRadius: 12, overflow: 'hidden'
                }}>
                  <div style={{
                    background: '#1a1a2e', height: 130,
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 40
                  }}>🎬</div>
                  <div style={{ padding: 12 }}>
                    <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: '0 0 4px' }}>
                      {movie.title}
                    </p>
                    <p style={{ color: '#64748b', fontSize: 11, margin: '0 0 4px' }}>
                      {movie.year}
                    </p>
                    <p style={{ color: '#475569', fontSize: 11, margin: '0 0 12px' }}>
                      {movie.genres}
                    </p>

                    {/* Star Rating */}
                    {rated[movie.id] ? (
                      <p style={{ color: '#e8651a', fontSize: 12 }}>
                        ✅ Rated {rated[movie.id]}★
                      </p>
                    ) : (
                      <div style={{ display: 'flex', gap: 4 }}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            onClick={() => handleRate(movie.id, star)}
                            onMouseEnter={() => setRatings(prev => ({ ...prev, [movie.id]: star }))}
                            onMouseLeave={() => setRatings(prev => ({ ...prev, [movie.id]: 0 }))}
                            style={{
                              background: 'none', border: 'none',
                              cursor: 'pointer', fontSize: 18, padding: 0,
                              color: star <= (ratings[movie.id] || 0) ? '#fbbf24' : '#374151'
                            }}>★</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 32 }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  background: '#0f0f1a', color: '#94a3b8', border: '1px solid #1e1e2e',
                  padding: '10px 20px', borderRadius: 8, cursor: 'pointer'
                }}>← Prev</button>
              <span style={{ color: '#64748b', padding: '10px 16px' }}>Page {page}</span>
              <button
                onClick={() => setPage(p => p + 1)}
                style={{
                  background: '#e8651a', color: '#fff', border: 'none',
                  padding: '10px 20px', borderRadius: 8, cursor: 'pointer'
                }}>Next →</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}