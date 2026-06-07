import React from 'react'
import { useApp } from '../../context/AppContext.jsx'

export default function EmptyState({ onNewChat }) {
  const { state } = useApp()
  const { me } = state

  return (
    <div style={S.wrap}>
      <div style={S.inner}>
        <div style={S.icon}>💬</div>
        <div style={S.heading}>Select a conversation</div>
        <div style={S.sub}>
          Choose an existing conversation from the sidebar,<br />
          or start a new one to begin chatting.
        </div>
        {me && (
          <div style={S.features}>
            <div style={S.feature}>
              <span style={S.featureIcon}>🌐</span>
              <div>
                <div style={S.featureTitle}>Real-time Translation</div>
                <div style={S.featureSub}>Messages are automatically translated to your language</div>
              </div>
            </div>
            <div style={S.feature}>
              <span style={S.featureIcon}>📞</span>
              <div>
                <div style={S.featureTitle}>Voice & Video Calls</div>
                <div style={S.featureSub}>Make peer-to-peer calls with live subtitles</div>
              </div>
            </div>
            <div style={S.feature}>
              <span style={S.featureIcon}>🔒</span>
              <div>
                <div style={S.featureTitle}>Private Messaging</div>
                <div style={S.featureSub}>Direct and group chats with media sharing</div>
              </div>
            </div>
          </div>
        )}
        <button
          className="btn btn-brand btn-lg"
          style={{ marginTop: 28 }}
          onClick={onNewChat}
        >
          Start new conversation
        </button>
      </div>
    </div>
  )
}

const S = {
  wrap: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    background: 'var(--bg)',
    padding: 24,
  },
  inner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    maxWidth: 420,
  },
  icon: {
    fontSize: 56,
    marginBottom: 20,
    opacity: 0.5,
  },
  heading: {
    fontSize: 22,
    fontWeight: 700,
    color: 'var(--t1)',
    marginBottom: 10,
  },
  sub: {
    fontSize: 14,
    color: 'var(--t3)',
    lineHeight: 1.7,
    marginBottom: 28,
  },
  features: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    width: '100%',
    textAlign: 'left',
  },
  feature: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 14,
    background: 'var(--bg3)',
    border: '1px solid var(--b1)',
    borderRadius: 10,
    padding: '12px 16px',
  },
  featureIcon: { fontSize: 20, flexShrink: 0, marginTop: 1 },
  featureTitle: { fontSize: 13, fontWeight: 600, color: 'var(--t1)', marginBottom: 2 },
  featureSub: { fontSize: 12, color: 'var(--t3)' },
}