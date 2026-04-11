import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { getMovies, searchMovies, rateMovie, getUserRatings } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";

const GENRES = [
  "All","Action","Adventure","Animation","Children","Comedy","Crime",
  "Documentary","Drama","Fantasy","Horror","Musical","Mystery",
  "Romance","Sci-Fi","Thriller","War","Western"
];

function StarRater({ movieId, userId, initialRating = 0, onRated }) {
  const [hover, setHover] = useState(0);
  const [rating, setRating] = useState(initialRating);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setRating(initialRating); }, [initialRating]);

  const submit = async (val) => {
    setRating(val); setSaving(true);
    try {
      await rateMovie({ user_postgres_id: userId, movie_id: movieId, rating: val });
      onRated?.(movieId, val);
    } catch { console.error("Rating failed"); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 1, opacity: saving ? 0.5 : 1 }}>
      {[1,2,3,4,5].map((s) => (
        <button key={s}
          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 17, padding: "1px",
            color: s <= (hover || rating) ? "#f59e0b" : "rgba(255,255,255,0.13)", transition: "color 0.1s" }}
          onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}
          onClick={() => submit(s)}>★</button>
      ))}
      {rating > 0 && <span style={{ fontSize: 10, color: "#22c55e", marginLeft: 4, fontWeight: 600 }}>✓</span>}
    </div>
  );
}

