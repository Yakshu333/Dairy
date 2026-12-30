import React, { useEffect, useState } from 'react';
import { BackupIcon, BrandLogo, CalendarIcon, GridIcon, LogoutIcon, SettingsIcon, TargetIcon, WalletIcon } from './Icons';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', Icon: GridIcon },
  { id: 'expenses', label: 'Expenses', Icon: WalletIcon },
  { id: 'goals', label: 'Goals & Tasks', Icon: TargetIcon },
  { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
  { id: 'backup', label: 'Backup & Export', Icon: BackupIcon },
  { id: 'settings', label: 'Settings', Icon: SettingsIcon },
];

export default function Sidebar({ activeView, onNavigate, onLogout, open, onClose, dbStatus }) {
  const [istTime, setIstTime] = useState('--:--:-- IST');
  const [istDate, setIstDate] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setIstTime(
        `${new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
          .format(now)
          .toUpperCase()} IST`
      );
      setIstDate(
        new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(now)
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-header">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => {
              onNavigate('dashboard');
              onClose();
            }}
          >
            <BrandLogo size={28} />
            <span className="brand-text">Dainik Diary</span>
          </button>
          <button type="button" className="icon-btn mobile-only" onClick={onClose} aria-label="Close menu">
            ✕
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Diary navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${activeView === id ? 'active' : ''}`}
              onClick={() => {
                onNavigate(id);
                onClose();
              }}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="ist-widget">
            <div className="ist-row">
              <span
                className="pulse-dot"
                style={dbStatus === 'connected' ? undefined : { background: '#f87171', boxShadow: '0 0 8px #f87171' }}
              />
              <span className="ist-label">
                {dbStatus === 'connected' ? 'MongoDB Connected' : 'API Disconnected'}
              </span>
            </div>
            <div className="ist-time">{istTime}</div>
            <div className="ist-fy">{istDate}</div>
          </div>

          <button type="button" className="nav-item logout-nav" onClick={onLogout}>
            <LogoutIcon />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
