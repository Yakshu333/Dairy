export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO, offset) {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d + offset);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function getMonthKey(iso) {
  return iso.slice(0, 7); // YYYY-MM
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(dt);
}

export function formatFullDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function isInSameWeek(iso, refISO) {
  const [ry, rm, rd] = refISO.split('-').map(Number);
  const ref = new Date(ry, rm - 1, rd);
  const day = (ref.getDay() + 6) % 7; // Mon = 0
  const mon = new Date(ry, rm - 1, rd - day);
  mon.setHours(0, 0, 0, 0);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  sun.setHours(23, 59, 59, 999);

  const [ty, tm, td] = iso.split('-').map(Number);
  const target = new Date(ty, tm - 1, td);
  return target >= mon && target <= sun;
}

export function getWeekDates(refISO) {
  const [ry, rm, rd] = refISO.split('-').map(Number);
  const ref = new Date(ry, rm - 1, rd);
  const day = (ref.getDay() + 6) % 7;
  const mon = new Date(ry, rm - 1, rd - day);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(mon);
    dt.setDate(mon.getDate() + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(dt);
    return { iso, label };
  });
}

export function getLast7Days(refISO) {
  const [ry, rm, rd] = refISO.split('-').map(Number);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(ry, rm - 1, rd - (6 - i));
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(dt);
    return { iso, label, isToday: i === 6 };
  });
}

export function formatINR(amount, compact = false) {
  const num = Number(amount) || 0;
  if (compact) {
    if (num >= 1e7) return `₹${(num / 1e7).toFixed(2)} Cr`;
    if (num >= 1e5) return `₹${(num / 1e5).toFixed(2)} L`;
    if (num >= 1e3) return `₹${(num / 1e3).toFixed(1)}k`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function getInitials(name = 'AS') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export const EXPENSE_CATEGORIES = [
  { id: 'Food & Chai', color: '#22d3ee', badge: 'FC' },
  { id: 'Groceries', color: '#2dd4bf', badge: 'GR' },
  { id: 'Travel & Metro', color: '#6366f1', badge: 'TR' },
  { id: 'Bills & UPI', color: '#a855f7', badge: 'BL' },
  { id: 'Shopping', color: '#c084fc', badge: 'SH' },
  { id: 'Health', color: '#34d399', badge: 'HL' },
  { id: 'Family & Festivals', color: '#f472b6', badge: 'FF' },
  { id: 'Other', color: '#818cf8', badge: 'OT' },
];

export const CATEGORY_COLOR_MAP = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.id, c.color]));

