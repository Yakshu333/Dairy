import React, { useMemo, useState } from 'react';
import { apiRequest } from '../utils/api';
import { evaluatePassword } from '../utils/password';

const INDIAN_CITIES = ['Mumbai', 'Bengaluru', 'Delhi NCR', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi'];

export default function SettingsView({ user, onUpdateUser, prefs, onUpdatePrefs, onResetDemo, notify }) {
  const [name, setName] = useState(user.name);
  const [city, setCity] = useState(user.city);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCur, setShowCur] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [pwMsg, setPwMsg] = useState(null); // { type: 'success' | 'error', text: string }
  const [pwBusy, setPwBusy] = useState(false);

  const pwStats = useMemo(() => evaluatePassword(newPassword), [newPassword]);
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateUser({ ...user, name: name.trim(), city });
    notify('Profile updated.', 'success');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (!currentPassword) {
      setPwMsg({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (!pwStats.accepted) {
      setPwMsg({ type: 'error', text: 'New password must be Normal strength or higher (min. 8 chars & at least 2 criteria).' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'error', text: 'Confirm Password does not match your new password.' });
      return;
    }

    setPwBusy(true);
    try {
      await apiRequest('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg({ type: 'success', text: 'Password updated successfully in MongoDB.' });
      notify('Password changed successfully!', 'success');
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message });
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <section className="view-anim">
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your diary profile, password, and display preferences</p>
        </div>
      </div>

      <div className="settings-grid">
        <article className="panel-card">
          <div className="panel-head"><h2>Profile Details</h2></div>
          <form className="settings-form" onSubmit={handleSave}>
            <div className="field">
              <label htmlFor="s-name">Full Name</label>
              <div className="input-wrap"><input id="s-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
            </div>
            <div className="field">
              <label htmlFor="s-city">City</label>
              <div className="input-wrap">
                <select id="s-city" value={city} onChange={(e) => setCity(e.target.value)}>
                  {INDIAN_CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="s-email">Email</label>
              <div className="input-wrap"><input id="s-email" value={user.email} disabled /></div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Save Profile</button>
          </form>
        </article>

        <article className="panel-card">
          <div className="panel-head"><h2>Diary Preferences</h2></div>
          <div className="toggle-list">
            <div className="toggle-item">
              <div>
                <strong>Compact INR Notation</strong>
                <small>Display amounts as ₹1.45 L or ₹2.5k where tight</small>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={prefs.compactInr}
                  onChange={(e) => onUpdatePrefs({ ...prefs, compactInr: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>
          </div>

          <div className="settings-danger">
            <div>
              <strong>Reset Sample Diary Data</strong>
              <small>Restore starter Indian expenses, goals, tasks, and calendar notes.</small>
            </div>
            <button type="button" className="btn btn-ghost" onClick={onResetDemo}>Reset Data</button>
          </div>
        </article>

        {/* Change Password Card */}
        <article className="panel-card" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-head">
            <div>
              <h2>Change Password</h2>
              <p className="panel-sub">
                {user.authProvider === 'google'
                  ? 'You signed in with Google — manage your password directly in your Google Account.'
                  : 'Password must be at least 8 characters with Normal strength or stronger'}
              </p>
            </div>
          </div>

          {user.authProvider === 'google' ? (
            <div className="status-banner banner-success" style={{ marginBottom: 0 }}>
              <span>✓ Connected with Google ({user.email}). No separate diary password is required.</span>
            </div>
          ) : (
            <>
              {pwMsg && (
            <div
              className={`status-banner ${pwMsg.type === 'success' ? 'banner-success' : 'banner-error'}`}
              style={{ marginBottom: 14 }}
              role="status"
            >
              <span>{pwMsg.type === 'success' ? '✓ ' : '⚠ '}{pwMsg.text}</span>
              <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => setPwMsg(null)}>
                Dismiss
              </button>
            </div>
          )}

          <form className="settings-form" onSubmit={handleChangePassword}>
            <div className="field-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div className="field">
                <label htmlFor="cp-current">Current Password</label>
                <div className="input-wrap">
                  <input
                    id="cp-current"
                    type={showCur ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                  />
                  <button type="button" className="toggle-pw" onClick={() => setShowCur((s) => !s)}>
                    {showCur ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="cp-new">New Password</label>
                  {pwStats.level.label && (
                    <span className={`pw-badge pw-${pwStats.level.key}`}>
                      {pwStats.level.label}{!pwStats.accepted ? ' (Too weak)' : ''}
                    </span>
                  )}
                </div>
                <div className="input-wrap">
                  <input
                    id="cp-new"
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 8 chars (Normal or stronger)"
                    autoComplete="new-password"
                  />
                  <button type="button" className="toggle-pw" onClick={() => setShowNew((s) => !s)}>
                    {showNew ? 'Hide' : 'Show'}
                  </button>
                </div>
                {newPassword.length > 0 && (
                  <div className="pw-meter">
                    <div className="pw-track">
                      <div className={`pw-fill pw-fill-${pwStats.level.key}`} style={{ width: `${pwStats.level.pct}%` }} />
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
                  <label htmlFor="cp-confirm">Confirm New Password</label>
                  {passwordsMatch && <span className="pw-match ok">✓ Passwords match</span>}
                  {passwordsMismatch && <span className="pw-match bad">✕ Does not match</span>}
                </div>
                <div className={`input-wrap ${passwordsMatch ? 'input-ok' : passwordsMismatch ? 'input-bad' : ''}`}>
                  <input
                    id="cp-confirm"
                    type={showConf ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />
                  <button type="button" className="toggle-pw" onClick={() => setShowConf((s) => !s)}>
                    {showConf ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ alignSelf: 'flex-start' }}
              disabled={pwBusy || (newPassword.length > 0 && !pwStats.accepted) || passwordsMismatch}
            >
              {pwBusy ? 'Updating...' : 'Update Password'}
            </button>
          </form>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
