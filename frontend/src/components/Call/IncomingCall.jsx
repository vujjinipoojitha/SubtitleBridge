import React, { useEffect, useState } from 'react'
import { getInitials } from '../../utils/helpers.js'

export default function IncomingCall({ callData, onAccept, onDecline }) {
  const { call, caller } = callData
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const isVideo = call.call_type === 'video'

  return (
    <div style={S.wrap}>
      <div style={S.card}>
        <div style={S.typeLabel}>{isVideo ? '📹 Incoming Video Call' : '📞 Incoming Voice Call'}</div>

        <div
          className="avatar avatar-lg"
          style={{ background: caller.avatar_color || 'var(--brand)', color: '#fff', margin: '0 auto 12px' }}
        >
          {caller.avatar_url
            ? <img src={caller.avatar_url} alt="" />
            : getInitials(caller.display_name)}
        </div>

        <div style={S.name}>{caller.display_name}</div>
        <div style={S.sub}>@{caller.username} · {seconds}s</div>

        <div style={S.actions}>
          <button style={S.declineBtn} onClick={onDecline}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
          <button style={S.acceptBtn} onClick={onAccept}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

const S = {
  wrap: {
    position: 'fixed',
    bottom: 20,
    right: 20,
    zIndex: 1000,
    animation: 'slideUpRight 0.3s ease forwards',
  },
  card: {
    background: 'var(--bg3)',
    border: '1px solid var(--b2)',
    borderRadius: 18,
    padding: '20px 24px',
    width: 220,
    boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
    textAlign: 'center',
  },
  typeLabel: {
    fontSize: 11,
    color: 'var(--t3)',
    marginBottom: 14,
    fontWeight: 500,
  },
  name: { fontSize: 16, fontWeight: 700, color: 'var(--t1)', marginBottom: 4 },
  sub: { fontSize: 12, color: 'var(--t3)', marginBottom: 18 },
  actions: { display: 'flex', justifyContent: 'center', gap: 16 },
  declineBtn: {
    width: 48, height: 48,
    borderRadius: '50%',
    background: 'var(--red)',
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.15s',
  },
  acceptBtn: {
    width: 48, height: 48,
    borderRadius: '50%',
    background: 'var(--green)',
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.15s',
  },
}