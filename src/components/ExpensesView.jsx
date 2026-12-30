import React, { useMemo, useState } from 'react';
import {
  CATEGORY_COLOR_MAP,
  EXPENSE_CATEGORIES,
  addDaysISO,
  formatFullDate,
  formatINR,
  getMonthKey,
  getTodayISO,
} from '../data/diaryData';
import { CategoryDonutChart } from './Charts';
import { PlusIcon, TrashIcon } from './Icons';

export default function ExpensesView({ expenses, onDeleteExpense, onOpenExpenseModal, compactInr }) {
  const [period, setPeriod] = useState('month');
  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const today = getTodayISO();
  const currentMonth = getMonthKey(today);

  const periodExpenses = useMemo(() => {
    const weekStart = addDaysISO(today, -6);
    return expenses
      .filter((e) => {
        if (period === 'day') return e.date === today;
        if (period === 'week') return e.date >= weekStart && e.date <= today;
        return getMonthKey(e.date) === currentMonth;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, period, today, currentMonth]);

  const totalAmount = useMemo(() => periodExpenses.reduce((s, e) => s + e.amount, 0), [periodExpenses]);

  const categorySummary = useMemo(() => {
    const map = {};
    periodExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map)
      .map(([label, value]) => ({ label, value, color: CATEGORY_COLOR_MAP[label] || '#818cf8' }))
      .sort((a, b) => b.value - a.value);
  }, [periodExpenses]);

  const topCategory = categorySummary[0];
  const daysDivisor = period === 'day' ? 1 : period === 'week' ? 7 : Number(today.slice(8, 10)) || 1;

  const filteredTable = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodExpenses.filter((e) => {
      const matchCat = catFilter === 'All' || e.category === catFilter;
      const matchQ = !q || (e.note || '').toLowerCase().includes(q) || e.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [periodExpenses, catFilter, search]);

  return (
    <section className="view-anim">
      <div className="page-head">
        <div>
          <h1 className="page-title">Expense Tracking</h1>
          <p className="page-subtitle">Track daily, weekly &amp; monthly spending with category totals in INR (₹)</p>
        </div>
        <div className="quick-actions-bar">
          <div className="segmented">
            {[
              { id: 'day', label: 'Day' },
              { id: 'week', label: 'Week' },
              { id: 'month', label: 'Month' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                className={`seg-btn ${period === p.id ? 'active' : ''}`}
                onClick={() => setPeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={onOpenExpenseModal}>
            <PlusIcon size={15} /> Add Expense
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <article className="kpi-card kpi-purple">
          <span className="kpi-label">Total ({period})</span>
          <strong className="kpi-value" style={{ display: 'block', marginTop: 6 }}>{formatINR(totalAmount, compactInr)}</strong>
          <span className="kpi-meta-text">{period === 'day' ? formatFullDate(today) : period === 'week' ? 'Last 7 days (ending today)' : 'Current month'}</span>
        </article>
        <article className="kpi-card kpi-cyan">
          <span className="kpi-label">Transactions</span>
          <strong className="kpi-value" style={{ display: 'block', marginTop: 6 }}>{periodExpenses.length}</strong>
          <span className="kpi-meta-text">Logged entries</span>
        </article>
        <article className="kpi-card kpi-teal">
          <span className="kpi-label">Daily Average</span>
          <strong className="kpi-value" style={{ display: 'block', marginTop: 6 }}>{formatINR(Math.round(totalAmount / daysDivisor), compactInr)}</strong>
          <span className="kpi-meta-text">Average spend / day</span>
        </article>
        <article className="kpi-card kpi-indigo">
          <span className="kpi-label">Top Category</span>
          <strong className="kpi-value" style={{ display: 'block', marginTop: 6, fontSize: '1.15rem' }}>
            {topCategory ? topCategory.label : '—'}
          </strong>
          <span className="kpi-meta-text">{topCategory ? formatINR(topCategory.value, compactInr) : 'No expenses yet'}</span>
        </article>
      </div>

      <div className="mid-grid">
        <article className="panel-card">
          <div className="panel-head">
            <h2>Category-wise Totals</h2>
            <span className="muted">{categorySummary.length} categories</span>
          </div>
          {categorySummary.length === 0 ? (
            <div className="empty-state">No expenses in this {period}. Click “+ Add Expense” to record one.</div>
          ) : (
            <div className="cat-list">
              {categorySummary.map((cat) => {
                const pct = totalAmount > 0 ? Math.round((cat.value / totalAmount) * 100) : 0;
                return (
                  <div key={cat.label}>
                    <div className="cat-row-head">
                      <span className="cat-label-wrap">
                        <span className="cat-dot" style={{ background: cat.color, boxShadow: `0 0 8px ${cat.color}` }} />
                        <strong>{cat.label}</strong>
                      </span>
                      <span>
                        <strong>{formatINR(cat.value, compactInr)}</strong>{' '}
                        <span className="muted">({pct}%)</span>
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: cat.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="panel-card">
          <div className="panel-head"><h2>Spending Breakdown</h2></div>
          <CategoryDonutChart items={categorySummary} totalAmount={totalAmount} compactInr={compactInr} />
        </article>
      </div>

      <article className="panel-card">
        <div className="panel-head wrap-gap">
          <h2>Expense Ledger ({filteredTable.length})</h2>
          <div className="quick-actions-bar">
            <div className="input-wrap" style={{ height: 36 }}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search note or category..."
                style={{ padding: '7px 12px', fontSize: '0.82rem' }}
              />
            </div>
            <select className="pill-select small" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.id}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note</th>
                <th>Amount</th>
                <th style={{ width: 48 }} />
              </tr>
            </thead>
            <tbody>
              {filteredTable.map((ex) => (
                <tr key={ex.id}>
                  <td>{formatFullDate(ex.date)}</td>
                  <td>
                    <span className="cat-label-wrap">
                      <span className="cat-dot" style={{ background: CATEGORY_COLOR_MAP[ex.category] || '#818cf8' }} />
                      <span>{ex.category}</span>
                    </span>
                  </td>
                  <td style={{ color: '#a2accb', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {ex.note || '—'}
                  </td>
                  <td><strong style={{ color: '#f3f5fc' }}>{formatINR(ex.amount, compactInr)}</strong></td>
                  <td>
                    <button
                      type="button"
                      className="icon-trash"
                      onClick={() => onDeleteExpense(ex.id)}
                      title="Delete expense"
                      aria-label="Delete expense"
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTable.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-state">No expenses match this filter.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