export function createSeedData() {
  const today = getTodayISO();
  const expenses = [
    { id: 'ex-1', amount: 185, date: today, category: 'Food & Chai', note: 'Masala chai & bun maska with team' },
    { id: 'ex-2', amount: 120, date: today, category: 'Travel & Metro', note: 'Metro smart card top-up' },
    { id: 'ex-3', amount: 1450, date: addDaysISO(today, -1), category: 'Groceries', note: 'D-Mart weekly veggies, dal & paneer' },
    { id: 'ex-4', amount: 799, date: addDaysISO(today, -2), category: 'Bills & UPI', note: 'JioFiber monthly broadband bill' },
    { id: 'ex-5', amount: 640, date: addDaysISO(today, -2), category: 'Food & Chai', note: 'Swiggy dinner — South Indian thali' },
    { id: 'ex-6', amount: 2499, date: addDaysISO(today, -4), category: 'Shopping', note: 'Winter kurta & shawl from Fabindia' },
    { id: 'ex-7', amount: 850, date: addDaysISO(today, -5), category: 'Health', note: 'Gym supplement & vitamin check' },
    { id: 'ex-8', amount: 1950, date: addDaysISO(today, -7), category: 'Family & Festivals', note: 'New Year sweets & gifts for parents' },
    { id: 'ex-9', amount: 420, date: addDaysISO(today, -8), category: 'Travel & Metro', note: 'Auto & cab to airport drop' },
    { id: 'ex-10', amount: 2150, date: addDaysISO(today, -11), category: 'Bills & UPI', note: 'Electricity bill (BESCOM / MSEB)' },
    { id: 'ex-11', amount: 980, date: addDaysISO(today, -13), category: 'Groceries', note: 'Milk, dry fruits & poha essentials' },
    { id: 'ex-12', amount: 540, date: addDaysISO(today, -16), category: 'Food & Chai', note: 'Filter coffee & dosa outing' },
    { id: 'ex-13', amount: 3200, date: addDaysISO(today, -20), category: 'Shopping', note: 'Running shoes upgrade' },
    { id: 'ex-14', amount: 1100, date: addDaysISO(today, -24), category: 'Family & Festivals', note: 'Cousin birthday cake & dinner' },
  ];

  const items = [
    {
      id: 'ti-1',
      type: 'task',
      title: 'Pay monthly SIP & review mutual funds',
      dueDate: today,
      priority: 'High',
      completed: false,
      progress: 0,
      note: 'Check Nifty 50 index allocation before 5 PM IST.',
    },
    {
      id: 'ti-2',
      type: 'task',
      title: 'Call Mom & confirm weekend visit',
      dueDate: today,
      priority: 'Medium',
      completed: false,
      progress: 0,
      note: 'Ask if she needs sweets from Haldiram.',
    },
    {
      id: 'ti-3',
      type: 'task',
      title: 'Morning 5 km walk at colony park',
      dueDate: today,
      priority: 'Low',
      completed: true,
      progress: 100,
      note: 'Completed 6:45 AM brisk walk!',
    },
    {
      id: 'ti-4',
      type: 'goal',
      title: 'Save ₹50,000 Emergency Fund',
      dueDate: addDaysISO(today, 30),
      priority: 'High',
      completed: false,
      progress: 68,
      note: '₹34,000 already set aside in FD / liquid fund.',
    },
    {
      id: 'ti-5',
      type: 'goal',
      title: 'Read 12 books in 2026–27',
      dueDate: addDaysISO(today, 18),
      priority: 'Medium',
      completed: false,
      progress: 75,
      note: 'Currently reading Wings of Fire (Book 9 of 12).',
    },
    {
      id: 'ti-6',
      type: 'goal',
      title: 'Complete 30-day Surya Namaskar streak',
      dueDate: addDaysISO(today, 10),
      priority: 'Medium',
      completed: false,
      progress: 60,
      note: '18 days completed consistently.',
    },
    {
      id: 'ti-7',
      type: 'task',
      title: 'Renew bike PUC & FASTag balance',
      dueDate: addDaysISO(today, 3),
      priority: 'High',
      completed: false,
      progress: 0,
      note: 'Keep ₹500 minimum balance.',
    },
    {
      id: 'ti-8',
      type: 'task',
      title: 'Backup family photos to drive',
      dueDate: addDaysISO(today, -2),
      priority: 'Low',
      completed: true,
      progress: 100,
      note: 'Uploaded Diwali & Goa trip albums.',
    },
  ];

  const entries = [
    {
      id: 'ce-1',
      date: today,
      kind: 'Note',
      title: 'Productive Wednesday Wrap-up',
      note: 'Stuck to my chai budget, completed the morning walk, and planned Q1 financial goals.',
    },
    {
      id: 'ce-2',
      date: addDaysISO(today, 1),
      kind: 'Event',
      title: 'New Year’s Eve Dinner with Friends',
      note: '8:30 PM at Indiranagar / Bandra terrace cafe. Bring board games.',
    },
    {
      id: 'ce-3',
      date: addDaysISO(today, 2),
      kind: 'Reminder',
      title: 'New Year 2027 Reflections',
      note: 'Write down top 3 health, learning, and savings intentions for the year.',
    },
    {
      id: 'ce-4',
      date: addDaysISO(today, 5),
      kind: 'Reminder',
      title: 'Rent & Society Maintenance Due',
      note: 'Transfer via UPI before 5th to avoid late fee.',
    },
    {
      id: 'ce-5',
      date: addDaysISO(today, -3),
      kind: 'Note',
      title: 'Sunday Cricket & Filter Coffee',
      note: 'Great morning match with colony friends; relaxed afternoon reading.',
    },
    {
      id: 'ce-6',
      date: addDaysISO(today, 15),
      kind: 'Event',
      title: 'Makar Sankranti / Pongal Celebration',
      note: 'Family lunch with til-gud sweets and kite flying.',
    },
  ];

  return { expenses, items, entries };
}

export function escapeCSV(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
