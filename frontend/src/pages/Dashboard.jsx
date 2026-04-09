import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import axios from "../api/axios";
import mlAxios from "axios";
import { Link, useNavigate } from "react-router-dom";

const ML_BASE = import.meta.env.VITE_ML_API || "http://localhost:8000";

// ── Radar chart (pure SVG, no library needed) ──────────────────────────────
function RadarChart({ data }) {
  const size = 220;
  const cx = size / 2, cy = size / 2, r = 80;
  const labels = Object.keys(data);
  const values = Object.values(data);
  const max = Math.max(...values, 1);
  const n = labels.length;

  const points = labels.map((_, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const val = (values[i] / max) * r;
    return { x: cx + Math.cos(angle) * val, y: cy + Math.sin(angle) * val };
  });

  const gridPoints = (scale) =>
    labels.map((_, i) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      return `${cx + Math.cos(angle) * r * scale},${cy + Math.sin(angle) * r * scale}`;
    });

  const poly = points.map((p) => `${p.x},${p.y}`).join(" ");

  const labelPos = labels.map((_, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + Math.cos(angle) * (r + 22), y: cy + Math.sin(angle) * (r + 22), label: labels[i] };
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon
          key={s}
          points={gridPoints(s)}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />
      ))}
      {labels.map((_, i) => {
        const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        return (
          <line
            key={i}
            x1={cx} y1={cy}
            x2={cx + Math.cos(angle) * r}
            y2={cy + Math.sin(angle) * r}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
        );
      })}
      <polygon
        points={poly}
        fill="rgba(229,9,20,0.18)"
        stroke="#e50914"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill="#e50914" />
      ))}
      {labelPos.map((lp, i) => (
        <text
          key={i}
          x={lp.x} y={lp.y}
          textAnchor="middle" dominantBaseline="middle"
          fontSize="9" fill="rgba(255,255,255,0.5)"
          fontFamily="DM Sans, sans-serif"
        >
          {lp.label}
        </text>
      ))}
    </svg>
  );
}

// ── Star rating display ────────────────────────────────────────────────────
function Stars({ rating }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= Math.round(rating) ? "#f59e0b" : "rgba(255,255,255,0.15)", fontSize: 12 }}>
          ★
        </span>
      ))}
    </span>
  );
}

