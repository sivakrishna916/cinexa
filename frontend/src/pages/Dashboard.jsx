import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getRecommendations, getTasteProfile, getUserRatings } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";

// ── Radar chart (pure SVG, no library) ────────────────────────────────────
function RadarChart({ data }) {
  const size = 200;
  const cx = size / 2, cy = size / 2, r = 72;
  const labels = Object.keys(data);
  const values = Object.values(data);
  const max = Math.max(...values, 1);
  const n = labels.length;
  if (n < 3) return null;

  const angle = (i) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (i, scale) => ({
    x: cx + Math.cos(angle(i)) * r * scale,
    y: cy + Math.sin(angle(i)) * r * scale,
  });

  const gridPoly = (s) => labels.map((_, i) => `${pt(i, s).x},${pt(i, s).y}`).join(" ");
  const dataPoly = labels.map((_, i) => `${pt(i, values[i] / max).x},${pt(i, values[i] / max).y}`).join(" ");
  const labelPos = labels.map((l, i) => ({ ...pt(i, 1.28), label: l }));

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon key={s} points={gridPoly(s)} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      ))}
      {labels.map((_, i) => (
        <line key={i} x1={cx} y1={cy} x2={pt(i, 1).x} y2={pt(i, 1).y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
      ))}
      <polygon points={dataPoly} fill="rgba(229,9,20,0.15)" stroke="#e50914" strokeWidth="2" strokeLinejoin="round" />
      {labels.map((_, i) => <circle key={i} cx={pt(i, values[i] / max).x} cy={pt(i, values[i] / max).y} r="3" fill="#e50914" />)}
      {labelPos.map((lp, i) => (
        <text key={i} x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle"
          fontSize="8.5" fill="rgba(255,255,255,0.45)" fontFamily="DM Sans, sans-serif">{lp.label}</text>
      ))}
    </svg>
  );
}

