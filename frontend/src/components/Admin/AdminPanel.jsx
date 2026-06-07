import React, { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'
import { getInitials, formatTime, getLanguageName } from '../../utils/helpers.js'

export default function AdminPanel({ addToast }) {
  const { state, dispatch } = useApp()
  const { token, adminMonitorFeed } = state
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [tab]) // eslint-disable-line

  async function loadData() {
    setLoading(true)
    try {
      if (tab === 'overview') {
        const s = await api.adminStats(token)
        setStats(s)
      } else if (tab === 'users') {
        const u = await api.adminUsers(token)
        setUsers(u)
      } else if (tab === 'rooms') {
        const r = await api.adminRooms(token)
        setRooms(r)
      }
    } catch (err) {
      addToast(err.message || 'Failed to load', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function updateUser(uid, changes) {
    try {
      const updated = await api.adminUpdateUser(token, uid, changes)
      setUsers(u => u.map(x => x.id === uid ? updated : x))
      addToast('User updated', 'success')
    } catch (err) {
      addToast(err.message || 'Failed to update user', 'error')
    }
  }

  async function deleteRoom(rid) {
    if (!confirm('Delete this room and all its messages?')) return
    try {
      await api.adminDeleteRoom(token, rid)
      setRooms(r => r.filter(x => x.id !== rid))
      addToast('Room deleted', 'success')
    } catch (err) {
      addToast(err.message || 'Failed to delete room', 'error')
    }
  }

  async function startDMWithUser(uid) {
    try {
      const room = await api.createRoom(token, { members: [uid], is_group: false, name: '' })
      dispatch({ type: 'ADD_ROOM', payload: { room } })
      dispatch({ type: 'SET_CURRENT_ROOM', payload: { room } })
      dispatch({ type: 'SET_ADMIN_VIEW', payload: { value: false } })
    } catch (err) {
      addToast(err.message || 'Failed to open chat', 'error')
    }
  }

  return (
    <div style={S.panel}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          <span style={S.shieldIcon}>🛡️</span>
          <div>
            <div style={S.title}>Admin Panel</div>
            <div style={S.sub}>Manage users, rooms, and monitor activity</div>
          </div>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? '…' : '↻ Refresh'}
        </button>
      </div>

      {/* Tabs */}
      <div style={S.tabs}>
        {[
          { id: 'overview', label: '📊 Overview' },
          { id: 'users',    label: '👥 Users' },
          { id: 'rooms',    label: '💬 Rooms' },
          { id: 'monitor',  label: '🔴 Live Monitor' },
        ].map(t => (
          <button
            key={t.id}
            style={{ ...S.tab, ...(tab === t.id ? S.tabActive : {}) }}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'monitor' && adminMonitorFeed.length > 0 && (
              <span style={S.monitorBadge}>{adminMonitorFeed.length}</span>
            )}
          </button>
        ))}
      </div>

      <div style={S.content}>
        {/* ── OVERVIEW ── */}
        {tab === 'overview' && (
          <div style={S.overviewGrid}>
            {stats ? [
              { label: 'Total Users',    value: stats.total_users,    icon: '👥', color: 'var(--blue)' },
              { label: 'Online Now',     value: stats.online_now,     icon: '🟢', color: 'var(--green)' },
              { label: 'Total Rooms',    value: stats.total_rooms,    icon: '💬', color: 'var(--brand)' },
              { label: 'Total Messages', value: stats.total_messages, icon: '📨', color: 'var(--purple)' },
              { label: 'Active Calls',   value: stats.active_calls,   icon: '📞', color: 'var(--yellow)' },
            ].map(card => (
              <div key={card.label} style={S.statCard}>
                <div style={{ ...S.statIcon, color: card.color }}>{card.icon}</div>
                <div style={{ ...S.statValue, color: card.color }}>{card.value ?? '—'}</div>
                <div style={S.statLabel}>{card.label}</div>
              </div>
            )) : (
              <div style={S.loadingText}>Loading stats…</div>
            )}
          </div>
        )}

        {/* ── USERS ── */}
        {tab === 'users' && (
          <div style={S.tableWrap}>
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Language</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={S.userCell}>
                        <div
                          className="avatar avatar-sm"
                          style={{ background: u.avatar_color || 'var(--brand)', color: '#fff' }}
                        >
                          {u.avatar_url
                            ? <img src={u.avatar_url} alt="" />
                            : getInitials(u.display_name)}
                        </div>
                        <div>
                          <div style={S.userName}>{u.display_name}</div>
                          <div style={S.userSub}>@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue">{getLanguageName(u.language)}</span>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-green'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      {u.banned ? (
                        <span className="badge badge-red">Banned</span>
                      ) : u.online ? (
                        <span className="badge badge-green">Online</span>
                      ) : (
                        <span className="badge" style={{ background: 'var(--bg5)', color: 'var(--t3)' }}>Offline</span>
                      )}
                    </td>
                    <td>
                      <div style={S.actionRow}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => startDMWithUser(u.id)}
                          title="Open DM"
                        >
                          Chat
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => updateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' })}
                        >
                          {u.role === 'admin' ? 'Demote' : 'Promote'}
                        </button>
                        <button
                          className={`btn btn-sm ${u.banned ? 'btn-brand' : 'btn-danger'}`}
                          onClick={() => updateUser(u.id, { banned: !u.banned })}
                        >
                          {u.banned ? 'Unban' : 'Ban'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && !loading && (
              <div style={S.emptyTable}>No users found</div>
            )}
          </div>
        )}

        {/* ── ROOMS ── */}
        {tab === 'rooms' && (
          <div style={S.tableWrap}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Members</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map(r => (
                  <tr key={r.id}>
                    <td>
                      <div style={S.roomName}>
                        {r.is_group ? '👥' : '💬'} {r.name || 'Direct Message'}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${r.is_group ? 'badge-blue' : 'badge-green'}`}>
                        {r.is_group ? 'Group' : 'DM'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--t2)' }}>{r.members?.length || 0}</td>
                    <td style={{ color: 'var(--t3)', fontSize: 12 }}>{formatTime(r.created_at)}</td>
                    <td>
                      <div style={S.actionRow}>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => deleteRoom(r.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rooms.length === 0 && !loading && (
              <div style={S.emptyTable}>No rooms found</div>
            )}
          </div>
        )}

        {/* ── LIVE MONITOR ── */}
        {tab === 'monitor' && (
          <div style={S.monitor}>
            <div style={S.monitorHeader}>
              <span style={S.monitorTitle}>
                <span style={S.liveDot} />
                Live Message Feed
              </span>
              <span style={S.monitorCount}>{adminMonitorFeed.length} events</span>
            </div>
            {adminMonitorFeed.length === 0 ? (
              <div style={S.emptyMonitor}>
                <div style={S.emptyIcon}>📡</div>
                <div>Waiting for messages…</div>
              </div>
            ) : (
              <div style={S.feedList}>
                {adminMonitorFeed.map((item, i) => (
                  <div key={i} style={S.feedItem}>
                    <div style={S.feedMeta}>
                      <div
                        className="avatar avatar-xs"
                        style={{ background: item.sender?.avatar_color || 'var(--brand)', color: '#fff' }}
                      >
                        {getInitials(item.sender?.display_name || '?')}
                      </div>
                      <span style={S.feedUser}>{item.sender?.display_name || 'Unknown'}</span>
                      <span style={S.feedRoom}>in {item.room?.name || 'DM'}</span>
                      <span style={S.feedTime}>{formatTime(item.message?.created_at)}</span>
                    </div>
                    <div style={S.feedContent}>
                      {item.message?.type === 'text'
                        ? item.message.content
                        : `[${item.message?.type || 'media'}]`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const S = {
  panel: {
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
    padding: '20px 24px 16px',
    borderBottom: '1px solid var(--b1)',
    background: 'var(--bg2)',
    flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  shieldIcon: { fontSize: 28 },
  title: { fontSize: 18, fontWeight: 700, color: 'var(--t1)' },
  sub: { fontSize: 12, color: 'var(--t3)' },
  tabs: {
    display: 'flex',
    borderBottom: '1px solid var(--b1)',
    background: 'var(--bg2)',
    padding: '0 16px',
    gap: 2,
    flexShrink: 0,
  },
  tab: {
    padding: '10px 14px',
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--t3)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    marginBottom: -1,
    transition: 'color 0.15s',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  tabActive: { color: 'var(--brand)', borderBottomColor: 'var(--brand)' },
  monitorBadge: {
    background: 'var(--red)',
    color: '#fff',
    fontSize: 10,
    fontWeight: 700,
    borderRadius: 8,
    padding: '1px 5px',
    minWidth: 16,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: 24,
  },
  overviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: 16,
  },
  statCard: {
    background: 'var(--bg3)',
    border: '1px solid var(--b1)',
    borderRadius: 12,
    padding: '20px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    textAlign: 'center',
  },
  statIcon: { fontSize: 24 },
  statValue: { fontSize: 32, fontWeight: 800, lineHeight: 1 },
  statLabel: { fontSize: 12, color: 'var(--t3)', fontWeight: 500 },
  loadingText: { color: 'var(--t3)', fontSize: 14, gridColumn: '1/-1', textAlign: 'center', padding: 40 },
  tableWrap: {
    background: 'var(--bg3)',
    border: '1px solid var(--b1)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  emptyTable: {
    textAlign: 'center',
    color: 'var(--t3)',
    fontSize: 14,
    padding: '40px 0',
  },
  userCell: { display: 'flex', alignItems: 'center', gap: 10 },
  userName: { fontSize: 13, fontWeight: 600, color: 'var(--t1)' },
  userSub: { fontSize: 11, color: 'var(--t3)' },
  roomName: { fontSize: 13, color: 'var(--t1)', fontWeight: 500 },
  actionRow: { display: 'flex', gap: 4, flexWrap: 'wrap' },
  monitor: {
    background: 'var(--bg3)',
    border: '1px solid var(--b1)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  monitorHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 16px',
    borderBottom: '1px solid var(--b1)',
  },
  monitorTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--t1)',
  },
  liveDot: {
    width: 8,
    height: 8,
    background: 'var(--red)',
    borderRadius: '50%',
    display: 'inline-block',
    animation: 'pulse 1.5s ease infinite',
  },
  monitorCount: { fontSize: 12, color: 'var(--t3)' },
  emptyMonitor: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
    padding: '48px 0',
    color: 'var(--t3)',
    fontSize: 14,
  },
  emptyIcon: { fontSize: 32, opacity: 0.5 },
  feedList: {
    display: 'flex',
    flexDirection: 'column',
  },
  feedItem: {
    padding: '10px 16px',
    borderBottom: '1px solid var(--b1)',
    animation: 'msgIn 0.2s ease forwards',
  },
  feedMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  feedUser: { fontSize: 12, fontWeight: 600, color: 'var(--t1)' },
  feedRoom: { fontSize: 11, color: 'var(--t3)', flex: 1 },
  feedTime: { fontSize: 11, color: 'var(--t4)' },
  feedContent: {
    fontSize: 13,
    color: 'var(--t2)',
    paddingLeft: 30,
    wordBreak: 'break-word',
  },
}