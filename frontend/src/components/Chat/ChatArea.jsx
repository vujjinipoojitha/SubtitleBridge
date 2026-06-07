import React, { useEffect, useRef, useState } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'
import { getRoomName, getRoomAvatar, getInitials } from '../../utils/helpers.js'
import MessageRow from './MessageRow.jsx'
import Composer from './Composer.jsx'

export default function ChatArea({ wsRef, onStartCall, addToast }) {
  const { state, dispatch } = useApp()
  const { token, currentRoom, messages, users, me, translationEnabled } = state
  const bottomRef = useRef(null)
  const [typing, setTyping] = useState({}) // uid → timeout id
  const [loadingMsgs, setLoadingMsgs] = useState(false)

  const roomMessages = messages[currentRoom?.id] || []

  // Load messages when room changes
  useEffect(() => {
    if (!currentRoom) return
    setLoadingMsgs(true)
    api.getRoomMessages(token, currentRoom.id, 50)
      .then(msgs => {
        dispatch({ type: 'SET_MESSAGES', payload: { roomId: currentRoom.id, messages: msgs } })
        dispatch({ type: 'CLEAR_UNREAD', payload: { roomId: currentRoom.id } })
      })
      .catch(() => {})
      .finally(() => setLoadingMsgs(false))
  }, [currentRoom?.id]) // eslint-disable-line

  // Auto-scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [roomMessages.length])

  // Listen for typing via custom dispatch wrapper
  useEffect(() => {
    const orig = dispatch
    // typing is handled in useSocket and passed down through a custom hook
  }, [])

  if (!currentRoom) return null

  const roomName = getRoomName(currentRoom, me?.id, users)
  const otherUser = getRoomAvatar(currentRoom, me?.id, users)
  const isGroup = currentRoom.is_group

  // Typing users (not me)
  const typingUsers = Object.keys(typing).map(uid => users[uid]?.display_name).filter(Boolean)

  return (
    <div style={S.area}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          {!isGroup && otherUser ? (
            <div className="avatar-wrap">
              <div
                className="avatar avatar-md"
                style={{ background: otherUser.avatar_color || 'var(--brand)', color: '#fff' }}
              >
                {otherUser.avatar_url
                  ? <img src={otherUser.avatar_url} alt="" />
                  : getInitials(otherUser.display_name)}
              </div>
              {otherUser.online && <span className="online-dot" />}
            </div>
          ) : (
            <div className="avatar avatar-md" style={{ background: 'var(--brand)', color: '#fff' }}>
              {getInitials(roomName)}
            </div>
          )}
          <div>
            <div style={S.headerName}>{roomName}</div>
            <div style={S.headerSub}>
              {isGroup
                ? `${currentRoom.members?.length || 0} members`
                : otherUser?.online ? 'Online' : 'Offline'}
            </div>
          </div>
        </div>

        <div style={S.headerActions}>
          {/* Translation toggle */}
          <button
            className={`btn-icon${translationEnabled ? ' active' : ''}`}
            title={translationEnabled ? 'Hide translations' : 'Show translations'}
            onClick={() => dispatch({ type: 'TOGGLE_TRANSLATION' })}
          >
            🌐
          </button>

          {/* Voice call (DM only) */}
          {!isGroup && otherUser && (
            <button
              className="btn-icon"
              title="Voice call"
              onClick={() => onStartCall('voice', otherUser)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </button>
          )}

          {/* Video call (DM only) */}
          {!isGroup && otherUser && (
            <button
              className="btn-icon"
              title="Video call"
              onClick={() => onStartCall('video', otherUser)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>
              </svg>
            </button>
          )}

          {/* Detail panel toggle */}
          <button
            className={`btn-icon${state.detailOpen ? ' active' : ''}`}
            title="Details"
            onClick={() => dispatch({ type: 'TOGGLE_DETAIL' })}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Admin bar */}
      {me?.role === 'admin' && (
        <div style={S.adminBar}>
          <span style={S.adminLabel}>🛡️ Admin</span>
          <button className="btn btn-ghost btn-sm" onClick={() => {
            const msgs = roomMessages.map(m => `[${m.created_at}] ${m.sender_name}: ${m.content}`).join('\n')
            const blob = new Blob([msgs], { type: 'text/plain' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `chat-export-${currentRoom.id}.txt`
            a.click()
          }}>Export</button>
        </div>
      )}

      {/* Messages */}
      <div style={S.messages}>
        {loadingMsgs && (
          <div style={S.loadingWrap}>
            <div style={S.spinner} />
          </div>
        )}
        {!loadingMsgs && roomMessages.length === 0 && (
          <div style={S.noMsgs}>
            <div style={S.noMsgsIcon}>💬</div>
            <div style={S.noMsgsText}>No messages yet. Say hello!</div>
          </div>
        )}
        {roomMessages.map(msg => (
          <MessageRow key={msg.id} message={msg} wsRef={wsRef} addToast={addToast} />
        ))}
        {typingUsers.length > 0 && (
          <div style={S.typingRow}>
            <div className="typing-dots">
              <span /><span /><span />
            </div>
            <span style={S.typingText}>
              {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing…
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <Composer wsRef={wsRef} addToast={addToast} />
    </div>
  )
}

const S = {
  area: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    overflow: 'hidden',
    background: 'var(--bg)',
    minWidth: 0,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid var(--b1)',
    background: 'var(--bg2)',
    flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  headerName: { fontSize: 15, fontWeight: 600, color: 'var(--t1)' },
  headerSub: { fontSize: 12, color: 'var(--t3)' },
  headerActions: { display: 'flex', alignItems: 'center', gap: 4 },
  adminBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '6px 16px',
    background: 'rgba(167,139,250,0.08)',
    borderBottom: '1px solid rgba(167,139,250,0.15)',
    flexShrink: 0,
  },
  adminLabel: { fontSize: 11, fontWeight: 600, color: 'var(--purple)', flex: 1 },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 0',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  loadingWrap: { display: 'flex', justifyContent: 'center', padding: 40 },
  spinner: {
    width: 24, height: 24,
    border: '2px solid var(--b2)',
    borderTop: '2px solid var(--brand)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  noMsgs: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 8,
  },
  noMsgsIcon: { fontSize: 36, opacity: 0.4 },
  noMsgsText: { fontSize: 14, color: 'var(--t3)' },
  typingRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '4px 24px',
  },
  typingText: { fontSize: 12, color: 'var(--t3)' },
}