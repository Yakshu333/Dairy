import express from 'express';
import User from '../models/User.js';
import Expense from '../models/Expense.js';
import Item from '../models/Item.js';
import CalendarEntry from '../models/CalendarEntry.js';
import Backup from '../models/Backup.js';
import { requireAuth } from '../middleware/auth.js';
import { seedDiaryForUser } from '../seed.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/diary - load everything for signed-in user
router.get('/diary', async (req, res) => {
  try {
    const [user, expenses, items, entries, backups] = await Promise.all([
      User.findById(req.userId),
      Expense.find({ userId: req.userId }).sort({ date: -1, createdAt: -1 }),
      Item.find({ userId: req.userId }).sort({ dueDate: 1, createdAt: -1 }),
      CalendarEntry.find({ userId: req.userId }).sort({ date: 1, createdAt: -1 }),
      Backup.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(10),
    ]);
    res.json({
      expenses,
      items,
      entries,
      backups,
      prefs: user?.prefs || { compactInr: false },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Expenses CRUD
router.post('/expenses', async (req, res) => {
  try {
    const { amount, date, category, note } = req.body;
    const expense = await Expense.create({
      userId: req.userId,
      amount: Number(amount),
      date,
      category,
      note: note || '',
    });
    res.status(201).json({ expense });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/expenses/:id', async (req, res) => {
  try {
    await Expense.deleteOne({ _id: req.params.id, userId: req.userId });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Goals & Tasks CRUD
router.post('/items', async (req, res) => {
  try {
    const { type, title, dueDate, priority, completed, progress, note } = req.body;
    const item = await Item.create({
      userId: req.userId,
      type: type || 'task',
      title,
      dueDate,
      priority: priority || 'Medium',
      completed: Boolean(completed),
      progress: Number(progress) || 0,
      note: note || '',
    });
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/items/:id', async (req, res) => {
  try {
    const update = {};
    if (typeof req.body.completed === 'boolean') update.completed = req.body.completed;
    if (typeof req.body.progress === 'number') update.progress = req.body.progress;
    if (typeof req.body.title === 'string') update.title = req.body.title;
    if (typeof req.body.priority === 'string') update.priority = req.body.priority;
    if (typeof req.body.dueDate === 'string') update.dueDate = req.body.dueDate;
    if (typeof req.body.note === 'string') update.note = req.body.note;

    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      update,
      { new: true }
    );
    if (!item) return res.status(404).json({ error: 'Item not found.' });
    res.json({ item });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/items/:id', async (req, res) => {
  try {
    await Item.deleteOne({ _id: req.params.id, userId: req.userId });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Calendar Entries CRUD
router.post('/entries', async (req, res) => {
  try {
    const { date, kind, title, note } = req.body;
    const entry = await CalendarEntry.create({
      userId: req.userId,
      date,
      kind: kind || 'Note',
      title,
      note: note || '',
    });
    res.status(201).json({ entry });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/entries/:id', async (req, res) => {
  try {
    await CalendarEntry.deleteOne({ _id: req.params.id, userId: req.userId });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Backups & Restore
router.post('/backups', async (req, res) => {
  try {
    const [expenses, items, entries] = await Promise.all([
      Expense.find({ userId: req.userId }).lean(),
      Item.find({ userId: req.userId }).lean(),
      CalendarEntry.find({ userId: req.userId }).lean(),
    ]);
    const strip = (arr) => arr.map(({ _id, __v, userId, createdAt, updatedAt, ...rest }) => rest);
    const label = new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
    const backup = await Backup.create({
      userId: req.userId,
      label,
      counts: `${expenses.length} expenses • ${items.length} tasks/goals • ${entries.length} entries`,
      data: {
        expenses: strip(expenses),
        items: strip(items),
        entries: strip(entries),
      },
    });
    res.status(201).json({ backup });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function replaceUserDiary(userId, data) {
  await Promise.all([
    Expense.deleteMany({ userId }),
    Item.deleteMany({ userId }),
    CalendarEntry.deleteMany({ userId }),
  ]);
  const cleanExp = (data.expenses || []).map(({ id, _id, __v, userId: _u, ...r }) => ({ ...r, userId }));
  const cleanItems = (data.items || []).map(({ id, _id, __v, userId: _u, ...r }) => ({ ...r, userId }));
  const cleanEntries = (data.entries || []).map(({ id, _id, __v, userId: _u, ...r }) => ({ ...r, userId }));
  const [expenses, items, entries] = await Promise.all([
    cleanExp.length ? Expense.insertMany(cleanExp) : [],
    cleanItems.length ? Item.insertMany(cleanItems) : [],
    cleanEntries.length ? CalendarEntry.insertMany(cleanEntries) : [],
  ]);
  return { expenses, items, entries };
}

router.post('/backups/:id/restore', async (req, res) => {
  try {
    const backup = await Backup.findOne({ _id: req.params.id, userId: req.userId });
    if (!backup) return res.status(404).json({ error: 'Backup snapshot not found.' });
    const restored = await replaceUserDiary(req.userId, backup.data);
    res.json(restored);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/backups/:id', async (req, res) => {
  try {
    await Backup.deleteOne({ _id: req.params.id, userId: req.userId });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/diary/import', async (req, res) => {
  try {
    const { expenses, items, entries } = req.body;
    if (!Array.isArray(expenses) || !Array.isArray(items) || !Array.isArray(entries)) {
      return res.status(400).json({ error: 'Invalid backup payload.' });
    }
    const restored = await replaceUserDiary(req.userId, { expenses, items, entries });
    res.json(restored);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/diary/reset', async (req, res) => {
  try {
    await Promise.all([
      Expense.deleteMany({ userId: req.userId }),
      Item.deleteMany({ userId: req.userId }),
      CalendarEntry.deleteMany({ userId: req.userId }),
    ]);
    await seedDiaryForUser(req.userId);
    const [expenses, items, entries] = await Promise.all([
      Expense.find({ userId: req.userId }).sort({ date: -1 }),
      Item.find({ userId: req.userId }).sort({ dueDate: 1 }),
      CalendarEntry.find({ userId: req.userId }).sort({ date: 1 }),
    ]);
    res.json({ expenses, items, entries });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/diary/prefs', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { prefs: { compactInr: Boolean(req.body.compactInr) } },
      { new: true }
    );
    res.json({ prefs: user?.prefs || { compactInr: false } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
