import React, { useState } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { getInitials, formatTime, getTranslation } from '../../utils/helpers.js'
import { api } from '../../utils/api.js'

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '🙏']

export default function MessageRow({ message, wsRef, addToast }) {
  const { state, dispatch } = useApp()
  const { me, users, translationEnabled } = state
  const [showEmoji, setShowEmoji] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const isMe = message.sender_id === me?.id
  const isSystem = message.type === 'system'
  const sender = users[message.sender_id]

  const translation = translationEnabled && me?.language
    ? getTranslation(message, me.language)
    : null

  const showTranslation = translation && me?.language !== (sender?.language || 'en') && !message.deleted

  function sendReaction(emoji) {
    setShowEmoji(false)
    wsRef.current?.send && wsRef.current.send(JSON.stringify({
      type: 'reaction',
      message_id: message.id,
      emoji,
      room_id: message.room_id,
    }))
  }

  async function deleteMsg() {
    setShowMenu(false)
    try {
      await api.deleteMessage(state.token, message.id)
    } catch (err) {
      addToast(err.message || 'Failed to delete', 'error')
    }
  }

  if (isSystem) {
    return (
      <div style={S.systemRow} className="msg-enter">
        <span style={S.systemText}>{message.content}</span>
      </div>
    )
  }

  const canDelete = isMe || me?.role === 'admin'

  return (
    <div
      style={{ ...S.row, ...(isMe ? S.rowMe : {}) }}
      className="msg-enter"
      onMouseLeave={() => { setShowEmoji(false); setShowMenu(false) }}
    >
      {/* Avatar (other side only) */}
      {!isMe && (
        <div
          className="avatar avatar-sm"
          style={{ background: sender?.avatar_color || 'var(--brand)', color: '#fff', flexShrink: 0, alignSelf: 'flex-end' }}
        >
          {sender?.avatar_url
            ? <img src={sender.avatar_url} alt="" />
            : getInitials(message.sender_name)}
        </div>
      )}

      <div style={{ ...S.msgCol, ...(isMe ? S.msgColMe : {}) }}>
        {/* Sender name */}
        {!isMe && (
          <div style={S.senderName}>{message.sender_name}</div>
        )}

        {/* Bubble */}
        <div style={{ position: 'relative' }}>
          <div style={{ ...S.bubble, ...(isMe ? S.bubbleMe : S.bubbleThem), ...(message.deleted ? S.bubbleDeleted : {}) }}>
            {/* Content */}
            {message.type === 'text' && (
              <span style={S.text}>{message.deleted ? 'This message was deleted.' : message.content}</span>
            )}
            {message.type === 'image' && !message.deleted && (
              <img
                src={message.meta?.url || message.content}
                alt="Image"
                style={S.mediaImg}
                onClick={() => window.open(message.meta?.url || message.content, '_blank')}
              />
            )}
            {message.type === 'video' && !message.deleted && (
              <video src={message.meta?.url || message.content} controls style={S.mediaVideo} />
            )}
            {message.type === 'audio' && !message.deleted && (
              <audio src={message.meta?.url || message.content} controls style={S.mediaAudio} />
            )}

            {/* Timestamp */}
            <div style={S.timeRow}>
              <span style={S.time}>{formatTime(message.created_at)}</span>
              {isMe && <span style={S.tick}>✓✓</span>}
            </div>
          </div>

          {/* Hover actions */}
          {!message.deleted && (
            <div style={{ ...S.actions, ...(isMe ? S.actionsMe : S.actionsThem) }}>
              <button style={S.actionBtn} onClick={() => setShowEmoji(v => !v)} title="React">
                😊
              </button>
              {canDelete && (
                <button style={S.actionBtn} onClick={deleteMsg} title="Delete">
                  🗑️
                </button>
              )}
            </div>
          )}

          {/* Emoji picker */}
          {showEmoji && (
            <div style={{ ...S.emojiPicker, ...(isMe ? S.emojiPickerMe : {}) }}>
              {EMOJIS.map(e => (
                <button key={e} style={S.emojiBtn} onClick={() => sendReaction(e)}>{e}</button>
              ))}
            </div>
          )}
        </div>

        {/* Reactions */}
        {Object.keys(message.reactions || {}).length > 0 && (
          <div style={{ ...S.reactions, ...(isMe ? S.reactionsMe : {}) }}>
            {Object.entries(message.reactions).map(([emoji, users]) => (
              <button
                key={emoji}
                style={S.reactionChip}
                onClick={() => sendReaction(emoji)}
              >
                {emoji} <span style={S.reactionCount}>{users.length}</span>
              </button>
            ))}
          </div>
        )}

        {/* Translation */}
        {showTranslation && (
          <div style={{ ...S.translation, ...(isMe ? S.translationMe : {}) }}>
            🌐 {translation}
          </div>
        )}
      </div>
    </div>
  )
}

