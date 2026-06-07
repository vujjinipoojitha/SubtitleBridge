import React from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'
import { getInitials, getRoomAvatar, getRoomName, getLanguageName } from '../../utils/helpers.js'

export default function DetailPanel({ onStartCall, addToast }) {
  const { state, dispatch } = useApp()
  const { currentRoom, me, users, token } = state

  if (!currentRoom) return null

  const isGroup = currentRoom.is_group
  const otherUser = !isGroup ? getRoomAvatar(currentRoom, me?.id, users) : null
  const roomName = getRoomName(currentRoom, me?.id, users)

  async function deleteRoom() {
    if (!confirm('Delete this room for everyone?')) return
    try {
      await api.adminDeleteRoom(token, currentRoom.id)
      dispatch({ type: 'REMOVE_ROOM', payload: { roomId: currentRoom.id } })
      dispatch({ type: 'CLOSE_DETAIL' })
      addToast('Room deleted', 'success')
    } catch (err) {
      addToast(err.message || 'Failed to delete room', 'error')
    }
  }

  async function banUser() {
    if (!otherUser) return
    if (!confirm(`Ban ${otherUser.display_name}?`)) return
    try {
      await api.adminUpdateUser(token, otherUser.id, { banned: true })
      addToast(`${otherUser.display_name} has been banned`, 'success')
    } catch (err) {
      addToast(err.message || 'Failed to ban user', 'error')
    }
  }

  return (
    <div style={S.panel}>
      {/* Header */}
      <div style={S.header}>
        <span style={S.headerTitle}>{isGroup ? 'Group Info' : 'User Info'}</span>
        <button
          className="btn-icon"
          onClick={() => dispatch({ type: 'CLOSE_DETAIL' })}
        >
          ✕
        </button>
      </div>

      <div style={S.body}>
        {/* DM: Other user profile */}
        {!isGroup && otherUser && (
          <>
            <div style={S.avatarSection}>
              <div className="avatar-wrap" style={{ justifyContent: 'center' }}>
                <div
                  className="avatar avatar-xl"
                  style={{ background: otherUser.avatar_color || 'var(--brand)', color: '#fff' }}
                >
                  {otherUser.avatar_url
                    ? <img src={otherUser.avatar_url} alt="" />
                    : getInitials(otherUser.display_name)}
                </div>
                {otherUser.online && <span className="online-dot" style={{ width: 12, height: 12, border: '2px solid var(--bg3)' }} />}
              </div>
              <div style={S.avatarName}>{otherUser.display_name}</div>
              <div style={S.avatarUsername}>@{otherUser.username}</div>
              <div style={{ marginTop: 6 }}>
                <span className={`badge ${otherUser.role === 'admin' ? 'badge-admin' : 'badge-green'}`}>
                  {otherUser.role}
                </span>
                {otherUser.online
                  ? <span className="badge badge-green" style={{ marginLeft: 6 }}>Online</span>
                  : <span className="badge" style={{ marginLeft: 6, background: 'var(--bg5)', color: 'var(--t3)' }}>Offline</span>
                }
              </div>
            </div>

            {otherUser.bio && (
              <div style={S.section}>
                <div style={S.sectionTitle}>Bio</div>
                <div style={S.bioText}>{otherUser.bio}</div>
              </div>
            )}

            <div style={S.statsGrid}>
              <div style={S.statBox}>
                <div style={S.statVal}>🌐</div>
                <div style={S.statLbl}>{getLanguageName(otherUser.language)}</div>
              </div>
              <div style={S.statBox}>
                <div style={S.statVal}>{otherUser.online ? '🟢' : '⚫'}</div>
                <div style={S.statLbl}>{otherUser.online ? 'Online' : 'Offline'}</div>
              </div>
            </div>

            <div style={S.section}>
              <div style={S.sectionTitle}>Actions</div>
              <div style={S.actionButtons}>
                <button
                  className="btn btn-ghost w-full"
                  onClick={() => onStartCall('voice', otherUser)}
                >
                  📞 Voice Call
                </button>
                <button
                  className="btn btn-ghost w-full"
                  onClick={() => onStartCall('video', otherUser)}
                >
                  📹 Video Call
                </button>
              </div>
            </div>

            {me?.role === 'admin' && (
              <div style={S.section}>
                <div style={S.sectionTitle}>Admin Actions</div>
                <div style={S.actionButtons}>
                  <button className="btn btn-danger w-full" onClick={banUser}>
                    🚫 Ban User
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Group: Members list */}
        {isGroup && (
          <>
            <div style={S.avatarSection}>
              <div
                className="avatar avatar-xl"
                style={{ background: 'var(--brand)', color: '#fff', margin: '0 auto' }}
              >
                {getInitials(roomName)}
              </div>
              <div style={S.avatarName}>{roomName}</div>
              <div style={S.avatarUsername}>{currentRoom.members?.length || 0} members</div>
            </div>

            <div style={S.section}>
              <div style={S.sectionTitle}>Members</div>
              <div style={S.memberList}>
                {(currentRoom.members || []).map(uid => {
                  const u = users[uid] || (uid === me?.id ? me : null)
                  if (!u) return null
                  return (
                    <div key={uid} style={S.memberRow}>
                      <div className="avatar-wrap">
                        <div
                          className="avatar avatar-sm"
                          style={{ background: u.avatar_color || 'var(--brand)', color: '#fff' }}
                        >
                          {u.avatar_url
                            ? <img src={u.avatar_url} alt="" />
                            : getInitials(u.display_name)}
                        </div>
                        {u.online && <span className="online-dot" />}
                      </div>
                      <div style={S.memberInfo}>
                        <div style={S.memberName}>
                          {u.display_name}
                          {uid === me?.id && <span style={S.youTag}> (You)</span>}
                        </div>
                        <div style={S.memberSub}>@{u.username}</div>
                      </div>
                      {u.role === 'admin' && (
                        <span className="badge badge-admin">Admin</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {me?.role === 'admin' && (
              <div style={S.section}>
                <div style={S.sectionTitle}>Admin Actions</div>
                <button className="btn btn-danger w-full" onClick={deleteRoom}>
                  🗑️ Delete Room
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

const S = {
  panel: {
    width: 300,
    minWidth: 300,
    background: 'var(--bg2)',
    borderLeft: '1px solid var(--b1)',
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    overflow: 'hidden',
    animation: 'fadeIn 0.2s ease',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 16px',
    borderBottom: '1px solid var(--b1)',
    flexShrink: 0,
  },
  headerTitle: { fontSize: 14, fontWeight: 600, color: 'var(--t1)' },
  body: {
    flex: 1,
    overflowY: 'auto',
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  avatarSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    paddingBottom: 16,
    borderBottom: '1px solid var(--b1)',
    gap: 6,
  },
  avatarName: { fontSize: 16, fontWeight: 700, color: 'var(--t1)', marginTop: 8 },
  avatarUsername: { fontSize: 12, color: 'var(--t3)' },
  section: { display: 'flex', flexDirection: 'column', gap: 8 },
  sectionTitle: { fontSize: 11, fontWeight: 600, color: 'var(--t4)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  bioText: { fontSize: 13, color: 'var(--t2)', lineHeight: 1.6 },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
  },
  statBox: {
    background: 'var(--bg3)',
    border: '1px solid var(--b1)',
    borderRadius: 8,
    padding: '10px',
    textAlign: 'center',
  },
  statVal: { fontSize: 18, marginBottom: 4 },
  statLbl: { fontSize: 11, color: 'var(--t3)', fontWeight: 500 },
  actionButtons: { display: 'flex', flexDirection: 'column', gap: 6 },
  memberList: { display: 'flex', flexDirection: 'column', gap: 4 },
  memberRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '6px 8px',
    borderRadius: 7,
    background: 'var(--bg3)',
  },
  memberInfo: { flex: 1, minWidth: 0 },
  memberName: { fontSize: 13, fontWeight: 500, color: 'var(--t1)' },
  memberSub: { fontSize: 11, color: 'var(--t3)' },
  youTag: { color: 'var(--t3)', fontWeight: 400 },
}