// ── Score badge ────────────────────────────────────────────────────────────
function ScoreBadge({ score }) {
  const pct = Math.round(score * 100);
  const color = pct >= 80 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#e50914";
  return (
    <span style={{
      fontSize: 11, fontWeight: 700, color,
      background: `${color}18`,
      border: `1px solid ${color}40`,
      borderRadius: 6, padding: "2px 7px"
    }}>
      {pct}% match
    </span>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [recs, setRecs] = useState([]);
  const [tasteProfile, setTasteProfile] = useState({});
  const [stats, setStats] = useState({ totalRatings: 0, avgRating: 0, topGenre: "—" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recRes, profileRes] = await Promise.all([
        mlAxios.get(`${ML_BASE}/recommend/${user.postgresId || user.id}`).catch(() => ({ data: { recommendations: [] } })),
        mlAxios.get(`${ML_BASE}/users/${user.postgresId || user.id}/profile`).catch(() => ({ data: {} })),
      ]);
      setRecs(recRes.data.recommendations || []);
      const profile = profileRes.data;
      if (profile.genre_preferences) setTasteProfile(profile.genre_preferences);
      if (profile.stats) setStats(profile.stats);
    } catch {
      setError("Could not load recommendations.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { logout(); navigate("/login"); };
  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  return (
    <div className="app">
      {/* ── Sidebar ───────────────────────── */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-logo">
          <span className="logo-icon">▶</span>
          <span className="logo-text">Cinexa</span>
        </div>

        <nav className="sidebar-nav">
          <Link to="/dashboard" className="nav-item active">
            <span className="nav-icon">⊞</span> Dashboard
          </Link>
          <Link to="/movies" className="nav-item">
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
          <button className="logout-btn" onClick={handleLogout}>Sign out</button>
        </div>
      </aside>

      {/* ── Main ──────────────────────────── */}
      <main className="main">
        {/* Top bar */}
        <header className="topbar">
          <button className="hamburger" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
          <div className="topbar-title">Dashboard</div>
          <div className="topbar-avatar" onClick={() => navigate("/profile")}>{initials}</div>
        </header>

        <div className="content">
          <div className="greeting">
            <h1 className="greeting-title">
              Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"},
              {" "}<span style={{ color: "#e50914" }}>{user?.name?.split(" ")[0]}</span> 👋
            </h1>
            <p className="greeting-sub">Here's what AI picked for you today</p>
          </div>

          {/* Stats row */}
          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-value">{stats.totalRatings || 0}</span>
              <span className="stat-label">Movies Rated</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{Number(stats.avgRating || 0).toFixed(1)}</span>
              <span className="stat-label">Avg Rating</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{stats.topGenre || "—"}</span>
              <span className="stat-label">Fav Genre</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{recs.length}</span>
              <span className="stat-label">New Picks</span>
            </div>
          </div>

          <div className="two-col">
            {/* Recommendations */}
            <section className="recs-section">
              <div className="section-header">
                <h2 className="section-title">AI Recommendations</h2>
                <span className="section-badge">Hybrid ML</span>
              </div>

              {loading && (
                <div className="loading-grid">
                  {[...Array(6)].map((_, i) => <div key={i} className="skeleton-card" />)}
                </div>
              )}

              {error && !loading && (
                <div className="empty-state">
                  <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>{error}</p>
                  <Link to="/movies" className="rate-cta">Rate movies to unlock AI picks →</Link>
                </div>
              )}

              {!loading && recs.length === 0 && !error && (
                <div className="empty-state">
                  <div className="empty-icon">🎬</div>
                  <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, textAlign: "center" }}>
                    Rate at least 5 movies to unlock personalized AI recommendations
                  </p>
                  <Link to="/movies" className="rate-cta">Browse & Rate Movies →</Link>
                </div>
              )}

              {!loading && recs.length > 0 && (
                <div className="recs-list">
                  {recs.map((rec, i) => (
                    <div key={rec.movie_id || i} className="rec-card">
                      <div className="rec-rank">#{i + 1}</div>
                      <div className="rec-body">
                        <div className="rec-top">
                          <span className="rec-title">{rec.title}</span>
                          {rec.score && <ScoreBadge score={rec.score} />}
                        </div>
                        <div className="rec-meta">
                          <span className="rec-genre">{rec.genres?.split("|").slice(0, 2).join(" · ")}</span>
                          {rec.year && <span className="rec-year">{rec.year}</span>}
                        </div>
                        {rec.reason && (
                          <div className="rec-reason">
                            <span className="reason-icon">✦</span>
                            {rec.reason}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Taste Profile */}
            <aside className="taste-section">
              <div className="section-header">
                <h2 className="section-title">Taste Profile</h2>
              </div>

              {Object.keys(tasteProfile).length > 0 ? (
                <>
                  <div className="radar-wrap">
                    <RadarChart data={tasteProfile} />
                  </div>
                  <div className="genre-bars">
                    {Object.entries(tasteProfile)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 5)
                      .map(([genre, val]) => {
                        const max = Math.max(...Object.values(tasteProfile));
                        const pct = Math.round((val / max) * 100);
                        return (
                          <div key={genre} className="genre-bar-row">
                            <span className="genre-bar-name">{genre}</span>
                            <div className="genre-bar-track">
                              <div
                                className="genre-bar-fill"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="genre-bar-pct">{pct}%</span>
                          </div>
                        );
                      })}
                  </div>
                </>
              ) : (
                <div className="empty-state" style={{ padding: "32px 0" }}>
                  <div className="empty-icon">📊</div>
                  <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, textAlign: "center" }}>
                    Rate movies to build your taste profile
                  </p>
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
          font-family: 'DM Sans', 'Segoe UI', sans-serif;
          color: white;
        }

        /* ── Sidebar ── */
        .sidebar {
          width: 240px; flex-shrink: 0;
          background: rgba(255,255,255,0.03);
          border-right: 1px solid rgba(255,255,255,0.07);
          display: flex; flex-direction: column;
          padding: 24px 16px;
          position: sticky; top: 0; height: 100vh;
        }
        .sidebar-logo {
          display: flex; align-items: center; gap: 10px; margin-bottom: 36px; padding: 0 8px;
        }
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
        .user-pill {
          display: flex; align-items: center; gap: 10px; margin-bottom: 12px;
        }
        .avatar {
          width: 34px; height: 34px; border-radius: 50%;
          background: rgba(229,9,20,0.2); border: 1px solid rgba(229,9,20,0.3);
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700; color: #ff6b6b; flex-shrink: 0;
        }
        .user-info { overflow: hidden; }
        .user-name {
          display: block; font-size: 13px; font-weight: 600;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .user-email {
          display: block; font-size: 11px; color: rgba(255,255,255,0.35);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .logout-btn {
          width: 100%; padding: 9px; border-radius: 9px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.5); font-size: 13px; cursor: pointer;
          transition: all 0.18s; font-family: inherit;
        }
        .logout-btn:hover { background: rgba(229,9,20,0.1); color: #ff6b6b; border-color: rgba(229,9,20,0.2); }

        /* ── Main ── */
        .main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
        .topbar {
          padding: 16px 28px; border-bottom: 1px solid rgba(255,255,255,0.06);
          display: flex; align-items: center; gap: 16px; position: sticky; top: 0;
          background: rgba(8,12,20,0.9); backdrop-filter: blur(12px); z-index: 10;
        }
        .hamburger {
          display: none; background: none; border: none; color: white; font-size: 20px;
          cursor: pointer;
        }
        .topbar-title { font-size: 15px; font-weight: 600; flex: 1; }
        .topbar-avatar {
          width: 32px; height: 32px; border-radius: 50%;
          background: rgba(229,9,20,0.2); border: 1px solid rgba(229,9,20,0.3);
          display: flex; align-items: center; justify-content: center;
          font-size: 11px; font-weight: 700; color: #ff6b6b; cursor: pointer;
        }

        .content { padding: 32px 28px; max-width: 1100px; }

        .greeting { margin-bottom: 28px; }
        .greeting-title { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; margin-bottom: 6px; }
        .greeting-sub { font-size: 14px; color: rgba(255,255,255,0.4); }

        /* Stats */
        .stats-row {
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 12px; margin-bottom: 28px;
        }
        .stat-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 14px; padding: 18px 16px;
          display: flex; flex-direction: column; gap: 4px;
        }
        .stat-value { font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
        .stat-label { font-size: 12px; color: rgba(255,255,255,0.4); font-weight: 500; }

        /* Two column layout */
        .two-col {
          display: grid; grid-template-columns: 1fr 280px; gap: 20px; align-items: start;
        }

        /* Section */
        .section-header {
          display: flex; align-items: center; gap: 10px; margin-bottom: 16px;
        }
        .section-title { font-size: 16px; font-weight: 700; }
        .section-badge {
          font-size: 10px; font-weight: 600; letter-spacing: 0.5px;
          background: rgba(229,9,20,0.1); color: #ff6b6b;
          border: 1px solid rgba(229,9,20,0.2); border-radius: 6px;
          padding: 3px 8px; text-transform: uppercase;
        }

        /* Recs */
        .recs-section {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 16px; padding: 20px;
        }
        .recs-list { display: flex; flex-direction: column; gap: 10px; }
        .rec-card {
          display: flex; gap: 14px; align-items: flex-start;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px; padding: 14px 16px;
          transition: border-color 0.2s, background 0.2s;
        }
        .rec-card:hover {
          background: rgba(255,255,255,0.05);
          border-color: rgba(255,255,255,0.1);
        }
        .rec-rank {
          font-size: 11px; font-weight: 700; color: rgba(229,9,20,0.6);
          min-width: 22px; padding-top: 2px;
        }
        .rec-body { flex: 1; }
        .rec-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 4px; }
        .rec-title { font-size: 14px; font-weight: 600; }
        .rec-meta {
          display: flex; gap: 10px; margin-bottom: 6px;
        }
        .rec-genre { font-size: 12px; color: rgba(255,255,255,0.4); }
        .rec-year { font-size: 12px; color: rgba(255,255,255,0.25); }
        .rec-reason {
          font-size: 12px; color: rgba(255,255,255,0.4);
          display: flex; align-items: flex-start; gap: 6px; line-height: 1.5;
        }
        .reason-icon { color: #e50914; font-size: 10px; margin-top: 2px; flex-shrink: 0; }

        /* Skeleton */
        .loading-grid { display: flex; flex-direction: column; gap: 10px; }
        .skeleton-card {
          height: 72px; border-radius: 12px;
          background: rgba(255,255,255,0.04);
          animation: pulse 1.4s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        /* Empty */
        .empty-state {
          display: flex; flex-direction: column; align-items: center;
          gap: 12px; padding: 40px 20px;
        }
        .empty-icon { font-size: 36px; }
        .rate-cta {
          padding: 10px 20px; background: #e50914; color: white;
          border-radius: 10px; font-size: 13px; font-weight: 600;
        }

        /* Taste */
        .taste-section {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 16px; padding: 20px;
        }
        .radar-wrap {
          display: flex; justify-content: center; margin-bottom: 16px;
        }
        .genre-bars { display: flex; flex-direction: column; gap: 10px; }
        .genre-bar-row {
          display: flex; align-items: center; gap: 8px;
        }
        .genre-bar-name {
          font-size: 11px; color: rgba(255,255,255,0.5);
          min-width: 58px; text-align: right;
        }
        .genre-bar-track {
          flex: 1; height: 4px; background: rgba(255,255,255,0.08);
          border-radius: 2px; overflow: hidden;
        }
        .genre-bar-fill {
          height: 100%; background: #e50914;
          border-radius: 2px; transition: width 0.8s ease;
        }
        .genre-bar-pct {
          font-size: 11px; color: rgba(255,255,255,0.35); min-width: 28px;
        }

        @media (max-width: 900px) {
          .sidebar { display: none; }
          .hamburger { display: block; }
          .two-col { grid-template-columns: 1fr; }
          .stats-row { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}
