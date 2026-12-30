import React from 'react';

export default function Toast({ toasts }) {
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.variant ? `toast-${t.variant}` : ''}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
