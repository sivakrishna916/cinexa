import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import mlAxios from "axios";

const ML_BASE = import.meta.env.VITE_ML_API || "http://localhost:8000";
const PAGE_SIZE = 18;

const GENRES = [
  "All","Action","Adventure","Animation","Children","Comedy","Crime",
  "Documentary","Drama","Fantasy","Film-Noir","Horror","Musical",
  "Mystery","Romance","Sci-Fi","Thriller","War","Western"
];

function StarRater({ movieId, userId, initialRating = 0, onRated }) {
  const [hover, setHover] = useState(0);
  const [rating, setRating] = useState(initialRating);
  const [saving, setSaving] = useState(false);

  const submit = async (val) => {
    setRating(val);
    setSaving(true);
    try {
      await mlAxios.post(`${ML_BASE}/ratings`, {
        user_id: userId, movie_id: movieId, rating: val,
      });
      onRated?.(movieId, val);
    } catch {
      console.error("Rating failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="star-rater" style={{ opacity: saving ? 0.5 : 1 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          className={`star-btn ${s <= (hover || rating) ? "lit" : ""}`}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          onClick={() => submit(s)}
        >
          ★
        </button>
      ))}
      {rating > 0 && <span className="rated-label">Rated</span>}
    </div>
  );
}

export default function Movies() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [movies, setMovies] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("All");
  const [userRatings, setUserRatings] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchDraft, setSearchDraft] = useState("");

  const fetchMovies = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: PAGE_SIZE,
        ...(search && { search }),
        ...(genre !== "All" && { genre }),
      });
      const res = await mlAxios.get(`${ML_BASE}/movies?${params}`);
      setMovies(res.data.movies || []);
      setTotal(res.data.total || 0);
    } catch {
      setMovies([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, genre]);

  const fetchUserRatings = useCallback(async () => {
    if (!user?.postgresId && !user?.id) return;
    try {
      const res = await mlAxios.get(`${ML_BASE}/users/${user.postgresId || user.id}/ratings`);
      const map = {};
      (res.data.ratings || []).forEach((r) => { map[r.movie_id] = r.rating; });
      setUserRatings(map);
    } catch {}
  }, [user]);

  useEffect(() => { fetchMovies(); }, [fetchMovies]);
  useEffect(() => { fetchUserRatings(); }, [fetchUserRatings]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchDraft);
    setPage(1);
  };

  const handleGenre = (g) => { setGenre(g); setPage(1); };
  const handleRated = (movieId, val) => setUserRatings((prev) => ({ ...prev, [movieId]: val }));
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">▶</span>
          <span className="logo-text">Cinexa</span>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className="nav-item">
            <span className="nav-icon">⊞</span> Dashboard
          </Link>
          <Link to="/movies" className="nav-item active">
            <span className="nav-icon">◉</span> Browse Movies
          </Link>
          <Link to="/profile" className="nav-item">
            <span className="nav-icon">◈</span> My Profile
          </Link>
        </nav>
        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="avatar">{initials}</div>
            <div className="user-info">
              <span className="user-name">{user?.name}</span>
              <span className="user-email">{user?.email}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={() => { logout(); navigate("/login"); }}>Sign out</button>
        </div>
      </aside>

      {/* Main */}
      <main className="main">
        <header className="topbar">
          <div className="topbar-title">Browse Movies</div>
          <div className="topbar-count">{total.toLocaleString()} movies</div>
        </header>

        <div className="content">
          {/* Search + Genre filter */}
          <div className="filter-bar">
            <form onSubmit={handleSearch} className="search-form">
              <span className="search-icon">⌕</span>
              <input
                className="search-input"
                placeholder="Search title, genre…"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
              />
              <button type="submit" className="search-btn">Search</button>
            </form>
          </div>

          <div className="genre-scroll">
            {GENRES.map((g) => (
              <button
                key={g}
                className={`genre-pill ${genre === g ? "active" : ""}`}
                onClick={() => handleGenre(g)}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Movie grid */}
          {loading ? (
            <div className="movie-grid">
              {[...Array(PAGE_SIZE)].map((_, i) => (
                <div key={i} className="skeleton-card" />
              ))}
            </div>
          ) : movies.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 36 }}>🎬</div>
              <p>No movies found. Try a different search.</p>
            </div>
          ) : (
            <div className="movie-grid">
              {movies.map((movie) => {
                const myRating = userRatings[movie.movieid] || 0;
                const genres = movie.genres?.split("|").slice(0, 2) || [];
                return (
                  <div key={movie.movieid} className={`movie-card ${myRating > 0 ? "rated" : ""}`}>
                    <div className="movie-poster">
                      <span className="poster-initial">
                        {movie.title?.charAt(0).toUpperCase()}
                      </span>
                      {myRating > 0 && (
                        <div className="rated-badge">✓ {myRating}★</div>
                      )}
                    </div>
                    <div className="movie-body">
                      <h3 className="movie-title">{movie.title}</h3>
                      <div className="movie-genres">
                        {genres.map((g) => (
                          <span key={g} className="genre-tag">{g}</span>
                        ))}
                        {movie.year && <span className="year-tag">{movie.year}</span>}
                      </div>
                      <StarRater
                        movieId={movie.movieid}
                        userId={user?.postgresId || user?.id}
                        initialRating={myRating}
                        onRated={handleRated}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="page-btn"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                ← Prev
              </button>
              <div className="page-info">
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              </div>
              <button
                className="page-btn"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </main>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        a { text-decoration: none; }

        .app {
          display: flex; min-height: 100vh;
          background: #080c14;
          font-family: 'DM Sans', 'Segoe UI', sans-serif;
          color: white;
        }

        /* Sidebar — same as Dashboard */
        .sidebar {
          width: 240px; flex-shrink: 0;
          background: rgba(255,255,255,0.03);
          border-right: 1px solid rgba(255,255,255,0.07);
          display: flex; flex-direction: column;
          padding: 24px 16px;
          position: sticky; top: 0; height: 100vh;
        }
        .sidebar-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 36px; padding: 0 8px; }
        .logo-icon {
          width: 32px; height: 32px; background: #e50914; border-radius: 9px;
          display: flex; align-items: center; justify-content: center; font-size: 13px;
        }
        .logo-text { font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
        .sidebar-nav { flex: 1; display: flex; flex-direction: column; gap: 4px; }
        .nav-item {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 12px; border-radius: 10px;
          color: rgba(255,255,255,0.5); font-size: 14px; font-weight: 500;
          transition: all 0.18s;
        }
        .nav-item:hover { background: rgba(255,255,255,0.06); color: white; }
        .nav-item.active { background: rgba(229,9,20,0.1); color: #ff6b6b; }
        .nav-icon { font-size: 15px; }
        .sidebar-footer { border-top: 1px solid rgba(255,255,255,0.07); padding-top: 16px; }
        .user-pill { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
        .avatar {
          width: 34px; height: 34px; border-radius: 50%;
          background: rgba(229,9,20,0.2); border: 1px solid rgba(229,9,20,0.3);
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700; color: #ff6b6b; flex-shrink: 0;
        }
        .user-info { overflow: hidden; }
        .user-name { display: block; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .user-email { display: block; font-size: 11px; color: rgba(255,255,255,0.35); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .logout-btn {
          width: 100%; padding: 9px; border-radius: 9px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.5); font-size: 13px; cursor: pointer;
          transition: all 0.18s; font-family: inherit;
        }
        .logout-btn:hover { background: rgba(229,9,20,0.1); color: #ff6b6b; border-color: rgba(229,9,20,0.2); }

        /* Main */
        .main { flex: 1; min-width: 0; }
        .topbar {
          padding: 16px 28px; border-bottom: 1px solid rgba(255,255,255,0.06);
          display: flex; align-items: center; gap: 16px;
          background: rgba(8,12,20,0.9); backdrop-filter: blur(12px);
          position: sticky; top: 0; z-index: 10;
        }
        .topbar-title { font-size: 15px; font-weight: 600; flex: 1; }
        .topbar-count { font-size: 13px; color: rgba(255,255,255,0.35); }

        .content { padding: 24px 28px; }

        /* Filter */
        .filter-bar { display: flex; gap: 12px; margin-bottom: 16px; }
        .search-form {
          flex: 1; max-width: 480px;
          display: flex; align-items: center; gap: 0;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px; overflow: hidden;
          transition: border-color 0.2s;
        }
        .search-form:focus-within { border-color: rgba(229,9,20,0.4); }
        .search-icon { padding: 0 12px; color: rgba(255,255,255,0.3); font-size: 18px; }
        .search-input {
          flex: 1; background: none; border: none; outline: none;
          color: white; font-size: 14px; padding: 12px 0; font-family: inherit;
        }
        .search-input::placeholder { color: rgba(255,255,255,0.25); }
        .search-btn {
          padding: 0 18px; height: 100%; border: none;
          background: rgba(229,9,20,0.15); color: #ff6b6b;
          font-size: 13px; font-weight: 600; cursor: pointer;
          border-left: 1px solid rgba(255,255,255,0.08);
          transition: background 0.18s; font-family: inherit;
        }
        .search-btn:hover { background: rgba(229,9,20,0.25); }

        .genre-scroll {
          display: flex; gap: 6px; overflow-x: auto; margin-bottom: 24px; padding-bottom: 4px;
          scrollbar-width: none;
        }
        .genre-scroll::-webkit-scrollbar { display: none; }
        .genre-pill {
          padding: 6px 14px; border-radius: 20px; white-space: nowrap;
          border: 1px solid rgba(255,255,255,0.1);
          background: rgba(255,255,255,0.04);
          color: rgba(255,255,255,0.5); font-size: 12px; font-weight: 500;
          cursor: pointer; transition: all 0.18s; font-family: inherit;
        }
        .genre-pill:hover { border-color: rgba(255,255,255,0.2); color: white; }
        .genre-pill.active {
          background: rgba(229,9,20,0.15); border-color: rgba(229,9,20,0.4); color: #ff6b6b;
        }

        /* Grid */
        .movie-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
          gap: 14px;
          margin-bottom: 28px;
        }
        .movie-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 14px; overflow: hidden;
          transition: border-color 0.2s, transform 0.15s;
        }
        .movie-card:hover { border-color: rgba(255,255,255,0.14); transform: translateY(-2px); }
        .movie-card.rated { border-color: rgba(229,9,20,0.25); }

        .movie-poster {
          height: 130px;
          background: linear-gradient(135deg, rgba(229,9,20,0.12), rgba(50,10,20,0.6));
          display: flex; align-items: center; justify-content: center;
          position: relative; overflow: hidden;
        }
        .poster-initial {
          font-size: 48px; font-weight: 700;
          color: rgba(255,255,255,0.08); letter-spacing: -2px;
          line-height: 1;
        }
        .rated-badge {
          position: absolute; bottom: 8px; right: 8px;
          background: rgba(229,9,20,0.85); color: white;
          font-size: 10px; font-weight: 600; padding: 3px 7px;
          border-radius: 6px;
        }

        .movie-body { padding: 12px; }
        .movie-title {
          font-size: 13px; font-weight: 600; line-height: 1.4;
          margin-bottom: 6px; color: white;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .movie-genres { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
        .genre-tag {
          font-size: 10px; color: rgba(255,255,255,0.45);
          background: rgba(255,255,255,0.06); border-radius: 4px; padding: 2px 6px;
        }
        .year-tag {
          font-size: 10px; color: rgba(255,255,255,0.25); padding: 2px 4px;
        }

        /* Star rater */
        .star-rater { display: flex; align-items: center; gap: 1px; }
        .star-btn {
          background: none; border: none; cursor: pointer;
          font-size: 16px; color: rgba(255,255,255,0.15); padding: 2px;
          transition: color 0.1s, transform 0.1s; line-height: 1;
        }
        .star-btn.lit { color: #f59e0b; }
        .star-btn:hover { transform: scale(1.2); }
        .rated-label {
          font-size: 10px; color: #22c55e; margin-left: 4px; font-weight: 600;
        }

        /* Skeleton */
        .skeleton-card {
          height: 210px; border-radius: 14px;
          background: rgba(255,255,255,0.05);
          animation: pulse 1.5s ease-in-out infinite;
        }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }

        /* Pagination */
        .pagination {
          display: flex; align-items: center; justify-content: center; gap: 16px;
        }
        .page-btn {
          padding: 9px 20px; border-radius: 10px;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          color: white; font-size: 13px; font-weight: 500;
          cursor: pointer; transition: all 0.18s; font-family: inherit;
        }
        .page-btn:hover:not(:disabled) { background: rgba(229,9,20,0.1); border-color: rgba(229,9,20,0.3); }
        .page-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .page-info { font-size: 13px; color: rgba(255,255,255,0.4); }
        .page-info strong { color: white; }

        .empty-state {
          display: flex; flex-direction: column; align-items: center;
          gap: 12px; padding: 60px 20px; color: rgba(255,255,255,0.4); font-size: 14px;
        }

        @media (max-width: 768px) {
          .sidebar { display: none; }
          .content { padding: 16px; }
          .movie-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
        }
      `}</style>
    </div>
  );
}
