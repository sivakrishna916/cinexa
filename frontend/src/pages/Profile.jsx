import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import mlAxios from "axios";

const ML_BASE = import.meta.env.VITE_ML_API || "http://localhost:8000";

function Stars({ rating }) {
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= rating ? "#f59e0b" : "rgba(255,255,255,0.12)", fontSize: 13 }}>★</span>
      ))}
    </span>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [ratings, setRatings] = useState([]);
  const [stats, setStats] = useState({});
  const [genreBreakdown, setGenreBreakdown] = useState({});
  const [loading, setLoading] = useState(true);

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  useEffect(() => {
    if (!user) return;
    const uid = user.postgresId || user.id;
    Promise.all([
      mlAxios.get(`${ML_BASE}/users/${uid}/ratings`).catch(() => ({ data: { ratings: [] } })),
      mlAxios.get(`${ML_BASE}/users/${uid}/profile`).catch(() => ({ data: {} })),
    ]).then(([rRes, pRes]) => {
      const r = rRes.data.ratings || [];
      setRatings(r.sort((a, b) => b.rating - a.rating));
      const p = pRes.data;
      if (p.stats) setStats(p.stats);
      if (p.genre_preferences) setGenreBreakdown(p.genre_preferences);
    }).finally(() => setLoading(false));
  }, [user]);

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: ratings.filter((r) => Math.round(r.rating) === star).length,
  }));
  const maxDist = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">▶</span>
          <span className="logo-text">Cinexa</span>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className="nav-item"><span className="nav-icon">⊞</span> Dashboard</Link>
          <Link to="/movies" className="nav-item"><span className="nav-icon">◉</span> Browse Movies</Link>
          <Link to="/profile" className="nav-item active"><span className="nav-icon">◈</span> My Profile</Link>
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
          <div className="topbar-title">My Profile</div>
        </header>

        <div className="content">
          {/* Hero */}
          <div className="profile-hero">
            <div className="hero-avatar">{initials}</div>
            <div className="hero-info">
              <h1 className="hero-name">{user?.name}</h1>
              <p className="hero-email">{user?.email}</p>
              {user?.favoriteGenres?.length > 0 && (
                <div className="fav-genres">
                  {user.favoriteGenres.map((g) => (
                    <span key={g} className="fav-genre-tag">{g}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="hero-stats">
              <div className="hstat">
                <span className="hstat-val">{stats.totalRatings || ratings.length}</span>
                <span className="hstat-lbl">Rated</span>
              </div>
              <div className="hstat-divider" />
              <div className="hstat">
                <span className="hstat-val">{Number(stats.avgRating || 0).toFixed(1)}</span>
                <span className="hstat-lbl">Avg ★</span>
              </div>
              <div className="hstat-divider" />
              <div className="hstat">
                <span className="hstat-val">{stats.topGenre || "—"}</span>
                <span className="hstat-lbl">Top Genre</span>
              </div>
            </div>
          </div>

          <div className="two-col">
            {/* Rated movies list */}
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Rated Movies</h2>
                <span className="panel-count">{ratings.length} total</span>
              </div>

              {loading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[...Array(6)].map((_, i) => <div key={i} className="skeleton-row" />)}
                </div>
              ) : ratings.length === 0 ? (
                <div className="empty-state">
                  <div style={{ fontSize: 32 }}>🎬</div>
                  <p>No ratings yet</p>
                  <Link to="/movies" className="cta-btn">Browse Movies →</Link>
                </div>
              ) : (
                <div className="ratings-list">
                  {ratings.map((r, i) => (
                    <div key={r.movie_id || i} className="rating-row">
                      <span className="rating-rank">#{i + 1}</span>
                      <div className="rating-info">
                        <span className="rating-title">{r.title || `Movie #${r.movie_id}`}</span>
                        {r.genres && (
                          <span className="rating-genre">
                            {r.genres.split("|").slice(0, 2).join(" · ")}
                          </span>
                        )}
                      </div>
                      <div className="rating-right">
                        <Stars rating={Math.round(r.rating)} />
                        <span className="rating-num">{Number(r.rating).toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Analytics panel */}
            <aside>
              {/* Rating distribution */}
              <div className="panel" style={{ marginBottom: 14 }}>
                <div className="panel-header">
                  <h2 className="panel-title">Rating Distribution</h2>
                </div>
                <div className="dist-list">
                  {distribution.map((d) => (
                    <div key={d.star} className="dist-row">
                      <span className="dist-star">{d.star}★</span>
                      <div className="dist-track">
                        <div
                          className="dist-fill"
                          style={{ width: `${(d.count / maxDist) * 100}%` }}
                        />
                      </div>
                      <span className="dist-count">{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Genre breakdown */}
              {Object.keys(genreBreakdown).length > 0 && (
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">Genre Taste</h2>
                  </div>
                  <div className="genre-breakdown">
                    {Object.entries(genreBreakdown)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 6)
                      .map(([g, v], i) => {
                        const max = Math.max(...Object.values(genreBreakdown));
                        const pct = Math.round((v / max) * 100);
                        const colors = ["#e50914","#f59e0b","#22c55e","#3b82f6","#8b5cf6","#ec4899"];
                        return (
                          <div key={g} className="gb-row">
                            <div className="gb-top">
                              <span className="gb-name">{g}</span>
                              <span className="gb-pct" style={{ color: colors[i % colors.length] }}>{pct}%</span>
                            </div>
                            <div className="gb-track">
                              <div
                                className="gb-fill"
                                style={{ width: `${pct}%`, background: colors[i % colors.length] }}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        a { text-decoration: none; }
        .app {
          display: flex; min-height: 100vh;
          background: #080c14;
          font-family: 'DM Sans', 'Segoe UI', sans-serif; color: white;
        }

        /* Sidebar */
        .sidebar {
          width: 240px; flex-shrink: 0;
          background: rgba(255,255,255,0.03);
          border-right: 1px solid rgba(255,255,255,0.07);
          display: flex; flex-direction: column;
          padding: 24px 16px; position: sticky; top: 0; height: 100vh;
        }
        .sidebar-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 36px; padding: 0 8px; }
        .logo-icon {
          width: 32px; height: 32px; background: #e50914; border-radius: 9px;
          display: flex; align-items: center; justify-content: center; font-size: 13px;
        }
        .logo-text { font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
        .sidebar-nav { flex: 1; display: flex; flex-direction: column; gap: 4px; }
        .nav-item {
          display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px;
          color: rgba(255,255,255,0.5); font-size: 14px; font-weight: 500; transition: all 0.18s;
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
          color: rgba(255,255,255,0.5); font-size: 13px; cursor: pointer; transition: all 0.18s; font-family: inherit;
        }
        .logout-btn:hover { background: rgba(229,9,20,0.1); color: #ff6b6b; border-color: rgba(229,9,20,0.2); }

        /* Main */
        .main { flex: 1; min-width: 0; }
        .topbar {
          padding: 16px 28px; border-bottom: 1px solid rgba(255,255,255,0.06);
          background: rgba(8,12,20,0.9); backdrop-filter: blur(12px);
          position: sticky; top: 0; z-index: 10;
        }
        .topbar-title { font-size: 15px; font-weight: 600; }

        .content { padding: 28px; }

        /* Profile hero */
        .profile-hero {
          display: flex; align-items: center; gap: 20px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 16px; padding: 24px 28px;
          margin-bottom: 20px;
        }
        .hero-avatar {
          width: 64px; height: 64px; border-radius: 50%;
          background: rgba(229,9,20,0.2); border: 2px solid rgba(229,9,20,0.35);
          display: flex; align-items: center; justify-content: center;
          font-size: 22px; font-weight: 700; color: #ff6b6b; flex-shrink: 0;
        }
        .hero-info { flex: 1; }
        .hero-name { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
        .hero-email { font-size: 13px; color: rgba(255,255,255,0.4); margin-bottom: 10px; }
        .fav-genres { display: flex; gap: 6px; flex-wrap: wrap; }
        .fav-genre-tag {
          font-size: 11px; padding: 3px 10px; border-radius: 12px;
          background: rgba(229,9,20,0.1); border: 1px solid rgba(229,9,20,0.2);
          color: #ff6b6b; font-weight: 500;
        }
        .hero-stats {
          display: flex; align-items: center; gap: 16px; flex-shrink: 0;
        }
        .hstat { display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .hstat-val { font-size: 22px; font-weight: 700; }
        .hstat-lbl { font-size: 11px; color: rgba(255,255,255,0.4); }
        .hstat-divider { width: 1px; height: 40px; background: rgba(255,255,255,0.08); }

        /* Layout */
        .two-col { display: grid; grid-template-columns: 1fr 280px; gap: 14px; align-items: start; }

        .panel {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 16px; padding: 20px;
        }
        .panel-header { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
        .panel-title { font-size: 15px; font-weight: 700; }
        .panel-count { font-size: 12px; color: rgba(255,255,255,0.35); margin-left: auto; }

        /* Ratings list */
        .ratings-list { display: flex; flex-direction: column; gap: 8px; max-height: 520px; overflow-y: auto; }
        .ratings-list::-webkit-scrollbar { width: 4px; }
        .ratings-list::-webkit-scrollbar-track { background: transparent; }
        .ratings-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        .rating-row {
          display: flex; align-items: center; gap: 12px;
          padding: 11px 13px; border-radius: 10px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.06);
          transition: background 0.18s;
        }
        .rating-row:hover { background: rgba(255,255,255,0.05); }
        .rating-rank { font-size: 11px; color: rgba(255,255,255,0.25); min-width: 26px; font-weight: 600; }
        .rating-info { flex: 1; overflow: hidden; }
        .rating-title { display: block; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rating-genre { font-size: 11px; color: rgba(255,255,255,0.35); }
        .rating-right { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0; }
        .rating-num { font-size: 11px; color: rgba(255,255,255,0.4); }

        /* Distribution */
        .dist-list { display: flex; flex-direction: column; gap: 9px; }
        .dist-row { display: flex; align-items: center; gap: 8px; }
        .dist-star { font-size: 12px; color: #f59e0b; min-width: 22px; text-align: right; }
        .dist-track { flex: 1; height: 6px; background: rgba(255,255,255,0.06); border-radius: 3px; overflow: hidden; }
        .dist-fill { height: 100%; background: #f59e0b; border-radius: 3px; transition: width 0.7s ease; }
        .dist-count { font-size: 11px; color: rgba(255,255,255,0.35); min-width: 20px; text-align: right; }

        /* Genre breakdown */
        .genre-breakdown { display: flex; flex-direction: column; gap: 12px; }
        .gb-row { display: flex; flex-direction: column; gap: 5px; }
        .gb-top { display: flex; justify-content: space-between; align-items: center; }
        .gb-name { font-size: 12px; color: rgba(255,255,255,0.6); }
        .gb-pct { font-size: 11px; font-weight: 700; }
        .gb-track { height: 4px; background: rgba(255,255,255,0.07); border-radius: 2px; overflow: hidden; }
        .gb-fill { height: 100%; border-radius: 2px; transition: width 0.7s ease; }

        /* Skeleton */
        .skeleton-row {
          height: 52px; border-radius: 10px; background: rgba(255,255,255,0.05);
          animation: pulse 1.4s ease-in-out infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.4;} }

        .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 40px; }
        .empty-state p { font-size: 14px; color: rgba(255,255,255,0.4); }
        .cta-btn {
          padding: 10px 20px; background: #e50914; color: white;
          border-radius: 10px; font-size: 13px; font-weight: 600;
        }

        @media (max-width: 900px) {
          .sidebar { display: none; }
          .two-col { grid-template-columns: 1fr; }
          .profile-hero { flex-direction: column; text-align: center; }
          .hero-info { align-items: center; display: flex; flex-direction: column; }
        }
      `}</style>
    </div>
  );
}
