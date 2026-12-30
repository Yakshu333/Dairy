import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { getTodayISO, triggerDownload } from '../data/diaryData';
import { UploadIcon } from './Icons';

function buildExpensesSheet(expenses) {
  const rows = expenses.map((e) => ({
    Date: e.date,
    Category: e.category,
    'Amount (INR)': Number(e.amount) || 0,
    Note: e.note || '',
  }));
  const ws = XLSX.utils.json_to_sheet(
    rows.length ? rows : [{ Date: '', Category: '', 'Amount (INR)': 0, Note: 'No expenses yet' }]
  );
  if (rows.length > 0) {
    const totalRowIdx = rows.length + 2;
    XLSX.utils.sheet_add_aoa(
      ws,
      [['', 'TOTAL', { t: 'n', f: `SUM(C2:C${rows.length + 1})` }, '']],
      { origin: `A${totalRowIdx}` }
    );
  }
  ws['!cols'] = [{ wch: 14 }, { wch: 22 }, { wch: 16 }, { wch: 42 }];
  return ws;
}

function buildGoalsSheet(items) {
  const rows = items.map((i) => ({
    Type: i.type === 'goal' ? 'Goal' : 'Task',
    Title: i.title,
    Priority: i.priority,
    'Due Date': i.dueDate,
    Status: i.completed ? 'Completed' : 'Pending',
    'Progress (%)': Number(i.progress ?? 0),
    Note: i.note || '',
  }));
  const ws = XLSX.utils.json_to_sheet(
    rows.length ? rows : [{ Type: '', Title: 'No goals or tasks yet', Priority: '', 'Due Date': '', Status: '', 'Progress (%)': 0, Note: '' }]
  );
  ws['!cols'] = [{ wch: 10 }, { wch: 36 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 36 }];
  return ws;
}

