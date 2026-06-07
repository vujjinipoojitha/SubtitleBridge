import React, { useEffect, useRef, useState } from 'react'
import { getInitials, formatDuration } from '../../utils/helpers.js'
import { api } from '../../utils/api.js'

const STUN = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }

export default function CallOverlay({ callData, token, wsRef, onEnd }) {
  const { call, remoteUser } = callData
  const isVideo = call.call_type === 'video'
  const isCaller = callData.isCaller

  const [muted, setMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [connected, setConnected] = useState(false)

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const timerRef = useRef(null)

  // WebRTC setup
  useEffect(() => {
    setupWebRTC()
    timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => {
      cleanup()
      clearInterval(timerRef.current)
    }
  }, []) // eslint-disable-line

  async function setupWebRTC() {
    try {
      const constraints = isVideo ? { audio: true, video: true } : { audio: true, video: false }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      localStreamRef.current = stream
      if (localVideoRef.current) localVideoRef.current.srcObject = stream

      const pc = new RTCPeerConnection(STUN)
      pcRef.current = pc

      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      pc.ontrack = (e) => {
        if (remoteVideoRef.current && e.streams[0]) {
          remoteVideoRef.current.srcObject = e.streams[0]
          setConnected(true)
        }
      }

      pc.onicecandidate = (e) => {
        if (e.candidate && wsRef.current) {
          wsRef.current.send(JSON.stringify({
            type: 'webrtc_signal',
            target: remoteUser.id,
            call_id: call.id,
            signal: { type: 'candidate', candidate: e.candidate },
          }))
        }
      }

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setConnected(true)
      }

      if (isCaller) {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        wsRef.current?.send(JSON.stringify({
          type: 'webrtc_signal',
          target: remoteUser.id,
          call_id: call.id,
          signal: { type: 'offer', sdp: offer.sdp },
        }))
      }
    } catch (err) {
      console.error('WebRTC error:', err)
    }
  }

  async function handleSignal(signal) {
    const pc = pcRef.current
    if (!pc) return
    try {
      if (signal.type === 'offer') {
        await pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp })
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        wsRef.current?.send(JSON.stringify({
          type: 'webrtc_signal',
          target: remoteUser.id,
          call_id: call.id,
          signal: { type: 'answer', sdp: answer.sdp },
        }))
      } else if (signal.type === 'answer') {
        await pc.setRemoteDescription({ type: 'answer', sdp: signal.sdp })
      } else if (signal.type === 'candidate') {
        await pc.addIceCandidate(signal.candidate)
      }
    } catch (err) {
      console.error('Signal error:', err)
    }
  }

  // Expose signal handler to parent
  useEffect(() => {
    if (callData.signalHandler) {
      callData.signalHandler.current = handleSignal
    }
  }, []) // eslint-disable-line

  function cleanup() {
    localStreamRef.current?.getTracks().forEach(t => t.stop())
    pcRef.current?.close()
  }

  async function endCall() {
    cleanup()
    clearInterval(timerRef.current)
    try {
      await api.endCall(token, call.id)
    } catch {}
    onEnd()
  }

  function toggleMute() {
    const stream = localStreamRef.current
    if (stream) {
      stream.getAudioTracks().forEach(t => { t.enabled = muted })
    }
    setMuted(m => !m)
  }

  function toggleCam() {
    const stream = localStreamRef.current
    if (stream) {
      stream.getVideoTracks().forEach(t => { t.enabled = camOff })
    }
    setCamOff(c => !c)
  }

  return (
    <div style={S.overlay}>
      {/* Remote video / avatar */}
      {isVideo ? (
        <video ref={remoteVideoRef} autoPlay playsInline style={S.remoteVideo} />
      ) : (
        <div style={S.audioBackground}>
          <div
            className="avatar avatar-xl"
            style={{ background: remoteUser?.avatar_color || 'var(--brand)', color: '#fff' }}
          >
            {remoteUser?.avatar_url
              ? <img src={remoteUser.avatar_url} alt="" />
              : getInitials(remoteUser?.display_name || '?')}
          </div>
          <div style={S.audioName}>{remoteUser?.display_name}</div>
          <div style={S.audioStatus}>
            {connected ? '🔊 Connected' : '⏳ Connecting…'}
          </div>
        </div>
      )}

      {/* Local video PIP */}
      {isVideo && (
        <video ref={localVideoRef} autoPlay playsInline muted style={S.localVideo} />
      )}

      {/* Top bar */}
      <div style={S.topBar}>
        <div style={S.callInfo}>
          <span style={S.callType}>{isVideo ? '📹 Video Call' : '📞 Voice Call'}</span>
          <span style={S.callWith}>with {remoteUser?.display_name}</span>
        </div>
        <div style={S.timer}>{formatDuration(seconds)}</div>
      </div>

      {/* Controls */}
      <div style={S.controls}>
        <button
          style={{ ...S.ctrl, ...(muted ? S.ctrlActive : {}) }}
          onClick={toggleMute}
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="1" y1="1" x2="23" y2="23"/>
              <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
              <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/>
              <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          )}
        </button>

        {isVideo && (
          <button
            style={{ ...S.ctrl, ...(camOff ? S.ctrlActive : {}) }}
            onClick={toggleCam}
            title={camOff ? 'Camera on' : 'Camera off'}
          >
            {camOff ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="1" y1="1" x2="23" y2="23"/>
                <path d="M21 21H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3m3-3h6l2 3h4a2 2 0 0 1 2 2v9.34"/>
                <circle cx="12" cy="13" r="3"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>
              </svg>
            )}
          </button>
        )}

        <button style={S.endBtn} onClick={endCall} title="End call">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

const S = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: '#0a0a0a',
    zIndex: 2000,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  remoteVideo: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    position: 'absolute',
    inset: 0,
  },
  audioBackground: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  audioName: { fontSize: 28, fontWeight: 700, color: '#fff', marginTop: 8 },
  audioStatus: { fontSize: 14, color: 'rgba(255,255,255,0.6)' },
  localVideo: {
    position: 'absolute',
    top: 80,
    right: 20,
    width: 140,
    height: 100,
    objectFit: 'cover',
    borderRadius: 10,
    border: '2px solid rgba(255,255,255,0.2)',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: '20px 24px',
    background: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  callInfo: { display: 'flex', flexDirection: 'column', gap: 2 },
  callType: { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  callWith: { fontSize: 16, fontWeight: 600, color: '#fff' },
  timer: {
    fontSize: 16,
    fontWeight: 600,
    color: '#fff',
    fontVariantNumeric: 'tabular-nums',
  },
  controls: {
    position: 'absolute',
    bottom: 48,
    display: 'flex',
    gap: 16,
    alignItems: 'center',
  },
  ctrl: {
    width: 56, height: 56,
    borderRadius: '50%',
    background: 'rgba(255,255,255,0.15)',
    border: '1px solid rgba(255,255,255,0.2)',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.15s',
    backdropFilter: 'blur(8px)',
  },
  ctrlActive: {
    background: 'rgba(255,255,255,0.3)',
  },
  endBtn: {
    width: 68, height: 68,
    borderRadius: '50%',
    background: 'var(--red)',
    border: 'none',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.15s',
    boxShadow: '0 4px 20px rgba(248,113,113,0.5)',
  },
}