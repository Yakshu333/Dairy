import React, { useMemo, useState } from 'react';
import { formatFullDate, formatINR, getTodayISO } from '../data/diaryData';
import { INDIAN_STATES, INDIAN_UTS, getHolidaysForDate } from '../data/indianHolidays';
import { CheckIcon, PlusIcon, TrashIcon } from './Icons';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarView({
  selectedDate,
  onSelectDate,
  entries,
  items,
  expenses,
  onAddEntry,
  onDeleteEntry,
  onToggleItem,
  compactInr,
}) {
  const today = getTodayISO();
  const [initY, initM] = selectedDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM - 1);
  const [selectedState, setSelectedState] = useState('ALL_STATES');
  const [showHolidays, setShowHolidays] = useState(true);

  const [newKind, setNewKind] = useState('Note');
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      ),
    [viewYear, viewMonth]
  );

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list = Array.from({ length: startOffset }, (_, i) => ({ empty: true, key: `e-${i}` }));
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      list.push({ empty: false, day: d, iso, key: iso });
    }
    return list;
  }, [viewYear, viewMonth]);

  const goPrev = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };
  const goNext = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };
  const goToday = () => {
    const [y, m] = today.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    onSelectDate(today);
  };

  const dayHolidays = showHolidays ? getHolidaysForDate(selectedDate, selectedState) : [];
  const dayEntries = entries.filter((e) => e.date === selectedDate);
  const dayTasks = items.filter((i) => i.dueDate === selectedDate);
  const dayExpenses = expenses.filter((ex) => ex.date === selectedDate);
  const daySpend = dayExpenses.reduce((s, e) => s + e.amount, 0);

  const monthHolidayCount = useMemo(() => {
    if (!showHolidays) return 0;
    return cells.reduce((sum, c) => (c.empty ? sum : sum + getHolidaysForDate(c.iso, selectedState).length), 0);
  }, [cells, selectedState, showHolidays]);

  const monthHolidaysList = useMemo(() => {
    if (!showHolidays) return [];
    const list = [];
    cells.forEach((c) => {
      if (c.empty) return;
      getHolidaysForDate(c.iso, selectedState).forEach((h) => list.push({ ...h, day: c.day }));
    });
    return list;
  }, [cells, selectedState, showHolidays]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddEntry({
      id: `ce-${Date.now()}`,
      date: selectedDate,
      kind: newKind,
      title: newTitle.trim(),
      note: newNote.trim(),
    });
    setNewTitle('');
    setNewNote('');
  };

  return (
    <section className="view-anim">
      <div className="page-head">
        <div>
          <h1 className="page-title">Calendar</h1>
          <p className="page-subtitle">
            Indian festivals &amp; state holidays (28 States + 8 UTs) • {monthHolidayCount} in {monthTitle}
          </p>
        </div>

        <div className="quick-actions-bar">
          <select
            className="pill-select small"
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            aria-label="Filter holidays by Indian State or Union Territory"
            style={{ maxWidth: 230 }}
          >
            <option value="ALL_STATES">All States &amp; UTs (India)</option>
            <option value="NATIONAL_ONLY">National &amp; Major Only</option>
            <optgroup label="States (28)">
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </optgroup>
            <optgroup label="Union Territories (8)">
              {INDIAN_UTS.map((ut) => (
                <option key={ut} value={ut}>{ut}</option>
              ))}
            </optgroup>
          </select>

          <label className="checkbox-row" style={{ padding: '0 4px', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={showHolidays} onChange={(e) => setShowHolidays(e.target.checked)} />
            <span>Holidays</span>
          </label>

          <button type="button" className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: '0.82rem' }} onClick={goToday}>
            Today
          </button>
        </div>
      </div>

      <div className="calendar-layout">
        <article className="panel-card">
          <div className="panel-head">
            <div className="cal-nav">
              <button type="button" className="icon-btn" onClick={goPrev} aria-label="Previous month">‹</button>
              <span className="cal-month-title">{monthTitle}</span>
              <button type="button" className="icon-btn" onClick={goNext} aria-label="Next month">›</button>
            </div>
            <span className="muted" style={{ fontSize: '0.75rem' }}>
              {selectedState === 'ALL_STATES'
                ? 'Showing all states & UTs'
                : selectedState === 'NATIONAL_ONLY'
                ? 'National holidays only'
                : `Filtered: ${selectedState}`}
            </span>
          </div>

          <div className="cal-weekdays">
            {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
          </div>

          <div className="cal-grid">
            {cells.map((cell) => {
              if (cell.empty) return <div key={cell.key} className="cal-cell empty" />;
              const cellHolidays = showHolidays ? getHolidaysForDate(cell.iso, selectedState) : [];
              const hasHoliday = cellHolidays.length > 0;
              const hasEntry = entries.some((e) => e.date === cell.iso);
              const hasTask = items.some((i) => i.type === 'task' && i.dueDate === cell.iso);
              const hasGoal = items.some((i) => i.type === 'goal' && i.dueDate === cell.iso);
              const hasExp = expenses.some((ex) => ex.date === cell.iso);
              const classes = [
                'cal-cell',
                cell.iso === today ? 'today' : '',
                cell.iso === selectedDate ? 'selected' : '',
                hasHoliday ? 'has-holiday' : '',
              ].join(' ');
              return (
                <button key={cell.key} type="button" className={classes} onClick={() => onSelectDate(cell.iso)}>
                  <div className="cal-cell-top">
                    <span className="cal-day-num">{cell.day}</span>
                    {cellHolidays.length > 1 && <span className="cal-hol-count">+{cellHolidays.length - 1}</span>}
                  </div>

                  {hasHoliday && (
                    <span className={`holiday-pill ${cellHolidays[0].type === 'National' ? 'hol-national' : ''}`} title={cellHolidays.map((h) => h.name).join(', ')}>
                      {cellHolidays[0].name}
                    </span>
                  )}

                  <div className="cal-dots">
                    {hasHoliday && <span className="cal-dot dot-holiday" title="Festival / Holiday" />}
                    {hasEntry && <span className="cal-dot dot-entry" title="Note / Event / Reminder" />}
                    {hasTask && <span className="cal-dot dot-task" title="Task" />}
                    {hasGoal && <span className="cal-dot dot-goal" title="Goal" />}
                    {hasExp && <span className="cal-dot dot-expense" title="Expense" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="cal-legend">
            <span><i className="cal-dot dot-holiday" /> Festival / Holiday</span>
            <span><i className="cal-dot dot-entry" /> Notes / Events</span>
            <span><i className="cal-dot dot-task" /> Tasks</span>
            <span><i className="cal-dot dot-goal" /> Goals</span>
            <span><i className="cal-dot dot-expense" /> Expenses</span>
          </div>

          {showHolidays && monthHolidaysList.length > 0 && (
            <div className="cal-month-festivals">
              <div className="cal-fest-label">Festivals in {monthTitle}</div>
              <div className="cal-fest-scroll">
                {monthHolidaysList.map((h, i) => (
                  <button
                    key={`${h.date}-${h.name}-${i}`}
                    type="button"
                    className={`cal-fest-chip ${selectedDate === h.date ? 'active' : ''}`}
                    onClick={() => onSelectDate(h.date)}
                  >
                    <span className="cal-fest-day">{h.day}</span>
                    <span>{h.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Selected Day Details & Inline Add */}
        <article className="panel-card">
          <div className="panel-head">
            <div>
              <h2>{formatFullDate(selectedDate)}</h2>
              <p className="panel-sub">
                {dayHolidays.length} holiday(s) • {dayEntries.length} note(s) • {dayTasks.length} task/goal(s) • {formatINR(daySpend, compactInr)}
              </p>
            </div>
          </div>

          {/* Festivals & State Holidays */}
          {dayHolidays.length > 0 && (
            <div className="day-section">
              <div className="day-section-title">
                <span style={{ color: '#fb923c' }}>Indian Festivals &amp; Holidays</span>
              </div>
              {dayHolidays.map((hol, idx) => (
                <div key={`${hol.name}-${idx}`} className="holiday-card">
                  <div className="holiday-card-top">
                    <strong>{hol.name}</strong>
                    <span className={`hol-badge ${hol.type === 'National' ? 'hol-nat' : hol.type === 'State Holiday' ? 'hol-state' : 'hol-fest'}`}>
                      {hol.type}
                    </span>
                  </div>
                  <p>{hol.desc}</p>
                  <small className="hol-states">
                    {hol.states.includes('ALL') ? 'Observed across all 28 States & 8 UTs' : hol.states.join(', ')}
                  </small>
                </div>
              ))}
            </div>
          )}

          <div className="day-section">
            <div className="day-section-title"><span>Notes, Events &amp; Reminders</span></div>
            {dayEntries.length === 0 ? (
              <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 8 }}>No entries marked on this date yet.</div>
            ) : (
              dayEntries.map((en) => (
                <div key={en.id} className="entry-card">
                  <div>
                    <span className="type-pill type-goal" style={{ marginBottom: 4, display: 'inline-block' }}>{en.kind}</span>
                    <strong>{en.title}</strong>
                    {en.note && <small>{en.note}</small>}
                  </div>
                  <button type="button" className="icon-trash" onClick={() => onDeleteEntry(en.id)} title="Delete entry">
                    <TrashIcon />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="day-section">
            <div className="day-section-title"><span>Tasks &amp; Goals Due</span></div>
            {dayTasks.length === 0 ? (
              <div className="muted" style={{ fontSize: '0.78rem' }}>No tasks or goals due.</div>
            ) : (
              dayTasks.map((it) => (
                <div key={it.id} className={`task-row ${it.completed ? 'done' : ''}`} style={{ marginBottom: 7, padding: '9px 11px' }}>
                  <button type="button" className={`check-btn ${it.completed ? 'checked' : ''}`} onClick={() => onToggleItem(it.id)}>
                    <CheckIcon />
                  </button>
                  <div className="task-main">
                    <span className="task-title" style={{ fontSize: '0.82rem' }}>{it.title}</span>
                    <div className="task-meta" style={{ marginTop: 3 }}>
                      <span className={`type-pill ${it.type === 'goal' ? 'type-goal' : 'type-task'}`}>
                        {it.type === 'goal' ? `Goal ${it.progress}%` : 'Task'}
                      </span>
                      <span className={`prio-pill prio-${it.priority.toLowerCase()}`}>{it.priority}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {dayExpenses.length > 0 && (
            <div className="day-section">
              <div className="day-section-title">
                <span>Expenses</span>
                <span style={{ color: '#22d3ee' }}>{formatINR(daySpend, compactInr)}</span>
              </div>
              {dayExpenses.map((ex) => (
                <div key={ex.id} className="drawer-row" style={{ padding: '6px 0', fontSize: '0.8rem' }}>
                  <span>{ex.category}{ex.note ? ` — ${ex.note}` : ''}</span>
                  <strong>{formatINR(ex.amount, compactInr)}</strong>
                </div>
              ))}
            </div>
          )}

          {/* Quick Add Entry for Selected Date */}
          <form onSubmit={handleAdd} style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
            <div className="field-row">
              <div className="field">
                <label htmlFor="cal-kind">Add to this date</label>
                <div className="input-wrap">
                  <select id="cal-kind" value={newKind} onChange={(e) => setNewKind(e.target.value)} style={{ padding: '8px 10px' }}>
                    <option value="Note">Note</option>
                    <option value="Event">Event</option>
                    <option value="Reminder">Reminder</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="cal-title">Title</label>
                <div className="input-wrap">
                  <input id="cal-title" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Quick title..." style={{ padding: '8px 10px' }} />
                </div>
              </div>
            </div>
            <div className="input-wrap">
              <textarea
                className="textarea-dark"
                placeholder="Write a diary note, location, or reminder..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block">
              <PlusIcon size={15} /> Save {newKind}
            </button>
          </form>
        </article>
      </div>
    </section>
  );
}