function buildCalendarSheet(entries) {
  const rows = entries.map((e) => ({
    Date: e.date,
    Type: e.kind,
    Title: e.title,
    Note: e.note || '',
  }));
  const ws = XLSX.utils.json_to_sheet(
    rows.length ? rows : [{ Date: '', Type: '', Title: 'No calendar entries yet', Note: '' }]
  );
  ws['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 32 }, { wch: 44 }];
  return ws;
}

function buildSummarySheet(user, expenses, items, entries) {
  const totalSpend = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const completed = items.filter((i) => i.completed).length;
  const rows = [
    ['Dainik Diary — Full Export Summary'],
    ['Generated On', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST'],
    ['Account Name', user.name],
    ['Email', user.email],
    [''],
    ['Metric', 'Value'],
    ['Total Expenses Records', expenses.length],
    ['Total Spending (INR)', totalSpend],
    ['Total Goals & Tasks', items.length],
    ['Completed Items', completed],
    ['Pending Items', items.length - completed],
    ['Total Calendar Entries', entries.length],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 28 }, { wch: 36 }];
  return ws;
}

export default function BackupExportView({
  user,
  expenses,
  items,
  entries,
  onImportData,
  notify,
}) {
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const showFeedback = (type, text) => {
    setBanner({ type, text });
    notify(text, type === 'success' ? 'success' : 'purple');
  };

  const downloadWorkbook = (wb, filename, msg) => {
    XLSX.writeFile(wb, filename);
    showFeedback('success', msg);
  };

  const exportExpensesExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, buildExpensesSheet(expenses), 'Expenses');
      downloadWorkbook(
        wb,
        `DainikDiary_Expenses_${getTodayISO()}.xlsx`,
        `Downloaded Excel sheet with ${expenses.length} expense record(s).`
      );
    } catch (err) {
      showFeedback('error', `Failed to export Expenses Excel: ${err.message}`);
    }
  };

  const exportGoalsExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, buildGoalsSheet(items), 'Goals & Tasks');
      downloadWorkbook(
        wb,
        `DainikDiary_Goals_Tasks_${getTodayISO()}.xlsx`,
        `Downloaded Excel sheet with ${items.length} goal/task item(s).`
      );
    } catch (err) {
      showFeedback('error', `Failed to export Goals Excel: ${err.message}`);
    }
  };

  const exportCalendarExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, buildCalendarSheet(entries), 'Calendar');
      downloadWorkbook(
        wb,
        `DainikDiary_Calendar_${getTodayISO()}.xlsx`,
        `Downloaded Excel sheet with ${entries.length} calendar entr(y/ies).`
      );
    } catch (err) {
      showFeedback('error', `Failed to export Calendar Excel: ${err.message}`);
    }
  };

  const exportFullExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, buildSummarySheet(user, expenses, items, entries), 'Summary');
      XLSX.utils.book_append_sheet(wb, buildExpensesSheet(expenses), 'Expenses');
      XLSX.utils.book_append_sheet(wb, buildGoalsSheet(items), 'Goals & Tasks');
      XLSX.utils.book_append_sheet(wb, buildCalendarSheet(entries), 'Calendar');
      downloadWorkbook(
        wb,
        `DainikDiary_Full_Report_${getTodayISO()}.xlsx`,
        'Full multi-sheet Excel workbook (.xlsx) downloaded successfully.'
      );
    } catch (err) {
      showFeedback('error', `Failed to export Excel workbook: ${err.message}`);
    }
  };

  const exportFullJSON = () => {
    try {
      const payload = {
        app: 'Dainik Diary',
        version: 2,
        owner: user.email,
        exportedAt: new Date().toISOString(),
        data: { expenses, items, entries },
      };
      triggerDownload(`DainikDiary_Backup_${getTodayISO()}.json`, JSON.stringify(payload, null, 2), 'application/json');
      showFeedback('success', 'Full diary JSON backup downloaded successfully.');
    } catch (err) {
      showFeedback('error', `Failed to export JSON backup: ${err.message}`);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      try {
        const parsed = JSON.parse(String(reader.result));
        const data = parsed.data || parsed;
        if (!Array.isArray(data.expenses) || !Array.isArray(data.items) || !Array.isArray(data.entries)) {
          throw new Error('Invalid diary JSON structure. Expected expenses, items, and entries arrays.');
        }
        await onImportData({ expenses: data.expenses, items: data.items, entries: data.entries });
        showFeedback(
          'success',
          `Restored ${data.expenses.length} expenses, ${data.items.length} tasks/goals, and ${data.entries.length} calendar entries to MongoDB.`
        );
      } catch (err) {
        showFeedback('error', `Restore failed: ${err.message}`);
      } finally {
        setBusy(false);
        e.target.value = '';
      }
    };
    reader.onerror = () => showFeedback('error', 'Failed to read the selected file.');
    reader.readAsText(file);
  };

  return (
    <section className="view-anim">
      <div className="page-head">
        <div>
          <h1 className="page-title">Backup &amp; Export</h1>
          <p className="page-subtitle">Download formatted Excel (.xlsx) sheets or back up and restore with JSON</p>
        </div>
      </div>

      {banner && (
        <div className={`status-banner ${banner.type === 'success' ? 'banner-success' : 'banner-error'}`} role="status">
          <span>{banner.type === 'success' ? '✓ ' : '⚠ '}{banner.text}</span>
          <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => setBanner(null)}>
            Dismiss
          </button>
        </div>
      )}

      <div className="settings-grid">
        <article className="panel-card">
          <div className="panel-head">
            <div>
              <h2>Export Excel Sheets (.xlsx)</h2>
              <p className="panel-sub">Formatted Microsoft Excel files with auto-sized columns &amp; totals</p>
            </div>
          </div>
          <div className="export-grid">
            <div className="export-tile">
              <div>
                <strong>Expenses (.xlsx)</strong>
                <small>{expenses.length} records with ₹ amounts &amp; SUM total formula.</small>
              </div>
              <button type="button" className="btn btn-ghost" onClick={exportExpensesExcel}>Export Excel</button>
            </div>
            <div className="export-tile">
              <div>
                <strong>Goals &amp; Tasks (.xlsx)</strong>
                <small>{items.length} items with priorities, due dates &amp; progress.</small>
              </div>
              <button type="button" className="btn btn-ghost" onClick={exportGoalsExcel}>Export Excel</button>
            </div>
            <div className="export-tile">
              <div>
                <strong>Calendar (.xlsx)</strong>
                <small>{entries.length} diary notes, events &amp; reminders.</small>
              </div>
              <button type="button" className="btn btn-ghost" onClick={exportCalendarExcel}>Export Excel</button>
            </div>
            <div className="export-tile" style={{ borderColor: 'rgba(52,211,153,0.45)', background: 'rgba(16,185,129,0.09)' }}>
              <div>
                <strong>Full Workbook (.xlsx)</strong>
                <small>All 4 tabs: Summary, Expenses, Goals &amp; Calendar.</small>
              </div>
              <button type="button" className="btn btn-primary" onClick={exportFullExcel}>Export Full Excel</button>
            </div>
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-head">
            <div>
              <h2>JSON Backup &amp; Restore</h2>
              <p className="panel-sub">Download or upload a portable .json backup to restore MongoDB</p>
            </div>
            <button type="button" className="btn btn-ghost" style={{ padding: '7px 13px', fontSize: '0.8rem' }} onClick={exportFullJSON}>
              Download JSON
            </button>
          </div>

          <div className="file-drop">
            <UploadIcon size={24} />
            <strong>Select a .json backup file</strong>
            <small className="muted">Validates structure before updating your MongoDB collections.</small>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleFileChange} style={{ display: 'none' }} />
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => fileRef.current?.click()} style={{ marginTop: 4 }}>
              Choose JSON File
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
