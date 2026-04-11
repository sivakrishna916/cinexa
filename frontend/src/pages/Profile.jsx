import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getUserRatings, getTasteProfile } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";

function Stars({ rating }) {
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[1,2,3,4,5].map((s) => (
        <span key={s} style={{ color: s <= Math.round(rating) ? "#f59e0b" : "rgba(255,255,255,0.12)", fontSize: 13 }}>★</span>
      ))}
    </span>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [ratings, setRatings] = useState([]);
  const [genreData, setGenreData] = useState([]);
  const [loading, setLoading] = useState(true);

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  useEffect(() => {
    if (!user?.postgresId) { setLoading(false); return; }
    Promise.all([
      getUserRatings(user.postgresId).catch(() => ({ data: { ratings: [] } })),
      getTasteProfile(user.postgresId).catch(() => ({ data: { taste_profile: [] } })),
    ]).then(([rRes, tRes]) => {
      const r = rRes.data.ratings || [];
      setRatings(r.sort((a, b) => b.rating - a.rating));
      setGenreData((tRes.data.taste_profile || []).slice(0, 6));
    }).finally(() => setLoading(false));
  }, [user]);

  const avgRating = ratings.length > 0
    ? (ratings.reduce((s, r) => s + r.rating, 0) / ratings.length).toFixed(1)
    : "—";

  const distribution = [5,4,3,2,1].map((star) => ({
    star, count: ratings.filter((r) => Math.round(r.rating) === star).length,
  }));
  const maxDist = Math.max(...distribution.map((d) => d.count), 1);
  const maxGenre = Math.max(...genreData.map((g) => g.count), 1);
  const COLORS = ["#e50914","#f59e0b","#22c55e","#3b82f6","#8b5cf6","#ec4899"];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">▶</span><span className="logo-text">Cinexa</span>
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

      <main className="main">
        <header className="topbar"><div className="topbar-title">My Profile</div></header>

        <div className="content">
          {/* Hero */}
          <div className="hero">
            <div className="hero-avatar">{initials}</div>
            <div className="hero-info">
              <h1 className="hero-name">{user?.name}</h1>
              <p className="hero-email">{user?.email}</p>
              {user?.favoriteGenres?.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                  {user.favoriteGenres.map((g) => (
                    <span key={g} style={{ fontSize: 11, padding: "3px 10px", borderRadius: 12, background: "rgba(229,9,20,0.1)", border: "1px solid rgba(229,9,20,0.2)", color: "#ff6b6b", fontWeight: 500 }}>{g}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="hero-stats">
              <div className="hstat"><span className="hstat-val">{ratings.length}</span><span className="hstat-lbl">Rated</span></div>
              <div className="hstat-div" />
              <div className="hstat"><span className="hstat-val">{avgRating}</span><span className="hstat-lbl">Avg ★</span></div>
              <div className="hstat-div" />
              <div className="hstat"><span className="hstat-val">{genreData[0]?.genre || "—"}</span><span className="hstat-lbl">Top Genre</span></div>
            </div>
          </div>

          <div className="two-col">
            {/* Ratings list */}
            <section className="panel">
              <div className="panel-hdr">
                <h2 className="panel-title">Rated Movies</h2>
                <span className="count-badge">{ratings.length} total</span>
              </div>
              {loading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[...Array(5)].map((_, i) => <div key={i} className="skeleton-row" />)}
                </div>
              ) : ratings.length === 0 ? (
                <div className="empty"><div style={{ fontSize: 30 }}>🎬</div><p>No ratings yet</p><Link to="/movies" className="cta">Browse Movies →</Link></div>
              ) : (
                <div className="ratings-list">
                  {ratings.map((r, i) => (
                    <div key={r.movie_id || i} className="rating-row">
                      <span className="rating-rank">#{i+1}</span>
                      <div style={{ flex: 1, overflow: "hidden" }}>
                        <span className="rating-title">{r.title || `Movie #${r.movie_id}`}</span>
                        {r.genres && <span className="rating-genre">{r.genres.split("|").slice(0,2).join(" · ")}</span>}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, flexShrink: 0 }}>
                        <Stars rating={Math.round(r.rating)} />
                        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>{Number(r.rating).toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Charts */}
            <aside>
              <div className="panel" style={{ marginBottom: 12 }}>
                <div className="panel-hdr"><h2 className="panel-title">Rating Distribution</h2></div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {distribution.map((d) => (
                    <div key={d.star} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 12, color: "#f59e0b", minWidth: 22, textAlign: "right" }}>{d.star}★</span>
                      <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ width: `${(d.count/maxDist)*100}%`, height: "100%", background: "#f59e0b", borderRadius: 3, transition: "width 0.7s ease" }} />
                      </div>
                      <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", minWidth: 18, textAlign: "right" }}>{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {genreData.length > 0 && (
                <div className="panel">
                  <div className="panel-hdr"><h2 className="panel-title">Genre Taste</h2></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                    {genreData.map(({ genre, count }, i) => {
                      const pct = Math.round((count / maxGenre) * 100);
                      return (
                        <div key={genre}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.55)" }}>{genre}</span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: COLORS[i % COLORS.length] }}>{pct}%</span>
                          </div>
                          <div style={{ height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ width: `${pct}%`, height: "100%", background: COLORS[i % COLORS.length], borderRadius: 2, transition: "width 0.7s ease" }} />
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
        .topbar { padding: 14px 26px; border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(8,12,20,0.9); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 10; }
        .topbar-title { font-size: 14px; font-weight: 600; }
        .content { padding: 24px 26px; }
        .hero { display: flex; align-items: center; gap: 18px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 14px; padding: 22px 24px; margin-bottom: 18px; }
        .hero-avatar { width: 60px; height: 60px; border-radius: 50%; background: rgba(229,9,20,0.2); border: 2px solid rgba(229,9,20,0.32); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; color: #ff6b6b; flex-shrink: 0; }
        .hero-info { flex: 1; }
        .hero-name { font-size: 19px; font-weight: 700; margin-bottom: 3px; }
        .hero-email { font-size: 13px; color: rgba(255,255,255,0.38); }
        .hero-stats { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
        .hstat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
        .hstat-val { font-size: 20px; font-weight: 700; }
        .hstat-lbl { font-size: 11px; color: rgba(255,255,255,0.38); }
        .hstat-div { width: 1px; height: 36px; background: rgba(255,255,255,0.07); }
        .two-col { display: grid; grid-template-columns: 1fr 260px; gap: 12px; align-items: start; }
        .panel { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 14px; padding: 18px; }
        .panel-hdr { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
        .panel-title { font-size: 14px; font-weight: 700; }
        .count-badge { font-size: 11px; color: rgba(255,255,255,0.3); margin-left: auto; }
        .ratings-list { display: flex; flex-direction: column; gap: 7px; max-height: 500px; overflow-y: auto; }
        .ratings-list::-webkit-scrollbar { width: 3px; }
        .ratings-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        .rating-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 9px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); transition: background 0.15s; }
        .rating-row:hover { background: rgba(255,255,255,0.05); }
        .rating-rank { font-size: 10px; color: rgba(255,255,255,0.22); min-width: 24px; font-weight: 600; }
        .rating-title { display: block; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rating-genre { display: block; font-size: 11px; color: rgba(255,255,255,0.32); }
        .skeleton-row { height: 50px; border-radius: 9px; background: rgba(255,255,255,0.05); animation: pulse 1.4s ease-in-out infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.38} }
        .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 36px; }
        .empty p { font-size: 13px; color: rgba(255,255,255,0.38); }
        .cta { padding: 9px 18px; background: #e50914; color: white; border-radius: 9px; font-size: 13px; font-weight: 600; }
        @media(max-width:860px) {
          .sidebar { display: none; }
          .two-col { grid-template-columns: 1fr; }
          .hero { flex-direction: column; text-align: center; }
          .hero-stats { justify-content: center; }
        }
      `}</style>
    </div>
  );
}
