import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BrandLogo } from './Icons';
import { apiRequest, setToken } from '../utils/api';
import { evaluatePassword } from '../utils/password';

const INDIAN_CITIES = ['Mumbai', 'Bengaluru', 'Delhi NCR', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi'];

export default function AuthScreen({ onLogin, notify }) {
  const [tab, setTab] = useState('signin');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showSuPw, setShowSuPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [googleClientId, setGoogleClientId] = useState('');
  const googleBtnRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);

  const [suName, setSuName] = useState('');
  const [suCity, setSuCity] = useState('Mumbai');
  const [suEmail, setSuEmail] = useState('');
  const [suPassword, setSuPassword] = useState('');
  const [suConfirmPassword, setSuConfirmPassword] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  const pwStats = useMemo(() => evaluatePassword(suPassword), [suPassword]);
  const passwordsMatch = suConfirmPassword.length > 0 && suPassword === suConfirmPassword;
  const passwordsMismatch = suConfirmPassword.length > 0 && suPassword !== suConfirmPassword;

  // Fetch public Google Client ID from backend
  useEffect(() => {
    apiRequest('/api/auth/google-config')
      .then((res) => setGoogleClientId(res.clientId || ''))
      .catch(() => setGoogleClientId(''));
  }, []);

  // Initialize & render official Google Sign-In button
  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let cancelled = false;

    const handleCredential = async (response) => {
      setError('');
      setLoading(true);
      try {
        const data = await apiRequest('/api/auth/google', {
          method: 'POST',
          body: JSON.stringify({ credential: response.credential }),
        });
        setToken(data.token, true);
        onLogin(data.user, true);
        notify(`Welcome, ${data.user.name.split(' ')[0]}! Signed in with Google.`, 'success');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const renderBtn = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleCredential,
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: tab === 'signup' ? 'signup_with' : 'continue_with',
        width: 320,
      });
      return true;
    };

    if (!renderBtn()) {
      const timer = setInterval(() => {
        if (renderBtn()) clearInterval(timer);
      }, 250);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [googleClientId, tab, onLogin, notify]);

  const switchTab = (next) => {
    setTab(next);
    setError('');
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token, remember);
      onLogin(data.user, remember);
      notify(`Namaste, ${data.user.name.split(' ')[0]}! Synced with MongoDB.`, 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    if (!suName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!suEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!pwStats.accepted) {
      setError('Password strength must be Normal or higher (min. 8 chars & at least 2 criteria).');
      return;
    }
    if (suPassword !== suConfirmPassword) {
      setError('Confirm Password does not match the password above.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: suName, email: suEmail, password: suPassword, city: suCity }),
      });
      setToken(data.token, true);
      onLogin(data.user, true);
      notify(`Account saved to MongoDB! Welcome, ${data.user.name.split(' ')[0]}.`, 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setForgotOpen(false);
    notify(`Reset link sent to ${forgotEmail} (simulated).`, 'purple');
    setForgotEmail('');
  };

  return (
    <section className="auth-screen" aria-label="Diary Authentication">
      <div className="auth-shell">
        <div className="auth-showcase">
          <div className="brand-lockup">
            <BrandLogo size={32} />
            <span className="brand-text">Diary</span>
            <span className="brand-pill">MongoDB</span>
          </div>

          <div className="auth-showcase-body">
            <div className="auth-badge">
              <span className="pulse-dot" />
              Powered by Express + MongoDB
            </div>
            <h1 className="auth-hero-title">
              Your daily life, expenses
              <br />
              <span className="gradient-text">&amp; goals in one place.</span>
            </h1>
            <p className="auth-hero-copy">
              Every expense, goal, task, calendar note, and backup snapshot is securely persisted in your MongoDB database with JWT authentication and bcrypt password hashing.
            </p>

            <div className="auth-preview-grid">
              <div className="auth-preview-card glow-card-purple">
                <span className="preview-label">Database</span>
                <strong className="preview-val">MongoDB</strong>
                <span className="preview-delta positive">Mongoose ODM</span>
              </div>
              <div className="auth-preview-card glow-card-cyan">
                <span className="preview-label">Security</span>
                <strong className="preview-val">JWT + bcrypt</strong>
                <span className="preview-delta cyan">Private Collections</span>
              </div>
            </div>

            <div className="auth-city-strip">
              {['Expenses', 'Goals & Tasks', 'Calendar Notes', 'Reminders', 'Backup & Restore'].map((f) => (
                <span key={f}>{f}</span>
              ))}
            </div>
          </div>

          <div className="auth-showcase-footer">
            <span>REST API on :5000</span>
            <span className="sep">•</span>
            <span>Excel &amp; JSON Export</span>
            <span className="sep">•</span>
            <span>IST Synced</span>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-tabs auth-tabs-2" role="tablist">
            {[
              { id: 'signin', label: 'Sign In' },
              { id: 'signup', label: 'Sign Up' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`auth-tab ${tab === t.id ? 'active' : ''}`}
                onClick={() => switchTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'signin' && (
            <form className="auth-form" onSubmit={handleSignIn} noValidate>
              <div className="auth-form-head">
                <h2>Namaste! Unlock your diary</h2>
                <p>Sign in with your email and password.</p>
              </div>
              {error && <div className="form-alert" role="alert">{error}</div>}

              <div className="field">
                <label htmlFor="signin-email">Email</label>
                <div className="input-wrap">
                  <svg className="input-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
                    <path d="M3 6l7 5 7-5" />
                  </svg>
                  <input id="signin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.in" autoComplete="email" />
                </div>
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="signin-password">Password</label>
                  <button type="button" className="link-btn" onClick={() => setForgotOpen(true)}>Forgot password?</button>
                </div>
                <div className="input-wrap">
                  <svg className="input-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="4" y="9" width="12" height="8" rx="2" />
                    <path d="M7 9V6.5a3 3 0 116 0V9" />
                  </svg>
                  <input
                    id="signin-password"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <button type="button" className="toggle-pw" onClick={() => setShowPw((s) => !s)}>
                    {showPw ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <label className="checkbox-row">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>Keep my diary unlocked on this device</span>
              </label>

              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                <span>{loading ? 'Connecting...' : 'Open My Diary'}</span>
              </button>

              {googleClientId && (
                <>
                  <div className="auth-divider"><span>or</span></div>
                  <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
                </>
              )}

              <p className="auth-hint">
                New here?{' '}
                <button type="button" className="link-btn" onClick={() => switchTab('signup')}>
                  Create your private diary account
                </button>
              </p>
            </form>
          )}

          {tab === 'signup' && (
            <form className="auth-form" onSubmit={handleSignUp} noValidate>
              <div className="auth-form-head">
                <h2>Create your diary</h2>
                <p>Creates a new private user account in MongoDB.</p>
              </div>
              {error && <div className="form-alert" role="alert">{error}</div>}
              <div className="field-row">
                <div className="field">
                  <label htmlFor="su-name">Full Name</label>
                  <div className="input-wrap"><input id="su-name" value={suName} onChange={(e) => setSuName(e.target.value)} placeholder="Rohan Kulkarni" /></div>
                </div>
                <div className="field">
                  <label htmlFor="su-city">City</label>
                  <div className="input-wrap">
                    <select id="su-city" value={suCity} onChange={(e) => setSuCity(e.target.value)}>
                      {INDIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="field">
                <label htmlFor="su-email">Email</label>
                <div className="input-wrap"><input id="su-email" type="email" value={suEmail} onChange={(e) => setSuEmail(e.target.value)} placeholder="rohan@example.in" /></div>
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="su-pw">Password</label>
                  {pwStats.level.label && (
                    <span className={`pw-badge pw-${pwStats.level.key}`}>
                      {pwStats.level.label}{!pwStats.accepted ? ' (Too weak)' : ''}
                    </span>
                  )}
                </div>
                <div className="input-wrap">
                  <input
                    id="su-pw"
                    type={showSuPw ? 'text' : 'password'}
                    value={suPassword}
                    onChange={(e) => setSuPassword(e.target.value)}
                    placeholder="Min. 8 chars (Normal or stronger)"
                    autoComplete="new-password"
                  />
                  <button type="button" className="toggle-pw" onClick={() => setShowSuPw((s) => !s)}>
                    {showSuPw ? 'Hide' : 'Show'}
                  </button>
                </div>

                {/* Live Password Strength Meter */}
                {suPassword.length > 0 && (
                  <div className="pw-meter">
                    <div className="pw-track">
                      <div
                        className={`pw-fill pw-fill-${pwStats.level.key}`}
                        style={{ width: `${pwStats.level.pct}%` }}
                      />
                    </div>
                    <div className="pw-rules">
                      <span className={pwStats.checks.length ? 'ok' : ''}>8+ chars</span>
                      <span className={pwStats.checks.caseMix ? 'ok' : ''}>Upper &amp; lower</span>
                      <span className={pwStats.checks.number ? 'ok' : ''}>Number</span>
                      <span className={pwStats.checks.symbol ? 'ok' : ''}>Symbol</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="su-confirm-pw">Confirm Password</label>
                  {passwordsMatch && <span className="pw-match ok">✓ Passwords match</span>}
                  {passwordsMismatch && <span className="pw-match bad">✕ Does not match</span>}
                </div>
                <div className={`input-wrap ${passwordsMatch ? 'input-ok' : passwordsMismatch ? 'input-bad' : ''}`}>
                  <input
                    id="su-confirm-pw"
                    type={showConfirmPw ? 'text' : 'password'}
                    value={suConfirmPassword}
                    onChange={(e) => setSuConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                  />
                  <button type="button" className="toggle-pw" onClick={() => setShowConfirmPw((s) => !s)}>
                    {showConfirmPw ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading || (suPassword.length > 0 && !pwStats.accepted) || passwordsMismatch}
              >
                {loading ? 'Creating...' : 'Create Diary & Start'}
              </button>

              {googleClientId && (
                <>
                  <div className="auth-divider"><span>or</span></div>
                  <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
                </>
              )}

              <p className="auth-hint">
                Already have an account?{' '}
                <button type="button" className="link-btn" onClick={() => switchTab('signin')}>
                  Sign In
                </button>
              </p>
            </form>
          )}
        </div>
      </div>

      {forgotOpen && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-backdrop" onClick={() => setForgotOpen(false)} />
          <div className="modal-card">
            <div className="modal-head">
              <h3>Reset Password</h3>
              <button type="button" className="icon-btn" onClick={() => setForgotOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleForgotSubmit}>
              <p className="modal-copy">Enter your email and we’ll send a simulated reset link.</p>
              <div className="field">
                <label htmlFor="forgot-email">Email</label>
                <div className="input-wrap"><input id="forgot-email" type="email" required value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setForgotOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send Link</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
