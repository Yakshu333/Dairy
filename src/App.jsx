import React, { useCallback, useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardView from './components/DashboardView';
import ExpensesView from './components/ExpensesView';
import GoalsTasksView from './components/GoalsTasksView';
import CalendarView from './components/CalendarView';
import BackupExportView from './components/BackupExportView';
import SettingsView from './components/SettingsView';
import { CalendarEntryModal, ExpenseModal, TaskGoalModal } from './components/QuickModals';
import Toast from './components/Toast';
import { getTodayISO } from './data/diaryData';
import { apiRequest, clearToken, getToken } from './utils/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [dbStatus, setDbStatus] = useState('connected');
  const [activeView, setActiveView] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => getTodayISO());

  const [expenses, setExpenses] = useState([]);
  const [items, setItems] = useState([]);
  const [entries, setEntries] = useState([]);
  const [backups, setBackups] = useState([]);
  const [prefs, setPrefs] = useState({ compactInr: false });

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [taskModal, setTaskModal] = useState({ open: false, type: 'task' });
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);

  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, variant = '') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const loadDiaryFromMongo = useCallback(async () => {
    try {
      const data = await apiRequest('/api/diary');
      setExpenses(data.expenses || []);
      setItems(data.items || []);
      setEntries(data.entries || []);
      setBackups(data.backups || []);
      setPrefs(data.prefs || { compactInr: false });
      setDbStatus('connected');
    } catch (err) {
      setDbStatus('disconnected');
      notify(err.message, 'purple');
    }
  }, [notify]);

  // Check existing JWT session on mount
  useEffect(() => {
    const boot = async () => {
      const token = getToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const me = await apiRequest('/api/auth/me');
        setUser(me.user);
        setDbStatus('connected');
      } catch {
        clearToken();
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    };
    boot();
  }, []);

  // Load user's MongoDB collections once signed in
  useEffect(() => {
    if (user) {
      loadDiaryFromMongo();
    } else {
      setExpenses([]);
      setItems([]);
      setEntries([]);
      setBackups([]);
    }
  }, [user, loadDiaryFromMongo]);

  const handleLogin = (loggedUser) => {
    setUser(loggedUser);
    setActiveView('dashboard');
  };

  const handleLogout = () => {
    clearToken();
    setUser(null);
    notify('Diary locked safely. Phir milenge!', 'purple');
  };

  const handleUpdateUser = async (updated) => {
    try {
      const res = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: updated.name, city: updated.city }),
      });
      setUser(res.user);
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleUpdatePrefs = async (nextPrefs) => {
    setPrefs(nextPrefs);
    try {
      await apiRequest('/api/diary/prefs', {
        method: 'PATCH',
        body: JSON.stringify(nextPrefs),
      });
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleJumpToDate = (iso) => {
    setSelectedDate(iso);
    setActiveView('calendar');
  };

  // Expense CRUD (MongoDB)
  const handleAddExpense = async (expense) => {
    try {
      const { id: _temp, ...payload } = expense;
      const res = await apiRequest('/api/expenses', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setExpenses((prev) => [res.expense, ...prev]);
      notify(`Saved to MongoDB: ₹${res.expense.amount} (${res.expense.category})`, 'success');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await apiRequest(`/api/expenses/${id}`, { method: 'DELETE' });
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      notify('Expense deleted from MongoDB.', 'purple');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  // Goals & Tasks CRUD (MongoDB)
  const handleAddItem = async (item) => {
    try {
      const { id: _temp, ...payload } = item;
      const res = await apiRequest('/api/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setItems((prev) => [res.item, ...prev]);
      notify(`${res.item.type === 'goal' ? 'Goal' : 'Task'} saved to MongoDB.`, 'success');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleToggleItem = async (id) => {
    const existing = items.find((i) => i.id === id);
    if (!existing) return;
    const completed = !existing.completed;
    const progress = existing.type === 'goal' ? (completed ? 100 : Math.min(existing.progress, 90)) : completed ? 100 : 0;
    try {
      const res = await apiRequest(`/api/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed, progress }),
      });
      setItems((prev) => prev.map((it) => (it.id === id ? res.item : it)));
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleUpdateGoalProgress = async (id, progress) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, progress, completed: progress >= 100 } : it)));
    try {
      await apiRequest(`/api/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ progress, completed: progress >= 100 }),
      });
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await apiRequest(`/api/items/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((it) => it.id !== id));
      notify('Item deleted from MongoDB.', 'purple');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  // Calendar Entries CRUD (MongoDB)
  const handleAddEntry = async (entry) => {
    try {
      const { id: _temp, ...payload } = entry;
      const res = await apiRequest('/api/entries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setEntries((prev) => [res.entry, ...prev]);
      notify(`${res.entry.kind} saved to MongoDB.`, 'success');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await apiRequest(`/api/entries/${id}`, { method: 'DELETE' });
      setEntries((prev) => prev.filter((e) => e.id !== id));
      notify('Calendar entry deleted from MongoDB.', 'purple');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  // Backup / Restore (MongoDB)
  const handleCreateBackup = async () => {
    const res = await apiRequest('/api/backups', { method: 'POST' });
    setBackups((prev) => [res.backup, ...prev].slice(0, 10));
    return res.backup;
  };

  const handleRestoreBackup = async (snapshot) => {
    const res = await apiRequest(`/api/backups/${snapshot.id}/restore`, { method: 'POST' });
    setExpenses(res.expenses);
    setItems(res.items);
    setEntries(res.entries);
  };

  const handleDeleteBackup = async (id) => {
    await apiRequest(`/api/backups/${id}`, { method: 'DELETE' });
    setBackups((prev) => prev.filter((b) => b.id !== id));
  };

  const handleImportData = async (data) => {
    const res = await apiRequest('/api/diary/import', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setExpenses(res.expenses);
    setItems(res.items);
    setEntries(res.entries);
  };

  const handleResetDemo = async () => {
    try {
      const res = await apiRequest('/api/diary/reset', { method: 'POST' });
      setExpenses(res.expenses);
      setItems(res.items);
      setEntries(res.entries);
      notify('Sample diary data re-seeded in MongoDB.', 'purple');
    } catch (err) {
      notify(err.message, 'purple');
    }
  };

  if (authChecking) {
    return (
      <div className="ambient-bg" style={{ display: 'grid', placeItems: 'center', color: '#a2accb' }}>
        Checking session...
      </div>
    );
  }

  return (
    <>
      <div className="ambient-bg" aria-hidden="true">
        <div className="glow glow-purple-tl" />
        <div className="glow glow-cyan-tr" />
        <div className="glow glow-violet-bl" />
        <div className="glow glow-teal-br" />
        <div className="bg-grid" />
      </div>

      <Toast toasts={toasts} />

      {!user ? (
        <AuthScreen onLogin={handleLogin} notify={notify} />
      ) : (
        <div className="app-frame">
          <Sidebar
            activeView={activeView}
            onNavigate={setActiveView}
            onLogout={handleLogout}
            open={mobileMenuOpen}
            onClose={() => setMobileMenuOpen(false)}
            dbStatus={dbStatus}
          />

          <div className="main-shell">
            <Topbar
              user={user}
              expenses={expenses}
              items={items}
              entries={entries}
              onNavigate={setActiveView}
              onJumpToDate={handleJumpToDate}
              onLogout={handleLogout}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
            />

            <main className="content-area">
              {activeView === 'dashboard' && (
                <DashboardView
                  user={user}
                  expenses={expenses}
                  items={items}
                  entries={entries}
                  compactInr={prefs.compactInr}
                  onNavigate={setActiveView}
                  onOpenExpenseModal={() => setExpenseModalOpen(true)}
                  onOpenTaskModal={(type) => setTaskModal({ open: true, type })}
                  onOpenCalendarModal={() => setCalendarModalOpen(true)}
                  onToggleItem={handleToggleItem}
                  onJumpToDate={handleJumpToDate}
                />
              )}
              {activeView === 'expenses' && (
                <ExpensesView
                  expenses={expenses}
                  onDeleteExpense={handleDeleteExpense}
                  onOpenExpenseModal={() => setExpenseModalOpen(true)}
                  compactInr={prefs.compactInr}
                />
              )}
              {activeView === 'goals' && (
                <GoalsTasksView
                  items={items}
                  onToggleItem={handleToggleItem}
                  onUpdateGoalProgress={handleUpdateGoalProgress}
                  onDeleteItem={handleDeleteItem}
                  onOpenTaskModal={(type) => setTaskModal({ open: true, type })}
                />
              )}
              {activeView === 'calendar' && (
                <CalendarView
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  entries={entries}
                  items={items}
                  expenses={expenses}
                  onAddEntry={handleAddEntry}
                  onDeleteEntry={handleDeleteEntry}
                  onToggleItem={handleToggleItem}
                  compactInr={prefs.compactInr}
                />
              )}
              {activeView === 'backup' && (
                <BackupExportView
                  user={user}
                  expenses={expenses}
                  items={items}
                  entries={entries}
                  onImportData={handleImportData}
                  notify={notify}
                />
              )}
              {activeView === 'settings' && (
                <SettingsView
                  user={user}
                  onUpdateUser={handleUpdateUser}
                  prefs={prefs}
                  onUpdatePrefs={handleUpdatePrefs}
                  onResetDemo={handleResetDemo}
                  notify={notify}
                />
              )}
            </main>
          </div>

          <ExpenseModal
            open={expenseModalOpen}
            onClose={() => setExpenseModalOpen(false)}
            onSave={handleAddExpense}
            defaultDate={activeView === 'calendar' ? selectedDate : getTodayISO()}
          />
          <TaskGoalModal
            open={taskModal.open}
            defaultType={taskModal.type}
            onClose={() => setTaskModal((t) => ({ ...t, open: false }))}
            onSave={handleAddItem}
            defaultDate={activeView === 'calendar' ? selectedDate : getTodayISO()}
          />
          <CalendarEntryModal
            open={calendarModalOpen}
            onClose={() => setCalendarModalOpen(false)}
            onSave={handleAddEntry}
            defaultDate={activeView === 'calendar' ? selectedDate : getTodayISO()}
          />
        </div>
      )}
    </>
  );
}
