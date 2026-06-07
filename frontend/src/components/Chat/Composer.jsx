import React, { useState, useRef, useEffect } from 'react'
import { useApp } from '../../context/AppContext.jsx'
import { api } from '../../utils/api.js'

export default function Composer({ wsRef, addToast }) {
  const { state } = useApp()
  const { token, currentRoom } = state
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const inputRef = useRef(null)
  const mediaRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const typingTimer = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [currentRoom?.id])

  function sendTyping() {
    if (!currentRoom) return
    wsRef.current?.send && wsRef.current.send(JSON.stringify({
      type: 'typing',
      room_id: currentRoom.id,
    }))
  }

  function handleInput(e) {
    setText(e.target.value)
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(sendTyping, 300)
  }

  async function send() {
    const content = text.trim()
    if (!content || !currentRoom) return
    setText('')
    setSending(true)
    try {
      await api.sendMessage(token, { room_id: currentRoom.id, content, msg_type: 'text' })
    } catch (err) {
      addToast(err.message || 'Failed to send', 'error')
      setText(content)
    } finally {
      setSending(false)
    }
  }

  function onKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  async function pickFile(accept, type) {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = async () => {
      const file = input.files[0]
      if (!file || !currentRoom) return
      const form = new FormData()
      form.append('room_id', currentRoom.id)
      form.append('file', file)
      try {
        await api.uploadMessage(token, form)
        addToast('File sent!', 'success')
      } catch (err) {
        addToast(err.message || 'Upload failed', 'error')
      }
    }
    input.click()
  }

  async function toggleRecord() {
    if (recording) {
      // Stop
      mediaRef.current?.stop()
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mr = new MediaRecorder(stream)
        chunksRef.current = []
        mr.ondataavailable = e => chunksRef.current.push(e.data)
        mr.onstop = async () => {
          stream.getTracks().forEach(t => t.stop())
          clearInterval(timerRef.current)
          setRecordSeconds(0)
          setRecording(false)
          if (chunksRef.current.length === 0) return
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
          const file = new File([blob], 'voice.webm', { type: 'audio/webm' })
          const form = new FormData()
          form.append('room_id', currentRoom.id)
          form.append('file', file)
          try {
            await api.uploadMessage(token, form)
          } catch (err) {
            addToast('Failed to send voice message', 'error')
          }
        }
        mr.start()
        mediaRef.current = mr
        setRecording(true)
        setRecordSeconds(0)
        timerRef.current = setInterval(() => setRecordSeconds(s => s + 1), 1000)
      } catch {
        addToast('Microphone access denied', 'error')
      }
    }
  }

  const fmtSec = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div style={S.composer}>
      {recording && (
        <div style={S.recordingBar}>
          <div style={S.waveWrap}>
            {[0, 0.15, 0.3, 0.15, 0.45, 0.2, 0.35].map((delay, i) => (
              <div key={i} style={{ ...S.waveBar, animationDelay: `${delay}s` }} />
            ))}
          </div>
          <span style={S.recordTime}>{fmtSec(recordSeconds)}</span>
          <span style={S.recordLabel}>Recording…</span>
        </div>
      )}

      <div style={S.row}>
        {/* Attach image */}
        <button
          className="btn-icon"
          title="Send image"
          onClick={() => pickFile('image/*', 'image')}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
        </button>

        {/* Attach video */}
        <button
          className="btn-icon"
          title="Send video"
          onClick={() => pickFile('video/*', 'video')}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>
          </svg>
        </button>

        {/* Text input */}
        <textarea
          ref={inputRef}
          style={S.input}
          placeholder="Type a message…"
          value={text}
          onChange={handleInput}
          onKeyDown={onKey}
          rows={1}
          disabled={recording}
        />

        {/* Voice record */}
        <button
          className="btn-icon"
          style={recording ? S.recordingBtn : {}}
          title={recording ? 'Stop recording' : 'Voice message'}
          onClick={toggleRecord}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill={recording ? 'var(--red)' : 'none'} stroke={recording ? 'var(--red)' : 'currentColor'} strokeWidth="2">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        </button>

        {/* Send */}
        <button
          className="btn btn-brand"
          style={S.sendBtn}
          onClick={send}
          disabled={!text.trim() || sending || recording}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

const S = {
  composer: {
    padding: '10px 14px 14px',
    borderTop: '1px solid var(--b1)',
    background: 'var(--bg2)',
    flexShrink: 0,
  },
  recordingBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 12px',
    background: 'rgba(248,113,113,0.08)',
    border: '1px solid rgba(248,113,113,0.2)',
    borderRadius: 8,
    marginBottom: 8,
  },
  waveWrap: { display: 'flex', alignItems: 'center', gap: 2 },
  waveBar: {
    width: 3,
    height: 16,
    background: 'var(--red)',
    borderRadius: 2,
    animation: 'waveBar 0.8s ease-in-out infinite',
    transformOrigin: 'center',
  },
  recordTime: { fontSize: 13, fontWeight: 600, color: 'var(--red)' },
  recordLabel: { fontSize: 12, color: 'var(--t3)' },
  row: { display: 'flex', alignItems: 'flex-end', gap: 6 },
  input: {
    flex: 1,
    background: 'var(--bg4)',
    border: '1px solid var(--b1)',
    borderRadius: 10,
    padding: '9px 12px',
    fontSize: 14,
    color: 'var(--t1)',
    resize: 'none',
    minHeight: 40,
    maxHeight: 120,
    lineHeight: 1.5,
    outline: 'none',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s',
    overflowY: 'auto',
  },
  sendBtn: { padding: '9px 12px', borderRadius: 10, flexShrink: 0 },
  recordingBtn: {
    animation: 'pulse 1.5s ease infinite',
  },
}