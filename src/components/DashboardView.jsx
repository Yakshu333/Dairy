import React, { useMemo, useState } from 'react';
import {
  CATEGORY_COLOR_MAP,
  addDaysISO,
  formatFullDate,
  formatINR,
  formatShortDate,
  getLast7Days,
  getMonthKey,
  getTodayISO,
} from '../data/diaryData';
import { CategoryDonutChart, SparklineArea, SparklineBars, SpendingTrendChart } from './Charts';
import { CheckIcon, PlusIcon } from './Icons';

export default function DashboardView({
  user,
  expenses,
  items,
  entries,
  compactInr,
  onNavigate,
  onOpenExpenseModal,
  onOpenTaskModal,
  onOpenCalendarModal,
  onToggleItem,
  onJumpToDate,
}) {
  const [trendMode, setTrendMode] = useState('week');
  const today = getTodayISO();
  const currentMonth = getMonthKey(today);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => getMonthKey(e.date) === currentMonth),
    [expenses, currentMonth]
  );
  const monthTotal = useMemo(() => monthExpenses.reduce((s, e) => s + e.amount, 0), [monthExpenses]);

  const todayTasks = useMemo(
    () => items.filter((i) => i.type === 'task' && i.dueDate === today),
    [items, today]
  );
  const todayPending = todayTasks.filter((t) => !t.completed).length;

  const activeGoals = useMemo(
    () => items.filter((i) => i.type === 'goal' && !i.completed),
    [items]
  );
  const avgGoalProgress = activeGoals.length
    ? Math.round(activeGoals.reduce((s, g) => s + (g.progress || 0), 0) / activeGoals.length)
    : 0;

  const upcomingDates = useMemo(() => {
    const horizon = addDaysISO(today, 30);
    const list = [
      ...entries
        .filter((e) => e.date >= today && e.date <= horizon)
        .map((e) => ({ id: e.id, date: e.date, title: e.title, kind: e.kind })),
      ...items
        .filter((i) => !i.completed && i.dueDate > today && i.dueDate <= horizon)
        .map((i) => ({ id: i.id, date: i.dueDate, title: i.title, kind: i.type === 'goal' ? 'Goal Due' : 'Task Due' })),
    ];
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [entries, items, today]);

  const categoryTotals = useMemo(() => {
    const map = {};
    monthExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map)
      .map(([label, value]) => ({ label, value, color: CATEGORY_COLOR_MAP[label] || '#818cf8' }))
      .sort((a, b) => b.value - a.value);
  }, [monthExpenses]);

  const trendPoints = useMemo(() => {
    if (trendMode === 'day') {
      const todayList = expenses.filter((e) => e.date === today);
      if (todayList.length === 0) return [{ label: 'Today', fullLabel: formatFullDate(today), value: 0 }];
      let running = 0;
      return todayList.map((e, i) => {
        running += e.amount;
        return { label: `#${i + 1}`, fullLabel: `${e.category} • ${e.note || 'Today'}`, value: running };
      });
    }
    if (trendMode === 'week') {
      return getLast7Days(today).map(({ iso, label, isToday }) => {
        const value = expenses.filter((e) => e.date === iso).reduce((s, e) => s + e.amount, 0);
        return {
          label: isToday ? `${label} (Today)` : label,
          fullLabel: isToday ? `${formatFullDate(iso)} • Today` : formatFullDate(iso),
          value,
        };
      });
    }
    // Month buckets (4 weeks)
    const buckets = [
      { label: 'Wk 1', fullLabel: 'Days 1–7', min: 1, max: 7 },
      { label: 'Wk 2', fullLabel: 'Days 8–14', min: 8, max: 14 },
      { label: 'Wk 3', fullLabel: 'Days 15–21', min: 15, max: 21 },
      { label: 'Wk 4', fullLabel: 'Days 22–31', min: 22, max: 31 },
    ];
    return buckets.map((b) => {
      const value = monthExpenses
        .filter((e) => {
          const day = Number(e.date.slice(8, 10));
          return day >= b.min && day <= b.max;
        })
        .reduce((s, e) => s + e.amount, 0);
      return { label: b.label, fullLabel: b.fullLabel, value };
    });
  }, [trendMode, expenses, monthExpenses, today]);

  const sparkWeekValues = useMemo(
    () => getLast7Days(today).map(({ iso }) => expenses.filter((e) => e.date === iso).reduce((s, e) => s + e.amount, 0)),
    [expenses, today]
  );

  const upcomingCounts = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dt = addDaysISO(today, i);
        return (
          entries.filter((e) => e.date === dt).length +
          items.filter((t) => !t.completed && t.dueDate === dt).length
        );
      }),
    [entries, items, today]
  );

  return (
    <section className="view-anim">
      <div className="page-head">
        <div>
          <h1 className="page-title">Namaste, {user.name.split(' ')[0]}</h1>
          <p className="page-subtitle">{formatFullDate(today)} • Your personal diary overview</p>
        </div>

        <div className="quick-actions-bar">
          <button type="button" className="quick-btn" onClick={onOpenExpenseModal}>
            <PlusIcon size={14} /> Expense
          </button>
          <button type="button" className="quick-btn qb-cyan" onClick={() => onOpenTaskModal('task')}>
            <PlusIcon size={14} /> Task / Goal
          </button>
          <button type="button" className="quick-btn qb-teal" onClick={onOpenCalendarModal}>
            <PlusIcon size={14} /> Calendar Entry
          </button>
        </div>
      </div>

      {/* 4 Glowing KPI Cards */}
      <div className="kpi-grid">
        <article className="kpi-card kpi-purple" style={{ cursor: 'pointer' }} onClick={() => onNavigate('expenses')}>
          <div className="kpi-top">
            <span className="kpi-label">This Month’s Spending</span>
            <span className="card-dots">⋮</span>
          </div>
          <div className="kpi-value-row">
            <strong className="kpi-value">{formatINR(monthTotal, compactInr)}</strong>
            <span className="kpi-delta positive">{monthExpenses.length} txns</span>
          </div>
          <div className="kpi-chart">
            <SparklineArea data={sparkWeekValues} stroke="#d8b4fe" fillTop="rgba(168,85,247,0.48)" idSuffix="dash-sp" />
          </div>
        </article>

        <article className="kpi-card kpi-cyan" style={{ cursor: 'pointer' }} onClick={() => onNavigate('goals')}>
          <div className="kpi-top">
            <span className="kpi-label">Today’s Tasks</span>
            <span className="card-dots">⋮</span>
          </div>
          <div className="kpi-value-row">
            <strong className="kpi-value">{todayPending} pending</strong>
            <span className="kpi-delta positive">{todayTasks.length - todayPending}/{todayTasks.length} done</span>
          </div>
          <div className="kpi-chart">
            <SparklineArea
              data={todayTasks.length ? todayTasks.map((t) => (t.completed ? 10 : 3)) : [0, 0, 0, 0]}
              stroke="#67e8f9"
              fillTop="rgba(34,211,238,0.45)"
              idSuffix="dash-tk"
            />
          </div>
        </article>

        <article className="kpi-card kpi-indigo" style={{ cursor: 'pointer' }} onClick={() => onNavigate('goals')}>
          <div className="kpi-top">
            <span className="kpi-label">Active Goals</span>
            <span className="card-dots">⋮</span>
          </div>
          <div className="kpi-value-row">
            <strong className="kpi-value">{activeGoals.length} active</strong>
            <span className="kpi-delta positive">{avgGoalProgress}% avg</span>
          </div>
          <div className="kpi-chart">
            <SparklineArea
              data={activeGoals.length ? activeGoals.map((g) => Math.max(5, g.progress)) : [0, 0, 0, 0]}
              stroke="#a5b4fc"
              fillTop="rgba(129,140,248,0.45)"
              idSuffix="dash-gl"
            />
          </div>
        </article>

        <article className="kpi-card kpi-teal" style={{ cursor: 'pointer' }} onClick={() => onNavigate('calendar')}>
          <div className="kpi-top">
            <span className="kpi-label">Upcoming Dates</span>
            <span className="card-dots">⋮</span>
          </div>
          <div className="kpi-value-row">
            <strong className="kpi-value">{upcomingDates.length} events</strong>
            <span className="kpi-delta positive">Next 30d</span>
          </div>
          <div className="kpi-chart">
            <SparklineBars data={upcomingCounts} />
          </div>
        </article>
      </div>

      {/* Middle Row: Spending Trend + Category Breakdown */}
      <div className="mid-grid">
        <article className="panel-card">
          <div className="panel-head">
            <h2>Spending Trend</h2>
            <div className="segmented">
              {['day', 'week', 'month'].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`seg-btn ${trendMode === m ? 'active' : ''}`}
                  onClick={() => setTrendMode(m)}
                >
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="chart-box revenue-box">
            <SpendingTrendChart pointsData={trendPoints} compactInr={compactInr} />
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-head">
            <h2>Category Breakdown</h2>
            <button type="button" className="link-btn" onClick={() => onNavigate('expenses')}>View all</button>
          </div>
          <CategoryDonutChart items={categoryTotals} totalAmount={monthTotal} compactInr={compactInr} />
        </article>
      </div>

      {/* Bottom Row: Today's Tasks & Goals + Upcoming Dates */}
      <div className="bot-grid">
        <article className="panel-card">
          <div className="panel-head">
            <div>
              <h2>Today’s Tasks &amp; Active Goals</h2>
              <p className="panel-sub">Click the checkbox to mark tasks finished</p>
            </div>
            <button type="button" className="link-btn" onClick={() => onNavigate('goals')}>Manage</button>
          </div>

          <div className="task-list">
            {todayTasks.length === 0 && activeGoals.length === 0 ? (
              <div className="empty-state">Nothing due today. Add a task or goal above!</div>
            ) : (
              [...todayTasks, ...activeGoals.slice(0, 2)].slice(0, 5).map((item) => (
                <div key={item.id} className={`task-row ${item.completed ? 'done' : ''}`}>
                  <button
                    type="button"
                    className={`check-btn ${item.completed ? 'checked' : ''}`}
                    onClick={() => onToggleItem(item.id)}
                    aria-label={item.completed ? 'Mark pending' : 'Mark finished'}
                  >
                    <CheckIcon />
                  </button>
                  <div className="task-main">
                    <div className="task-title-line">
                      <span className="task-title">{item.title}</span>
                      <span className={`type-pill ${item.type === 'goal' ? 'type-goal' : 'type-task'}`}>
                        {item.type === 'goal' ? `Goal • ${item.progress}%` : 'Task'}
                      </span>
                    </div>
                    {item.type === 'goal' && (
                      <div className="progress-track" style={{ marginTop: 6, height: 5 }}>
                        <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                      </div>
                    )}
                    <div className="task-meta">
                      <span className={`prio-pill prio-${item.priority.toLowerCase()}`}>{item.priority}</span>
                      <span>Due {formatShortDate(item.dueDate)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-head">
            <div>
              <h2>Upcoming Dates &amp; Notes</h2>
              <p className="panel-sub">Select any item to view that date in the calendar</p>
            </div>
            <button type="button" className="link-btn" onClick={() => onNavigate('calendar')}>Calendar</button>
          </div>

          <div className="task-list">
            {upcomingDates.length === 0 ? (
              <div className="empty-state">No upcoming events or reminders yet.</div>
            ) : (
              upcomingDates.slice(0, 5).map((ev) => {
                const parts = formatShortDate(ev.date).split(' ');
                return (
                  <button key={ev.id} type="button" className="upcoming-row" onClick={() => onJumpToDate(ev.date)}>
                    <div className="date-chip">
                      <strong>{parts[0]}</strong>
                      <span>{parts[1]}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.86rem', marginBottom: 2 }}>{ev.title}</strong>
                      <small style={{ color: '#6f7a9e', fontSize: '0.75rem' }}>{ev.kind}</small>
                    </div>
                    <span style={{ color: '#22d3ee', fontSize: '0.76rem', fontWeight: 600 }}>View →</span>
                  </button>
                );
              })
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
