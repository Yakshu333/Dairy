import React, { useEffect, useState } from 'react';
import { EXPENSE_CATEGORIES, getTodayISO } from '../data/diaryData';

export function ExpenseModal({ open, onClose, onSave, defaultDate }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(defaultDate || getTodayISO());
  const [category, setCategory] = useState('Food & Chai');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setDate(defaultDate || getTodayISO());
      setAmount('');
      setNote('');
    }
  }, [open, defaultDate]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) return;
    onSave({
      id: `ex-${Date.now()}`,
      amount: Math.round(num * 100) / 100,
      date,
      category,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Add Expense">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card">
        <div className="modal-head">
          <h3>Add Expense</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="field-row">
            <div className="field">
              <label htmlFor="ex-amount">Amount (₹)</label>
              <div className="input-wrap">
                <input
                  id="ex-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="e.g. 250"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ex-date">Date</label>
              <div className="input-wrap">
                <input id="ex-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="ex-cat">Category</label>
            <div className="input-wrap">
              <select id="ex-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.id}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="ex-note">Note (optional)</label>
            <div className="input-wrap">
              <input
                id="ex-note"
                type="text"
                placeholder="e.g. Masala chai, UPI transfer, D-Mart"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Expense</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TaskGoalModal({ open, onClose, onSave, defaultType = 'task', defaultDate }) {
  const [type, setType] = useState(defaultType);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(defaultDate || getTodayISO());
  const [priority, setPriority] = useState('Medium');
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setType(defaultType);
      setTitle('');
      setDueDate(defaultDate || getTodayISO());
      setPriority('Medium');
      setProgress(0);
      setNote('');
    }
  }, [open, defaultType, defaultDate]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: `ti-${Date.now()}`,
      type,
      title: title.trim(),
      dueDate,
      priority,
      completed: type === 'goal' && Number(progress) >= 100,
      progress: type === 'goal' ? Number(progress) : 0,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Create Goal or Task">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card">
        <div className="modal-head">
          <h3>{type === 'goal' ? 'Create New Goal' : 'Create New Task'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="segmented" style={{ alignSelf: 'flex-start' }}>
            <button type="button" className={`seg-btn ${type === 'task' ? 'active' : ''}`} onClick={() => setType('task')}>
              Task
            </button>
            <button type="button" className={`seg-btn ${type === 'goal' ? 'active' : ''}`} onClick={() => setType('goal')}>
              Goal
            </button>
          </div>

          <div className="field">
            <label htmlFor="tg-title">Title</label>
            <div className="input-wrap">
              <input
                id="tg-title"
                required
                placeholder={type === 'goal' ? 'e.g. Save ₹50,000 this quarter' : 'e.g. Pay electricity bill'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="tg-date">Due Date</label>
              <div className="input-wrap">
                <input id="tg-date" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="tg-prio">Priority</label>
              <div className="input-wrap">
                <select id="tg-prio" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
          </div>

          {type === 'goal' && (
            <div className="field">
              <label htmlFor="tg-prog">Starting Progress: {progress}%</label>
              <input
                id="tg-prog"
                type="range"
                min="0"
                max="100"
                step="5"
                className="goal-slider"
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="tg-note">Note (optional)</label>
            <div className="input-wrap">
              <input id="tg-note" type="text" placeholder="Any extra details..." value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add {type === 'goal' ? 'Goal' : 'Task'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CalendarEntryModal({ open, onClose, onSave, defaultDate }) {
  const [date, setDate] = useState(defaultDate || getTodayISO());
  const [kind, setKind] = useState('Note');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setDate(defaultDate || getTodayISO());
      setKind('Note');
      setTitle('');
      setNote('');
    }
  }, [open, defaultDate]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: `ce-${Date.now()}`,
      date,
      kind,
      title: title.trim(),
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Add Calendar Entry">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card">
        <div className="modal-head">
          <h3>Add Calendar Entry</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="field-row">
            <div className="field">
              <label htmlFor="ce-date">Date</label>
              <div className="input-wrap">
                <input id="ce-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ce-kind">Type</label>
              <div className="input-wrap">
                <select id="ce-kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                  <option value="Note">Diary Note</option>
                  <option value="Event">Event</option>
                  <option value="Reminder">Reminder</option>
                </select>
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="ce-title">Title</label>
            <div className="input-wrap">
              <input
                id="ce-title"
                required
                placeholder="e.g. Family dinner, Dentist visit, Journal reflection"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="ce-note">Details / Journal Note</label>
            <div className="input-wrap">
              <textarea
                id="ce-note"
                className="textarea-dark"
                placeholder="Write your thoughts, location, or reminder details..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Entry</button>
          </div>
        </form>
      </div>
    </div>
  );
}
