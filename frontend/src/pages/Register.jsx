import { useState } from "react";
import axios from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

const GENRES = [
  "Action","Adventure","Animation","Comedy","Crime",
  "Documentary","Drama","Fantasy","Horror","Mystery",
  "Romance","Sci-Fi","Thriller","Western"
];

export default function Register() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "", email: "", password: "", favoriteGenres: []
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const toggleGenre = (g) => {
    setForm((f) => ({
      ...f,
      favoriteGenres: f.favoriteGenres.includes(g)
        ? f.favoriteGenres.filter((x) => x !== g)
        : [...f.favoriteGenres, g],
    }));
  };

  const handleSubmit = async () => {
    if (form.favoriteGenres.length < 1) {
      setError("Pick at least one genre");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await axios.post("/auth/register", form);
      login(res.data.token, res.data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-logo">
            <span className="logo-icon">▶</span>
            <span className="logo-text">Cinexa</span>
          </div>

          {/* Step indicator */}
          <div className="steps-bar">
            <div className={`step-dot ${step >= 1 ? "active" : ""}`} />
            <div className={`step-line ${step >= 2 ? "filled" : ""}`} />
            <div className={`step-dot ${step >= 2 ? "active" : ""}`} />
          </div>

          {step === 1 ? (
            <>
              <h1 className="auth-title">Create account</h1>
              <p className="auth-subtitle">Start your personalized movie journey</p>

              {error && <div className="auth-error"><span>⚠</span> {error}</div>}

              <div className="auth-form">
                <div className="field-group">
                  <label className="field-label">Full Name</label>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="John Doe"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Email</label>
                  <input
                    type="email"
                    className="field-input"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Password</label>
                  <input
                    type="password"
                    className="field-input"
                    placeholder="Min 6 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>

                <button
                  className="auth-btn"
                  onClick={() => {
                    if (!form.name || !form.email || !form.password) {
                      setError("All fields required");
                      return;
                    }
                    if (form.password.length < 6) {
                      setError("Password must be at least 6 characters");
                      return;
                    }
                    setError("");
                    setStep(2);
                  }}
                >
                  Continue →
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="auth-title">Your taste in film</h1>
              <p className="auth-subtitle">Pick genres you love — AI learns from these</p>

              {error && <div className="auth-error"><span>⚠</span> {error}</div>}

              <div className="genre-grid">
                {GENRES.map((g) => (
                  <button
                    key={g}
                    className={`genre-chip ${form.favoriteGenres.includes(g) ? "selected" : ""}`}
                    onClick={() => toggleGenre(g)}
                  >
                    {form.favoriteGenres.includes(g) && <span className="chip-check">✓</span>}
                    {g}
                  </button>
                ))}
              </div>

              <div className="btn-row">
                <button className="auth-btn-ghost" onClick={() => { setError(""); setStep(1); }}>
                  ← Back
                </button>
                <button className="auth-btn" onClick={handleSubmit} disabled={loading} style={{flex:1}}>
                  {loading ? <span className="btn-spinner" /> : "Create Account"}
                </button>
              </div>
            </>
          )}

          <p className="auth-link-text">
            Already have an account?{" "}
            <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .auth-page {
          min-height: 100vh;
          background: #080c14;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'DM Sans', 'Segoe UI', sans-serif;
          position: relative;
          overflow: hidden;
        }
        .auth-bg { position: absolute; inset: 0; pointer-events: none; }
        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.1;
        }
        .orb-1 { width: 350px; height: 350px; background: #e50914; top: -80px; left: -80px; }
        .orb-2 { width: 250px; height: 250px; background: #991b1b; bottom: -60px; right: -60px; }
        .orb-3 { width: 200px; height: 200px; background: #7c3aed; top: 50%; right: 0; }

        .auth-container {
          position: relative; z-index: 1;
          width: 100%; max-width: 440px; padding: 24px;
        }
        .auth-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 20px;
          padding: 40px;
          backdrop-filter: blur(20px);
          box-shadow: 0 25px 60px rgba(0,0,0,0.5);
        }
        .auth-logo {
          display: flex; align-items: center; gap: 10px; margin-bottom: 28px;
        }
        .logo-icon {
          width: 36px; height: 36px; background: #e50914; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 14px; color: white;
        }
        .logo-text { font-size: 22px; font-weight: 700; color: white; letter-spacing: -0.5px; }

        .steps-bar {
          display: flex; align-items: center; gap: 0; margin-bottom: 28px;
        }
        .step-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: rgba(255,255,255,0.15);
          transition: background 0.3s;
        }
        .step-dot.active { background: #e50914; }
        .step-line {
          flex: 1; height: 2px; background: rgba(255,255,255,0.1); margin: 0 8px;
          transition: background 0.3s;
        }
        .step-line.filled { background: #e50914; }

        .auth-title {
          font-size: 24px; font-weight: 700; color: white;
          margin-bottom: 6px; letter-spacing: -0.5px;
        }
        .auth-subtitle {
          font-size: 14px; color: rgba(255,255,255,0.4); margin-bottom: 24px;
        }
        .auth-error {
          background: rgba(229,9,20,0.1);
          border: 1px solid rgba(229,9,20,0.3);
          border-radius: 10px; color: #ff6b6b;
          padding: 11px 14px; font-size: 13px;
          margin-bottom: 16px; display: flex; align-items: center; gap: 8px;
        }
        .auth-form { display: flex; flex-direction: column; gap: 16px; }
        .field-group { display: flex; flex-direction: column; gap: 6px; }
        .field-label {
          font-size: 11px; font-weight: 500; color: rgba(255,255,255,0.45);
          letter-spacing: 0.6px; text-transform: uppercase;
        }
        .field-input {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 10px; padding: 12px 15px;
          font-size: 15px; color: white; outline: none;
          transition: border-color 0.2s; font-family: inherit;
        }
        .field-input::placeholder { color: rgba(255,255,255,0.2); }
        .field-input:focus {
          border-color: rgba(229,9,20,0.5);
          background: rgba(255,255,255,0.08);
        }

        .genre-grid {
          display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px;
        }
        .genre-chip {
          padding: 8px 14px;
          border-radius: 20px;
          border: 1px solid rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.05);
          color: rgba(255,255,255,0.6);
          font-size: 13px; font-weight: 500;
          cursor: pointer; transition: all 0.18s; display: flex; align-items: center; gap: 5px;
          font-family: inherit;
        }
        .genre-chip:hover {
          border-color: rgba(229,9,20,0.4);
          color: white;
        }
        .genre-chip.selected {
          background: rgba(229,9,20,0.15);
          border-color: rgba(229,9,20,0.5);
          color: #ff6b6b;
        }
        .chip-check { font-size: 11px; }

        .btn-row { display: flex; gap: 10px; margin-top: 4px; }
        .auth-btn {
          background: #e50914; color: white; border: none;
          border-radius: 10px; padding: 13px 20px;
          font-size: 15px; font-weight: 600; cursor: pointer;
          transition: background 0.2s, transform 0.1s;
          display: flex; align-items: center; justify-content: center;
          font-family: inherit;
        }
        .auth-btn:hover:not(:disabled) { background: #cc0812; }
        .auth-btn:active { transform: scale(0.98); }
        .auth-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .auth-btn-ghost {
          background: rgba(255,255,255,0.06);
          color: rgba(255,255,255,0.6);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 10px; padding: 13px 18px;
          font-size: 14px; cursor: pointer; transition: all 0.18s;
          font-family: inherit;
        }
        .auth-btn-ghost:hover { background: rgba(255,255,255,0.1); color: white; }

        .btn-spinner {
          width: 18px; height: 18px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white; border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .auth-link-text {
          text-align: center; margin-top: 22px;
          font-size: 14px; color: rgba(255,255,255,0.35);
        }
        .auth-link { color: #e50914; text-decoration: none; font-weight: 500; }
        .auth-link:hover { text-decoration: underline; }
      `}</style>
    </div>
  );
}