export default function Movies() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [genre, setGenre] = useState("All");
  const [searchDraft, setSearchDraft] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [userRatings, setUserRatings] = useState({});
  const [loading, setLoading] = useState(true);

  const PAGE_SIZE = 20;
  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  const fetchMovies = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (activeSearch.trim()) {
        res = await searchMovies(activeSearch);
        setMovies(res.data.movies || []);
        setTotal((res.data.movies || []).length);
      } else {
        res = await getMovies(page, genre !== "All" ? genre : "");
        setMovies(res.data.movies || []);
        // movies route returns no total — estimate
        setTotal((res.data.movies || []).length < PAGE_SIZE ? page * PAGE_SIZE : (page + 5) * PAGE_SIZE);
      }
    } catch { setMovies([]); }
    finally { setLoading(false); }
  }, [page, genre, activeSearch]);

  useEffect(() => { fetchMovies(); }, [fetchMovies]);

  useEffect(() => {
    if (!user?.postgresId) return;
    getUserRatings(user.postgresId)
      .then((res) => {
        const map = {};
        (res.data.ratings || []).forEach((r) => { map[r.movie_id] = r.rating; });
        setUserRatings(map);
      }).catch(() => {});
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    setActiveSearch(searchDraft);
    setPage(1);
  };

  const handleGenre = (g) => { setGenre(g); setPage(1); setActiveSearch(""); setSearchDraft(""); };
  const handleRated = (movieId, val) => setUserRatings((prev) => ({ ...prev, [movieId]: val }));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">▶</span><span className="logo-text">Cinexa</span>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className="nav-item"><span className="nav-icon">⊞</span> Dashboard</Link>
          <Link to="/movies" className="nav-item active"><span className="nav-icon">◉</span> Browse Movies</Link>
          <Link to="/profile" className="nav-item"><span className="nav-icon">◈</span> My Profile</Link>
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

      <main className="main">
        <header className="topbar">
          <div className="topbar-title">Browse Movies</div>
          <div className="topbar-count">{movies.length > 0 ? `${movies.length} shown` : ""}</div>
        </header>

        <div className="content">
          <form onSubmit={handleSearch} className="search-form">
            <span className="search-icon">⌕</span>
            <input className="search-input" placeholder="Search movies…"
              value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)} />
            <button type="submit" className="search-btn">Search</button>
            {activeSearch && (
              <button type="button" className="search-btn" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
                onClick={() => { setSearchDraft(""); setActiveSearch(""); setPage(1); }}>Clear</button>
            )}
          </form>

          <div className="genre-scroll">
            {GENRES.map((g) => (
              <button key={g} className={`genre-pill ${genre === g ? "active" : ""}`} onClick={() => handleGenre(g)}>{g}</button>
            ))}
          </div>

          {loading ? (
            <div className="movie-grid">
              {[...Array(20)].map((_, i) => <div key={i} className="skeleton-card" />)}
            </div>
          ) : movies.length === 0 ? (
            <div className="empty-state"><div style={{ fontSize: 36 }}>🎬</div><p>No movies found.</p></div>
          ) : (
            <div className="movie-grid">
              {movies.map((movie) => {
                // Support both field names: id or movieid
                const movieId = movie.id || movie.movieid;
                const myRating = userRatings[movieId] || 0;
                const genres = (movie.genres || "").split("|").slice(0, 2);
                return (
                  <div key={movieId} className={`movie-card ${myRating > 0 ? "rated" : ""}`}>
                    <div className="movie-poster">
                      <span className="poster-char">{(movie.title || "?").charAt(0).toUpperCase()}</span>
                      {myRating > 0 && <div className="rated-badge">✓ {myRating}★</div>}
                    </div>
                    <div className="movie-body">
                      <h3 className="movie-title">{movie.title}</h3>
                      <div className="movie-meta">
                        {genres.map((g) => <span key={g} className="genre-tag">{g}</span>)}
                        {movie.year && <span className="year-tag">{movie.year}</span>}
                      </div>
                      <StarRater
                        movieId={movieId}
                        userId={user?.postgresId}
                        initialRating={myRating}
                        onRated={handleRated}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && !activeSearch && (
            <div className="pagination">
              <button className="page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
              <span className="page-info">Page <strong>{page}</strong></span>
              <button className="page-btn" onClick={() => setPage((p) => p + 1)} disabled={movies.length < PAGE_SIZE}>Next →</button>
            </div>
          )}
        </div>
      </main>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        a { text-decoration: none; }
        .app { display: flex; min-height: 100vh; background: #080c14; font-family: 'DM Sans','Segoe UI',sans-serif; color: white; }
        .sidebar { width: 230px; flex-shrink: 0; background: rgba(255,255,255,0.03); border-right: 1px solid rgba(255,255,255,0.07); display: flex; flex-direction: column; padding: 22px 14px; position: sticky; top: 0; height: 100vh; }
        .sidebar-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 32px; padding: 0 6px; }
        .logo-icon { width: 30px; height: 30px; background: #e50914; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; }
        .logo-text { font-size: 19px; font-weight: 700; letter-spacing: -0.5px; }
        .sidebar-nav { flex: 1; display: flex; flex-direction: column; gap: 3px; }
        .nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: 9px; color: rgba(255,255,255,0.45); font-size: 13.5px; font-weight: 500; transition: all 0.15s; }
        .nav-item:hover { background: rgba(255,255,255,0.06); color: white; }
        .nav-item.active { background: rgba(229,9,20,0.1); color: #ff6b6b; }
        .nav-icon { font-size: 14px; }
        .sidebar-footer { border-top: 1px solid rgba(255,255,255,0.07); padding-top: 14px; }
        .user-pill { display: flex; align-items: center; gap: 9px; margin-bottom: 10px; }
        .avatar { width: 32px; height: 32px; border-radius: 50%; background: rgba(229,9,20,0.2); border: 1px solid rgba(229,9,20,0.3); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: #ff6b6b; flex-shrink: 0; }
        .user-info { overflow: hidden; }
        .user-name { display: block; font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .user-email { display: block; font-size: 10.5px; color: rgba(255,255,255,0.3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .logout-btn { width: 100%; padding: 8px; border-radius: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.45); font-size: 12.5px; cursor: pointer; transition: all 0.15s; font-family: inherit; }
        .logout-btn:hover { background: rgba(229,9,20,0.1); color: #ff6b6b; border-color: rgba(229,9,20,0.2); }
        .main { flex: 1; min-width: 0; }
        .topbar { padding: 14px 26px; border-bottom: 1px solid rgba(255,255,255,0.06); display: flex; align-items: center; gap: 16px; background: rgba(8,12,20,0.9); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 10; }
        .topbar-title { font-size: 14px; font-weight: 600; flex: 1; }
        .topbar-count { font-size: 12px; color: rgba(255,255,255,0.3); }
        .content { padding: 22px 26px; }
        .search-form { display: flex; align-items: center; gap: 0; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 11px; overflow: hidden; max-width: 480px; margin-bottom: 14px; }
        .search-form:focus-within { border-color: rgba(229,9,20,0.35); }
        .search-icon { padding: 0 12px; color: rgba(255,255,255,0.28); font-size: 18px; }
        .search-input { flex: 1; background: none; border: none; outline: none; color: white; font-size: 14px; padding: 11px 0; font-family: inherit; }
        .search-input::placeholder { color: rgba(255,255,255,0.22); }
        .search-btn { padding: 0 16px; height: 100%; border: none; background: rgba(229,9,20,0.14); color: #ff6b6b; font-size: 13px; font-weight: 600; cursor: pointer; border-left: 1px solid rgba(255,255,255,0.07); transition: background 0.15s; font-family: inherit; min-height: 42px; }
        .search-btn:hover { background: rgba(229,9,20,0.24); }
        .genre-scroll { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 20px; padding-bottom: 4px; scrollbar-width: none; }
        .genre-scroll::-webkit-scrollbar { display: none; }
        .genre-pill { padding: 6px 13px; border-radius: 18px; white-space: nowrap; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.04); color: rgba(255,255,255,0.45); font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.15s; font-family: inherit; }
        .genre-pill:hover { border-color: rgba(255,255,255,0.18); color: white; }
        .genre-pill.active { background: rgba(229,9,20,0.14); border-color: rgba(229,9,20,0.38); color: #ff6b6b; }
        .movie-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(180px,1fr)); gap: 12px; margin-bottom: 24px; }
        .movie-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; overflow: hidden; transition: border-color 0.18s, transform 0.15s; }
        .movie-card:hover { border-color: rgba(255,255,255,0.13); transform: translateY(-2px); }
        .movie-card.rated { border-color: rgba(229,9,20,0.22); }
        .movie-poster { height: 120px; background: linear-gradient(135deg,rgba(229,9,20,0.1),rgba(30,10,15,0.7)); display: flex; align-items: center; justify-content: center; position: relative; }
        .poster-char { font-size: 44px; font-weight: 700; color: rgba(255,255,255,0.07); }
        .rated-badge { position: absolute; bottom: 7px; right: 7px; background: rgba(229,9,20,0.82); color: white; font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: 5px; }
        .movie-body { padding: 10px 11px; }
        .movie-title { font-size: 12.5px; font-weight: 600; line-height: 1.4; margin-bottom: 5px; color: white; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .movie-meta { display: flex; flex-wrap: wrap; gap: 3px; margin-bottom: 8px; }
        .genre-tag { font-size: 10px; color: rgba(255,255,255,0.38); background: rgba(255,255,255,0.06); border-radius: 3px; padding: 2px 5px; }
        .year-tag { font-size: 10px; color: rgba(255,255,255,0.22); padding: 2px 3px; }
        .skeleton-card { height: 196px; border-radius: 12px; background: rgba(255,255,255,0.05); animation: pulse 1.5s ease-in-out infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.38} }
        .pagination { display: flex; align-items: center; justify-content: center; gap: 14px; }
        .page-btn { padding: 8px 18px; border-radius: 9px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: white; font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.15s; font-family: inherit; }
        .page-btn:hover:not(:disabled) { background: rgba(229,9,20,0.1); border-color: rgba(229,9,20,0.28); }
        .page-btn:disabled { opacity: 0.28; cursor: not-allowed; }
        .page-info { font-size: 13px; color: rgba(255,255,255,0.38); }
        .page-info strong { color: white; }
        .empty-state { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 50px; color: rgba(255,255,255,0.38); font-size: 14px; }
        @media(max-width:768px) { .sidebar { display: none; } .content { padding: 16px; } .movie-grid { grid-template-columns: repeat(auto-fill,minmax(145px,1fr)); } }
      `}</style>
    </div>
  );
}
