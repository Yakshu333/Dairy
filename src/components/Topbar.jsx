import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BellIcon, MenuIcon, SearchIcon } from './Icons';
import { formatINR, formatShortDate, getInitials, getTodayISO } from '../data/diaryData';

export default function Topbar({
  user,
  expenses,
  items,
  entries,
  onNavigate,
  onJumpToDate,
  onLogout,
  onOpenMobileMenu,
}) {
  const [query, setQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const wrapRef = useRef(null);

  const dismissedKey = `dainik_dismissed_notifs_${(user?.email || 'anon').toLowerCase()}`;
  const [dismissedIds, setDismissedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(dismissedKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(dismissedKey) || '[]');
      setDismissedIds(Array.isArray(saved) ? saved : []);
    } catch {
      setDismissedIds([]);
    }
  }, [dismissedKey]);

  const dismissNotification = (id) => {
    setDismissedIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem(dismissedKey, JSON.stringify(next));
      return next;
    });
  };

  const clearAllNotifications = (ids) => {
    setDismissedIds((prev) => {
      const next = Array.from(new Set([...prev, ...ids]));
      localStorage.setItem(dismissedKey, JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setNotifOpen(false);
        setUserOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const today = getTodayISO();

  const reminders = useMemo(() => {
    const dueToday = items
      .filter((i) => !i.completed && i.dueDate === today)
      .map((i) => ({
        id: `item-${i.id}`,
        title: i.title,
        sub: `${i.type === 'goal' ? 'Goal' : 'Task'} due today • ${i.priority}`,
        date: i.dueDate,
      }));
    const upcomingEvents = entries
      .filter((e) => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6)
      .map((e) => ({
        id: `entry-${e.id}`,
        title: e.title,
        sub: `${e.kind} • ${formatShortDate(e.date)}`,
        date: e.date,
      }));
    return [...dueToday, ...upcomingEvents]
      .filter((r) => !dismissedIds.includes(r.id))
      .slice(0, 6);
  }, [items, entries, today, dismissedIds]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    expenses
      .filter((ex) => ex.category.toLowerCase().includes(q) || (ex.note || '').toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((ex) =>
        results.push({ id: ex.id, title: `${ex.category} — ${formatINR(ex.amount)}`, kind: 'Expense', action: () => onNavigate('expenses') })
      );
    items
      .filter((it) => it.title.toLowerCase().includes(q) || (it.note || '').toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((it) =>
        results.push({ id: it.id, title: it.title, kind: it.type === 'goal' ? 'Goal' : 'Task', action: () => onNavigate('goals') })
      );
    entries
      .filter((en) => en.title.toLowerCase().includes(q) || (en.note || '').toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((en) =>
        results.push({ id: en.id, title: `${en.title} (${formatShortDate(en.date)})`, kind: en.kind, action: () => onJumpToDate(en.date) })
      );
    return results.slice(0, 7);
  }, [query, expenses, items, entries, onNavigate, onJumpToDate]);

  return (
    <header className="topbar" ref={wrapRef}>
      <div className="topbar-left">
        <button type="button" className="icon-btn mobile-only" onClick={onOpenMobileMenu} aria-label="Open menu">
          <MenuIcon />
        </button>

        <div className="search-box">
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search expenses, tasks, notes..."
            autoComplete="off"
          />
          {query.trim() && (
            <div className="search-dropdown">
              {searchResults.length === 0 ? (
                <div style={{ padding: '10px 12px', fontSize: '0.8rem', color: '#6f7a9e' }}>
                  No diary matches for “{query}”
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    className="search-result-item"
                    onClick={() => {
                      item.action();
                      setQuery('');
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                    <span className="kind">{item.kind}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="topbar-right">
        <div className="popover-wrap">
          <button
            type="button"
            className="icon-btn notif-btn"
            aria-label="Upcoming reminders"
            onClick={() => {
              setNotifOpen((o) => !o);
              setUserOpen(false);
            }}
          >
            <BellIcon />
            {reminders.length > 0 && <span className="notif-badge">{reminders.length}</span>}
          </button>

          {notifOpen && (
            <div className="dropdown-panel">
              <div className="dropdown-head">
                <strong>Upcoming &amp; Due Today</strong>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  {reminders.length > 0 && (
                    <button type="button" className="link-btn" onClick={() => clearAllNotifications(reminders.map((r) => r.id))}>
                      Clear all
                    </button>
                  )}
                  <button type="button" className="link-btn" onClick={() => { onNavigate('calendar'); setNotifOpen(false); }}>
                    Calendar
                  </button>
                </div>
              </div>
              <div className="notif-list">
                {reminders.length === 0 ? (
                  <div className="empty-state">All clear! Nothing pending today.</div>
                ) : (
                  reminders.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className="notif-item unread"
                      style={{ width: '100%', background: 'rgba(139,92,246,0.06)', border: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit', fontFamily: 'inherit' }}
                      onClick={() => {
                        dismissNotification(r.id);
                        onJumpToDate(r.date);
                        setNotifOpen(false);
                      }}
                    >
                      <span className="notif-dot" />
                      <div>
                        <strong>{r.title}</strong>
                        <small>{r.sub}</small>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="popover-wrap">
          <button
            type="button"
            className="user-pill"
            onClick={() => {
              setUserOpen((o) => !o);
              setNotifOpen(false);
            }}
          >
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="avatar-circle"
                style={{ objectFit: 'cover' }}
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className={`avatar-circle ${user.av || 'av-purple'}`}>{getInitials(user.name)}</span>
            )}
            <span className="user-name">{user.name}</span>
          </button>

          {userOpen && (
            <div className="dropdown-panel user-dropdown">
              <div className="user-dropdown-info">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
                <span className="hub-chip">{user.city} • Private Diary</span>
              </div>
              <div className="dropdown-divider" />
              <button type="button" className="dropdown-item" onClick={() => { onNavigate('backup'); setUserOpen(false); }}>
                Backup &amp; Export
              </button>
              <button type="button" className="dropdown-item" onClick={() => { onNavigate('settings'); setUserOpen(false); }}>
                Settings
              </button>
              <div className="dropdown-divider" />
              <button type="button" className="dropdown-item danger" onClick={onLogout}>
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
