import React, { useState } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'
import { getInitials, LANGUAGES } from '../../utils/helpers.js'

export default function SettingsModal({ onClose, addToast }) {
  const { state, dispatch } = useApp()
  const { me, token, translationEnabled } = state

  const [form, setForm] = useState({
    display_name: me?.display_name || '',
    bio: me?.bio || '',
    language: me?.language || 'en',
  })
  const [saving, setSaving] = useState(false)
  const [avatarLoading, setAvatarLoading] = useState(false)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function save() {
    setSaving(true)
    try {
      const updated = await api.updateMe(token, form)
      dispatch({ type: 'UPDATE_USER', payload: { user: updated } })
      addToast('Settings saved!', 'success')
      onClose()
    } catch (err) {
      addToast(err.message || 'Failed to save', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function uploadAvatar() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/jpeg,image/png,image/webp'
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return
      setAvatarLoading(true)
      try {
        const form = new FormData()
        form.append('file', file)
        const data = await api.uploadAvatar(token, form)
        dispatch({ type: 'UPDATE_USER', payload: { user: data.user } })
        addToast('Avatar updated!', 'success')
      } catch (err) {
        addToast(err.message || 'Upload failed', 'error')
      } finally {
        setAvatarLoading(false)
      }
    }
    input.click()
  }

  async function signOut() {
    try {
      await api.logout(token)
    } catch {}
    dispatch({ type: 'LOGOUT' })
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 440 }}>
        <div className="modal-header">
          <span className="modal-title">⚙️ Settings</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        {/* Avatar section */}
        <div style={S.avatarSection}>
          <div style={S.avatarWrap}>
            <div
              className="avatar avatar-xl"
              style={{ background: me?.avatar_color || 'var(--brand)', color: '#fff', cursor: 'pointer' }}
              onClick={uploadAvatar}
            >
              {me?.avatar_url
                ? <img src={me.avatar_url} alt="" />
                : getInitials(me?.display_name || '?')}
            </div>
            <button style={S.avatarEditBtn} onClick={uploadAvatar} disabled={avatarLoading}>
              {avatarLoading ? '…' : '📷'}
            </button>
          </div>
          <div style={S.avatarInfo}>
            <div style={S.avatarName}>{me?.display_name}</div>
            <div style={S.avatarSub}>@{me?.username}</div>
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: 6 }}
              onClick={uploadAvatar}
              disabled={avatarLoading}
            >
              {avatarLoading ? 'Uploading…' : 'Change photo'}
            </button>
          </div>
        </div>

        <div style={S.divider} />

        {/* Form fields */}
        <div style={S.fields}>
          <div style={S.field}>
            <label style={S.label}>Display Name</label>
            <input
              className="input"
              value={form.display_name}
              onChange={set('display_name')}
              placeholder="Your display name"
            />
          </div>

          <div style={S.field}>
            <label style={S.label}>Bio</label>
            <textarea
              className="input"
              value={form.bio}
              onChange={set('bio')}
              placeholder="Tell others about yourself…"
              rows={3}
              style={{ resize: 'none', lineHeight: 1.5 }}
            />
          </div>

          <div style={S.field}>
            <label style={S.label}>Primary Language</label>
            <select className="select" value={form.language} onChange={set('language')}>
              {LANGUAGES.map(l => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <div style={S.hint}>Messages will be translated into this language</div>
          </div>
        </div>

        <div style={S.divider} />

        {/* Toggles */}
        <div style={S.toggleSection}>
          <div style={S.toggleRow}>
            <div>
              <div style={S.toggleLabel}>Translations</div>
              <div style={S.toggleSub}>Show translated text below messages</div>
            </div>
            <button
              style={{ ...S.toggle, ...(translationEnabled ? S.toggleOn : {}) }}
              onClick={() => dispatch({ type: 'TOGGLE_TRANSLATION' })}
            >
              <div style={{ ...S.toggleThumb, ...(translationEnabled ? S.toggleThumbOn : {}) }} />
            </button>
          </div>
        </div>

        <div style={S.divider} />

        {/* Footer actions */}
        <div style={S.footer}>
          <button className="btn btn-danger" onClick={signOut}>
            Sign Out
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button
              className="btn btn-brand"
              onClick={save}
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const S = {
  avatarSection: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
  },
  avatarWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatarEditBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: '50%',
    background: 'var(--bg4)',
    border: '2px solid var(--bg3)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
  },
  avatarInfo: { flex: 1, minWidth: 0 },
  avatarName: { fontSize: 16, fontWeight: 700, color: 'var(--t1)' },
  avatarSub: { fontSize: 12, color: 'var(--t3)' },
  divider: {
    height: 1,
    background: 'var(--b1)',
    margin: '16px 0',
  },
  fields: {
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: 500,
    color: 'var(--t3)',
  },
  hint: {
    fontSize: 11,
    color: 'var(--t4)',
    marginTop: 3,
  },
  toggleSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  toggleRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--t1)',
    marginBottom: 2,
  },
  toggleSub: {
    fontSize: 12,
    color: 'var(--t3)',
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    background: 'var(--bg5)',
    border: '1px solid var(--b2)',
    cursor: 'pointer',
    position: 'relative',
    flexShrink: 0,
    transition: 'background 0.2s',
  },
  toggleOn: {
    background: 'var(--brand)',
    borderColor: 'var(--brand)',
  },
  toggleThumb: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: 18,
    height: 18,
    borderRadius: '50%',
    background: '#fff',
    transition: 'left 0.2s',
    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
  },
  toggleThumbOn: {
    left: 22,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
}