const S = {
  row: {
    display: 'flex',
    gap: 8,
    padding: '2px 16px',
    alignItems: 'flex-end',
  },
  rowMe: { flexDirection: 'row-reverse' },
  msgCol: { display: 'flex', flexDirection: 'column', maxWidth: '65%' },
  msgColMe: { alignItems: 'flex-end' },
  senderName: { fontSize: 11, fontWeight: 600, color: 'var(--t3)', marginBottom: 3, marginLeft: 4 },
  bubble: {
    padding: '8px 12px',
    borderRadius: 14,
    position: 'relative',
    wordBreak: 'break-word',
    lineHeight: 1.5,
  },
  bubbleThem: {
    background: 'var(--bg3)',
    border: '1px solid var(--b1)',
    borderBottomLeftRadius: 4,
    color: 'var(--t1)',
  },
  bubbleMe: {
    background: 'var(--brand)',
    borderBottomRightRadius: 4,
    color: '#fff',
  },
  bubbleDeleted: { opacity: 0.5, fontStyle: 'italic' },
  text: { fontSize: 14 },
  mediaImg: { maxWidth: 240, maxHeight: 200, borderRadius: 8, cursor: 'pointer', display: 'block' },
  mediaVideo: { maxWidth: 240, borderRadius: 8, display: 'block' },
  mediaAudio: { width: 220, display: 'block' },
  timeRow: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4 },
  time: { fontSize: 10, opacity: 0.65 },
  tick: { fontSize: 10, opacity: 0.7 },
  actions: {
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'none',
    gap: 2,
    background: 'var(--bg3)',
    border: '1px solid var(--b2)',
    borderRadius: 8,
    padding: '2px',
    boxShadow: 'var(--shadow-sm)',
    zIndex: 10,
  },
  actionsThem: { right: -64 },
  actionsMe: { left: -64 },
  actionBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '3px 5px',
    borderRadius: 5,
    fontSize: 13,
    lineHeight: 1,
  },
  emojiPicker: {
    position: 'absolute',
    bottom: '100%',
    right: 0,
    display: 'flex',
    gap: 3,
    background: 'var(--bg3)',
    border: '1px solid var(--b2)',
    borderRadius: 10,
    padding: '6px 8px',
    boxShadow: 'var(--shadow)',
    zIndex: 20,
    animation: 'fadeIn 0.15s ease',
  },
  emojiPickerMe: { right: 'auto', left: 0 },
  emojiBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 18,
    padding: '2px',
    borderRadius: 5,
    transition: 'transform 0.1s',
  },
  reactions: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4, marginLeft: 4 },
  reactionsMe: { justifyContent: 'flex-end', marginRight: 4 },
  reactionChip: {
    display: 'flex',
    alignItems: 'center',
    gap: 3,
    background: 'var(--bg4)',
    border: '1px solid var(--b2)',
    borderRadius: 10,
    padding: '2px 7px',
    fontSize: 12,
    cursor: 'pointer',
    color: 'var(--t1)',
  },
  reactionCount: { fontSize: 11, color: 'var(--t3)' },
  translation: {
    fontSize: 11,
    color: 'var(--t3)',
    fontStyle: 'italic',
    marginTop: 3,
    marginLeft: 4,
    maxWidth: 280,
  },
  translationMe: { textAlign: 'right', marginRight: 4 },
  systemRow: {
    display: 'flex',
    justifyContent: 'center',
    padding: '8px 16px',
  },
  systemText: {
    fontSize: 12,
    color: 'var(--t3)',
    background: 'var(--bg4)',
    padding: '4px 12px',
    borderRadius: 10,
    textAlign: 'center',
    maxWidth: '70%',
  },
}