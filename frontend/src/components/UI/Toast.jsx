import React from 'react'

export default function Toast({ toasts, removeToast }) {
  if (toasts.length === 0) return null

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`toast toast-${t.type}`}
          onClick={() => removeToast(t.id)}
          style={{ cursor: 'pointer' }}
        >
          {t.type === 'success' && <span>✓</span>}
          {t.type === 'error'   && <span>✕</span>}
          {t.type === 'default' && <span>ℹ</span>}
          <span style={{ flex: 1 }}>{t.message}</span>
        </div>
      ))}
    </div>
  )
}