import React, { useState } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'
import { LANGUAGES } from '../../utils/helpers.js'

export default function AuthScreen({ addToast }) {
  const { dispatch } = useApp()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    username: '', display_name: '', password: '', language: 'en',
  })

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      let data
      if (mode === 'login') {
        data = await api.login({ username: form.username, password: form.password })
      } else {
        data = await api.register({
          username: form.username,
          display_name: form.display_name || form.username,
          password: form.password,
          language: form.language,
        })
      }
      dispatch({ type: 'SET_AUTH', payload: { token: data.token, user: data.user } })
      addToast(`Welcome, ${data.user.display_name}!`, 'success')
    } catch (err) {
      addToast(err.message || 'Something went wrong', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={S.page}>
      <div style={S.bg} />
      <div style={S.card}>
        {/* Logo */}
        <div style={S.logo}>
          <div style={S.logoMark}>S</div>
          <div>
            <div style={S.logoName}>SubtitleBridge</div>
            <div style={S.logoSub}>Multilingual real-time communication</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={S.tabs}>
          <button
            style={{ ...S.tab, ...(mode === 'login' ? S.tabActive : {}) }}
            onClick={() => setMode('login')}
          >Sign In</button>
          <button
            style={{ ...S.tab, ...(mode === 'register' ? S.tabActive : {}) }}
            onClick={() => setMode('register')}
          >Create Account</button>
        </div>

        <form onSubmit={submit}>
          <div style={S.fields}>
            <div style={S.field}>
              <label style={S.label}>Username</label>
              <input
                className="input"
                type="text"
                placeholder="e.g. alice"
                value={form.username}
                onChange={set('username')}
                required
                autoFocus
              />
            </div>

            {mode === 'register' && (
              <div style={S.field}>
                <label style={S.label}>Display Name</label>
                <input
                  className="input"
                  type="text"
                  placeholder="Your full name"
                  value={form.display_name}
                  onChange={set('display_name')}
                />
              </div>
            )}

            <div style={S.field}>
              <label style={S.label}>Password</label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={set('password')}
                required
              />
            </div>

            {mode === 'register' && (
              <div style={S.field}>
                <label style={S.label}>Primary Language</label>
                <select className="select" value={form.language} onChange={set('language')}>
                  {LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>{l.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-brand btn-lg w-full"
            disabled={loading}
            style={{ marginTop: 20 }}
          >
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Demo accounts */}
        <div style={S.demo}>
          <div style={S.demoTitle}>Demo accounts</div>
          <div style={S.demoGrid}>
            {[
              { u: 'admin', p: 'admin123', tag: 'Admin', color: '#a78bfa' },
              { u: 'alice', p: 'password123', tag: 'EN', color: '#60a5fa' },
              { u: 'bob', p: 'password123', tag: 'NE', color: '#34d399' },
              { u: 'tenzin', p: 'password123', tag: 'BO', color: '#fbbf24' },
            ].map(acc => (
              <button
                key={acc.u}
                style={S.demoBtn}
                onClick={() => {
                  setForm(f => ({ ...f, username: acc.u, password: acc.p }))
                  setMode('login')
                }}
              >
                <span style={{ ...S.demoTag, background: acc.color + '22', color: acc.color }}>
                  {acc.tag}
                </span>
                {acc.u}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const S = {
  page: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'var(--bg)',
    position: 'relative',
    overflow: 'hidden',
  },
  bg: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(ellipse at 30% 20%, #e0905218 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, #60a5fa10 0%, transparent 50%)',
    pointerEvents: 'none',
  },
  card: {
    background: 'var(--bg3)',
    border: '1px solid var(--b2)',
    borderRadius: 20,
    padding: 36,
    width: 420,
    maxWidth: 'calc(100vw - 32px)',
    boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
    position: 'relative',
    zIndex: 1,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    marginBottom: 28,
  },
  logoMark: {
    width: 44,
    height: 44,
    background: 'var(--brand)',
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 20,
    fontWeight: 800,
    color: '#fff',
    flexShrink: 0,
  },
  logoName: { fontSize: 18, fontWeight: 700, color: 'var(--t1)' },
  logoSub: { fontSize: 12, color: 'var(--t3)', marginTop: 1 },
  tabs: {
    display: 'flex',
    background: 'var(--bg4)',
    borderRadius: 8,
    padding: 3,
    marginBottom: 24,
    gap: 2,
  },
  tab: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--t3)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  tabActive: {
    background: 'var(--bg3)',
    color: 'var(--t1)',
    boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
  },
  fields: { display: 'flex', flexDirection: 'column', gap: 14 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 12, fontWeight: 500, color: 'var(--t3)' },
  demo: {
    marginTop: 24,
    paddingTop: 20,
    borderTop: '1px solid var(--b1)',
  },
  demoTitle: { fontSize: 11, fontWeight: 500, color: 'var(--t4)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em' },
  demoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 },
  demoBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    padding: '7px 10px',
    background: 'var(--bg4)',
    border: '1px solid var(--b1)',
    borderRadius: 7,
    cursor: 'pointer',
    fontSize: 13,
    color: 'var(--t2)',
    transition: 'all 0.15s',
  },
  demoTag: {
    fontSize: 10,
    fontWeight: 700,
    padding: '2px 5px',
    borderRadius: 4,
    lineHeight: 1.4,
  },
}