function ScoreBadge({ score }) {
  const pct = Math.round((score || 0) * 100);
  const color = pct >= 80 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#e50914";
  return (
    <span style={{ fontSize: 11, fontWeight: 700, color, background: `${color}18`,
      border: `1px solid ${color}40`, borderRadius: 6, padding: "2px 7px" }}>
      {pct}% match
    </span>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [recs, setRecs] = useState([]);
  const [tasteData, setTasteData] = useState({});
  const [totalRatings, setTotalRatings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  useEffect(() => {
    if (!user?.postgresId) { setLoading(false); return; }
    fetchAll();
  }, [user]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [recRes, tasteRes, ratingsRes] = await Promise.all([
        getRecommendations(user.postgresId).catch(() => ({ data: { recommendations: [] } })),
        getTasteProfile(user.postgresId).catch(() => ({ data: { taste_profile: [] } })),
        getUserRatings(user.postgresId).catch(() => ({ data: { ratings: [] } })),
      ]);

      setRecs(recRes.data.recommendations || []);
      setTotalRatings((ratingsRes.data.ratings || []).length);

      // Convert [{genre, count}] array → {genre: count} object for radar chart
      const profile = {};
      (tasteRes.data.taste_profile || []).slice(0, 7).forEach(({ genre, count }) => {
        profile[genre] = count;
      });
      setTasteData(profile);
    } catch {
      setError("Could not load data.");
    } finally {
      setLoading(false);
    }
  };

  const topGenre = Object.entries(tasteData).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">▶</span>
          <span className="logo-text">Cinexa</span>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className="nav-item active"><span className="nav-icon">⊞</span> Dashboard</Link>
          <Link to="/movies" className="nav-item"><span className="nav-icon">◉</span> Browse Movies</Link>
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

      {/* Main */}
      <main className="main">
        <header className="topbar">
          <div className="topbar-title">Dashboard</div>
          <div className="topbar-avatar">{initials}</div>
        </header>

        <div className="content">
          <div className="greeting">
            <h1 className="greeting-title">
              Hey, <span style={{ color: "#e50914" }}>{user?.name?.split(" ")[0]}</span> 👋
            </h1>
            <p className="greeting-sub">Here's what AI picked for you today</p>
          </div>

          {/* Stats */}
          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-value">{totalRatings}</span>
              <span className="stat-label">Movies Rated</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{Object.keys(tasteData).length}</span>
              <span className="stat-label">Genres Tracked</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{topGenre}</span>
              <span className="stat-label">Top Genre</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{recs.length}</span>
              <span className="stat-label">AI Picks</span>
            </div>
          </div>

          <div className="two-col">
            {/* Recommendations */}
            <section className="panel">
              <div className="panel-hdr">
                <h2 className="panel-title">AI Recommendations</h2>
                <span className="badge">Hybrid ML</span>
              </div>

              {loading && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[...Array(5)].map((_, i) => <div key={i} className="skeleton" />)}
                </div>
              )}

              {!loading && recs.length === 0 && (
                <div className="empty">
                  <div style={{ fontSize: 36 }}>🎬</div>
                  <p>Rate at least 5 movies to unlock AI recommendations</p>
                  <Link to="/movies" className="cta">Browse & Rate Movies →</Link>
                </div>
              )}

              {!loading && recs.length > 0 && (
                <div className="recs-list">
                  {recs.map((rec, i) => (
                    <div key={rec.id || i} className="rec-card">
                      <div className="rec-rank">#{i + 1}</div>
                      <div className="rec-body">
                        <div className="rec-top">
                          <span className="rec-title">{rec.title}</span>
                          {rec.score != null && <ScoreBadge score={rec.score} />}
                        </div>
                        <div className="rec-meta">
                          <span className="rec-genre">{rec.genres?.split("|").slice(0, 2).join(" · ")}</span>
                          {rec.year && <span className="rec-year">{rec.year}</span>}
                        </div>
                        {rec.reason && (
                          <div className="rec-reason">
                            <span style={{ color: "#e50914", fontSize: 10 }}>✦</span> {rec.reason}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Taste Profile */}
            <aside className="panel">
              <div className="panel-hdr">
                <h2 className="panel-title">Taste Profile</h2>
              </div>

              {Object.keys(tasteData).length > 0 ? (
                <>
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                    <RadarChart data={tasteData} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                    {Object.entries(tasteData).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([genre, val]) => {
                      const max = Math.max(...Object.values(tasteData));
                      const pct = Math.round((val / max) * 100);
                      return (
                        <div key={genre} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", minWidth: 60, textAlign: "right" }}>{genre}</span>
                          <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ width: `${pct}%`, height: "100%", background: "#e50914", borderRadius: 2 }} />
                          </div>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", minWidth: 28 }}>{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="empty" style={{ padding: "28px 0" }}>
                  <div style={{ fontSize: 28 }}>📊</div>
                  <p>Rate movies to build your taste profile</p>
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

        .sidebar {
          width: 230px; flex-shrink: 0; background: rgba(255,255,255,0.03);
          border-right: 1px solid rgba(255,255,255,0.07);
          display: flex; flex-direction: column; padding: 22px 14px;
          position: sticky; top: 0; height: 100vh;
        }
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
        .topbar { padding: 14px 26px; border-bottom: 1px solid rgba(255,255,255,0.06); display: flex; align-items: center; gap: 16px; position: sticky; top: 0; background: rgba(8,12,20,0.9); backdrop-filter: blur(12px); z-index: 10; }
        .topbar-title { font-size: 14px; font-weight: 600; flex: 1; }
        .topbar-avatar { width: 30px; height: 30px; border-radius: 50%; background: rgba(229,9,20,0.2); border: 1px solid rgba(229,9,20,0.3); display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: #ff6b6b; cursor: pointer; }

        .content { padding: 28px 26px; max-width: 1100px; }
        .greeting { margin-bottom: 24px; }
        .greeting-title { font-size: 24px; font-weight: 700; letter-spacing: -0.5px; margin-bottom: 5px; }
        .greeting-sub { font-size: 13px; color: rgba(255,255,255,0.4); }

        .stats-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; margin-bottom: 24px; }
        .stat-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 3px; }
        .stat-value { font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
        .stat-label { font-size: 11px; color: rgba(255,255,255,0.38); font-weight: 500; }

        .two-col { display: grid; grid-template-columns: 1fr 260px; gap: 16px; align-items: start; }
        .panel { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 14px; padding: 18px; }
        .panel-hdr { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
        .panel-title { font-size: 14.5px; font-weight: 700; }
        .badge { font-size: 10px; font-weight: 600; background: rgba(229,9,20,0.1); color: #ff6b6b; border: 1px solid rgba(229,9,20,0.2); border-radius: 5px; padding: 2px 7px; text-transform: uppercase; letter-spacing: 0.4px; }

        .recs-list { display: flex; flex-direction: column; gap: 8px; }
        .rec-card { display: flex; gap: 12px; align-items: flex-start; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 10px; padding: 12px 14px; transition: background 0.15s; }
        .rec-card:hover { background: rgba(255,255,255,0.05); }
        .rec-rank { font-size: 10px; font-weight: 700; color: rgba(229,9,20,0.55); min-width: 20px; padding-top: 2px; }
        .rec-body { flex: 1; }
        .rec-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 3px; }
        .rec-title { font-size: 13px; font-weight: 600; }
        .rec-meta { display: flex; gap: 8px; margin-bottom: 5px; }
        .rec-genre { font-size: 11px; color: rgba(255,255,255,0.38); }
        .rec-year { font-size: 11px; color: rgba(255,255,255,0.22); }
        .rec-reason { font-size: 11px; color: rgba(255,255,255,0.38); display: flex; align-items: flex-start; gap: 5px; line-height: 1.5; }

        .skeleton { height: 68px; border-radius: 10px; background: rgba(255,255,255,0.05); animation: pulse 1.4s ease-in-out infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

        .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 36px 16px; }
        .empty p { font-size: 13px; color: rgba(255,255,255,0.4); text-align: center; }
        .cta { padding: 9px 18px; background: #e50914; color: white; border-radius: 9px; font-size: 13px; font-weight: 600; }

        @media(max-width:860px) {
          .sidebar { display: none; }
          .two-col { grid-template-columns: 1fr; }
          .stats-row { grid-template-columns: repeat(2,1fr); }
        }
      `}</style>
    </div>
  );
}
