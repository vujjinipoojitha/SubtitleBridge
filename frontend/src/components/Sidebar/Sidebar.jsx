import React, { useState } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { getInitials, getRoomName, getRoomAvatar, formatTime } from '../../utils/helpers.js'
import NewChatModal from '../Chat/NewChatModal.jsx'
import SettingsModal from '../UI/SettingsModal.jsx'

function Avatar({ user, size = 'md', showOnline = false }) {
  const initials = getInitials(user?.display_name || user?.username || '?')
  const color = user?.avatar_color || '#e09052'
  const sizeClass = `avatar avatar-${size}`
  return (
    <div className="avatar-wrap">
      <div className={sizeClass} style={{ background: color, color: '#fff' }}>
        {user?.avatar_url
          ? <img src={user.avatar_url} alt={initials} />
          : initials}
      </div>
      {showOnline && user?.online && <span className="online-dot" />}
    </div>
  )
}

function RoomAvatar({ room, myId, users }) {
  const otherUser = getRoomAvatar(room, myId, users)
  if (!room.is_group && otherUser) {
    return <Avatar user={otherUser} size="md" showOnline />
  }
  // Group avatar: colored circle with initials
  const name = getRoomName(room, myId, users)
  const initials = getInitials(name)
  return (
    <div className="avatar avatar-md" style={{ background: 'var(--brand)', color: '#fff' }}>
      {initials}
    </div>
  )
}

export default function Sidebar({ addToast }) {
  const { state, dispatch } = useApp()
  const { me, rooms, users, currentRoom, unread, adminView } = state
  const [search, setSearch] = useState('')
  const [showNewChat, setShowNewChat] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const filtered = rooms.filter(r => {
    const name = getRoomName(r, me?.id, users).toLowerCase()
    return name.includes(search.toLowerCase())
  })

  function selectRoom(room) {
    dispatch({ type: 'SET_CURRENT_ROOM', payload: { room } })
    dispatch({ type: 'SET_ADMIN_VIEW', payload: { value: false } })
    dispatch({ type: 'CLEAR_UNREAD', payload: { roomId: room.id } })
  }

  return (
    <div style={S.sidebar}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.logo}>
          <div style={S.logoMark}>S</div>
          <span style={S.logoText}>SubtitleBridge</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {me?.role === 'admin' && (
            <button
              className={`btn-icon${adminView ? ' active' : ''}`}
              title="Admin Panel"
              onClick={() => dispatch({ type: 'SET_ADMIN_VIEW', payload: { value: !adminView } })}
            >
              🛡️
            </button>
          )}
          <button
            className="btn-icon"
            title="New conversation"
            onClick={() => setShowNewChat(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Search */}
      <div style={S.searchWrap}>
        <svg style={S.searchIcon} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          style={S.searchInput}
          placeholder="Search conversations…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Room list */}
      <div style={S.list}>
        {filtered.length === 0 && (
          <div style={S.empty}>No conversations yet</div>
        )}
        {filtered.map(room => {
          const name = getRoomName(room, me?.id, users)
          const isActive = !adminView && currentRoom?.id === room.id
          const badge = unread[room.id] || 0
          const lastMsg = room.last_message
          return (
            <button
              key={room.id}
              style={{ ...S.roomRow, ...(isActive ? S.roomRowActive : {}) }}
              onClick={() => selectRoom(room)}
            >
              <RoomAvatar room={room} myId={me?.id} users={users} />
              <div style={S.roomInfo}>
                <div style={S.roomTop}>
                  <span style={S.roomName} className="truncate">{name}</span>
                  <span style={S.roomTime}>{formatTime(lastMsg)}</span>
                </div>
                <div style={S.roomBottom}>
                  <span style={S.roomPreview} className="truncate">
                    {room.is_group ? `${room.members?.length || 0} members` : 'Tap to open'}
                  </span>
                  {badge > 0 && (
                    <span style={S.badge}>{badge > 99 ? '99+' : badge}</span>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Footer */}
      <div style={S.footer}>
        {me && (
          <>
            <div style={S.footerAvatar}>
              <Avatar user={me} size="sm" showOnline />
              <div style={S.footerInfo}>
                <div style={S.footerName} className="truncate">{me.display_name}</div>
                <div style={S.footerRole}>
                  <span className={`badge ${me.role === 'admin' ? 'badge-admin' : 'badge-green'}`}>
                    {me.role}
                  </span>
                </div>
              </div>
            </div>
            <button
              className="btn-icon"
              title="Settings"
              onClick={() => setShowSettings(true)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </button>
          </>
        )}
      </div>

      {showNewChat && (
        <NewChatModal onClose={() => setShowNewChat(false)} addToast={addToast} />
      )}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} addToast={addToast} />
      )}
    </div>
  )
}

const S = {
  sidebar: {
    width: 280,
    minWidth: 280,
    background: 'var(--bg2)',
    borderRight: '1px solid var(--b1)',
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 12px 12px',
    borderBottom: '1px solid var(--b1)',
    flexShrink: 0,
  },
  logo: { display: 'flex', alignItems: 'center', gap: 8 },
  logoMark: {
    width: 28, height: 28,
    background: 'var(--brand)',
    borderRadius: 7,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, fontWeight: 800, color: '#fff',
  },
  logoText: { fontSize: 14, fontWeight: 700, color: 'var(--t1)' },
  searchWrap: {
    position: 'relative',
    margin: '10px 10px 6px',
    flexShrink: 0,
  },
  searchIcon: {
    position: 'absolute',
    left: 10, top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--t3)',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    background: 'var(--bg4)',
    border: '1px solid var(--b1)',
    borderRadius: 7,
    padding: '7px 10px 7px 30px',
    fontSize: 13,
    color: 'var(--t1)',
    outline: 'none',
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '4px 6px',
  },
  empty: {
    textAlign: 'center',
    color: 'var(--t3)',
    fontSize: 13,
    padding: '32px 16px',
  },
  roomRow: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 8px',
    borderRadius: 8,
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background 0.1s',
    marginBottom: 1,
  },
  roomRowActive: {
    background: 'var(--brand-a)',
    outline: '1px solid var(--brand-ab)',
  },
  roomInfo: { flex: 1, minWidth: 0 },
  roomTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  roomName: { fontSize: 13, fontWeight: 600, color: 'var(--t1)', maxWidth: 140 },
  roomTime: { fontSize: 11, color: 'var(--t3)', flexShrink: 0, marginLeft: 4 },
  roomBottom: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  roomPreview: { fontSize: 12, color: 'var(--t3)', maxWidth: 140 },
  badge: {
    background: 'var(--brand)',
    color: '#fff',
    fontSize: 10,
    fontWeight: 700,
    borderRadius: 10,
    padding: '1px 6px',
    flexShrink: 0,
    minWidth: 18,
    textAlign: 'center',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 10px',
    borderTop: '1px solid var(--b1)',
    flexShrink: 0,
  },
  footerAvatar: { display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 },
  footerInfo: { minWidth: 0, flex: 1 },
  footerName: { fontSize: 13, fontWeight: 600, color: 'var(--t1)' },
  footerRole: { marginTop: 2 },
}