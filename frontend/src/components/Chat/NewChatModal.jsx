import React, { useState } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'
import { getInitials } from '../../utils/helpers.js'

export default function NewChatModal({ onClose, addToast }) {
  const { state, dispatch } = useApp()
  const { token, users, me } = state
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [groupName, setGroupName] = useState('')
  const [loading, setLoading] = useState(false)

  const allUsers = Object.values(users)
  const filtered = allUsers.filter(u =>
    u.id !== me?.id &&
    (u.display_name.toLowerCase().includes(search.toLowerCase()) ||
     u.username.toLowerCase().includes(search.toLowerCase()))
  )

  function toggle(uid) {
    setSelected(s => s.includes(uid) ? s.filter(x => x !== uid) : [...s, uid])
  }

  async function create() {
    if (selected.length === 0) return
    setLoading(true)
    try {
      const isGroup = selected.length > 1
      const room = await api.createRoom(token, {
        members: selected,
        is_group: isGroup,
        name: isGroup ? groupName.trim() || selected.map(id => users[id]?.display_name).join(', ') : '',
      })
      dispatch({ type: 'ADD_ROOM', payload: { room } })
      dispatch({ type: 'SET_CURRENT_ROOM', payload: { room } })
      dispatch({ type: 'SET_ADMIN_VIEW', payload: { value: false } })
      onClose()
    } catch (err) {
      addToast(err.message || 'Failed to create chat', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 400 }}>
        <div className="modal-header">
          <span className="modal-title">New Conversation</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <input
          className="input"
          placeholder="Search users…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          autoFocus
          style={{ marginBottom: 12 }}
        />

        {selected.length > 1 && (
          <input
            className="input"
            placeholder="Group name (optional)"
            value={groupName}
            onChange={e => setGroupName(e.target.value)}
            style={{ marginBottom: 12 }}
          />
        )}

        <div style={S.userList}>
          {filtered.length === 0 && (
            <div style={S.emptyText}>No users found</div>
          )}
          {filtered.map(u => {
            const isSelected = selected.includes(u.id)
            return (
              <button
                key={u.id}
                style={{ ...S.userRow, ...(isSelected ? S.userRowSelected : {}) }}
                onClick={() => toggle(u.id)}
              >
                <div style={S.checkbox}>
                  {isSelected && <span style={S.check}>✓</span>}
                </div>
                <div
                  className="avatar avatar-sm"
                  style={{ background: u.avatar_color || 'var(--brand)', color: '#fff', flexShrink: 0 }}
                >
                  {u.avatar_url
                    ? <img src={u.avatar_url} alt="" />
                    : getInitials(u.display_name)}
                </div>
                <div style={S.userInfo}>
                  <div style={S.userName}>{u.display_name}</div>
                  <div style={S.userSub}>@{u.username} · {u.language?.toUpperCase()}</div>
                </div>
                {u.online && <span style={S.onlineDot} />}
              </button>
            )
          })}
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-brand"
            onClick={create}
            disabled={selected.length === 0 || loading}
          >
            {loading ? 'Creating…' : selected.length > 1 ? 'Create Group' : 'Start Chat'}
          </button>
        </div>
      </div>
    </div>
  )
}

const S = {
  userList: {
    maxHeight: 300,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  emptyText: {
    textAlign: 'center',
    color: 'var(--t3)',
    fontSize: 13,
    padding: '24px 0',
  },
  userRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 10px',
    borderRadius: 8,
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background 0.1s',
    width: '100%',
  },
  userRowSelected: { background: 'var(--brand-a)' },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    border: '1.5px solid var(--b3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    background: 'var(--bg4)',
  },
  check: { fontSize: 11, color: 'var(--brand)', fontWeight: 700 },
  userInfo: { flex: 1, minWidth: 0 },
  userName: { fontSize: 13, fontWeight: 600, color: 'var(--t1)' },
  userSub: { fontSize: 11, color: 'var(--t3)' },
  onlineDot: {
    width: 8, height: 8,
    background: 'var(--green)',
    borderRadius: '50%',
    flexShrink: 0,
  },
}