import React, { useMemo, useState } from 'react';
import { formatShortDate } from '../data/diaryData';
import { CheckIcon, PlusIcon, TrashIcon } from './Icons';

export default function GoalsTasksView({
  items,
  onToggleItem,
  onUpdateGoalProgress,
  onDeleteItem,
  onOpenTaskModal,
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [prioFilter, setPrioFilter] = useState('All');

  const completedCount = items.filter((i) => i.completed).length;
  const pendingCount = items.length - completedCount;
  const overallPct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  const visible = useMemo(() => {
    return items
      .filter((i) => {
        if (statusFilter === 'pending' && i.completed) return false;
        if (statusFilter === 'completed' && !i.completed) return false;
        if (statusFilter === 'goals' && i.type !== 'goal') return false;
        if (statusFilter === 'tasks' && i.type !== 'task') return false;
        if (prioFilter !== 'All' && i.priority !== prioFilter) return false;
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate));
  }, [items, statusFilter, prioFilter]);

  return (
    <section className="view-anim">
      <div className="page-head">
        <div>
          <h1 className="page-title">Goals &amp; Tasks</h1>
          <p className="page-subtitle">Manage due dates, priorities, pending vs completed items &amp; live progress</p>
        </div>
        <div className="quick-actions-bar">
          <button type="button" className="btn btn-ghost" onClick={() => onOpenTaskModal('task')}>
            <PlusIcon size={14} /> Add Task
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onOpenTaskModal('goal')}>
            <PlusIcon size={14} /> Add Goal
          </button>
        </div>
      </div>

      {/* Overall Progress Card */}
      <article className="panel-card" style={{ marginBottom: 18 }}>
        <div className="panel-head" style={{ marginBottom: 8 }}>
          <div>
            <h2>Overall Progress</h2>
            <p className="panel-sub">
              {completedCount} completed • {pendingCount} pending • {items.length} total items
            </p>
          </div>
          <strong style={{ fontSize: '1.35rem', color: '#22d3ee', fontFamily: 'var(--font-display)' }}>
            {overallPct}%
          </strong>
        </div>
        <div className="progress-track" style={{ height: 10 }}>
          <div className="progress-fill" style={{ width: `${overallPct}%` }} />
        </div>
      </article>

      <div className="panel-head wrap-gap" style={{ marginBottom: 14 }}>
        <div className="chip-group">
          {[
            { id: 'all', label: `All (${items.length})` },
            { id: 'pending', label: `Pending (${pendingCount})` },
            { id: 'completed', label: `Completed (${completedCount})` },
            { id: 'goals', label: 'Goals Only' },
            { id: 'tasks', label: 'Tasks Only' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-chip ${statusFilter === tab.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select className="pill-select small" value={prioFilter} onChange={(e) => setPrioFilter(e.target.value)}>
          <option value="All">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>
      </div>

      <article className="panel-card">
        <div className="task-list">
          {visible.length === 0 ? (
            <div className="empty-state">No items match your current filter.</div>
          ) : (
            visible.map((item) => (
              <div key={item.id} className={`task-row ${item.completed ? 'done' : ''}`}>
                <button
                  type="button"
                  className={`check-btn ${item.completed ? 'checked' : ''}`}
                  onClick={() => onToggleItem(item.id)}
                  aria-label={item.completed ? 'Reopen item' : 'Mark finished'}
                >
                  <CheckIcon />
                </button>

                <div className="task-main">
                  <div className="task-title-line">
                    <span className="task-title">{item.title}</span>
                    <span className={`type-pill ${item.type === 'goal' ? 'type-goal' : 'type-task'}`}>
                      {item.type === 'goal' ? 'Goal' : 'Task'}
                    </span>
                    <span className={`prio-pill prio-${item.priority.toLowerCase()}`}>{item.priority}</span>
                  </div>

                  {item.note && <p className="task-note">{item.note}</p>}

                  {item.type === 'goal' && (
                    <div className="goal-slider-wrap">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        className="goal-slider"
                        value={item.progress || 0}
                        onChange={(e) => onUpdateGoalProgress(item.id, Number(e.target.value))}
                        aria-label={`Progress for ${item.title}`}
                      />
                      <span className="goal-pct">{item.progress || 0}%</span>
                    </div>
                  )}

                  <div className="task-meta">
                    <span>Due: <strong>{formatShortDate(item.dueDate)}</strong></span>
                    <span>•</span>
                    <span style={{ color: item.completed ? '#34d399' : '#c084fc' }}>
                      {item.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-trash"
                  onClick={() => onDeleteItem(item.id)}
                  title="Delete item"
                  aria-label="Delete item"
                >
                  <TrashIcon />
                </button>
              </div>
            ))
          )}
        </div>
      </article>
    </section>
  );
}
