import React, { useEffect, useRef, useState, useCallback } from 'react'
import { AppProvider, useApp } from './context/AppContext.jsx'
import { api } from './utils/api.js'
import { useSocket } from './hooks/useSocket.js'
import { useToast } from './hooks/useToast.js'

import Sidebar from './components/Sidebar/Sidebar.jsx'
import ChatArea from './components/Chat/ChatArea.jsx'
import AdminPanel from './components/Admin/AdminPanel.jsx'
import EmptyState from './components/UI/EmptyState.jsx'
import DetailPanel from './components/UI/DetailPanel.jsx'
import AuthScreen from './components/Auth/AuthScreen.jsx'
import CallOverlay from './components/Call/CallOverlay.jsx'
import IncomingCall from './components/Call/IncomingCall.jsx'
import Toast from './components/UI/Toast.jsx'
import NewChatModal from './components/Chat/NewChatModal.jsx'

// Inner app — has access to context
function AppInner() {
  const { state, dispatch } = useApp()
  const { token, me, detailOpen, adminView, currentRoom } = state
  const { toasts, addToast, removeToast } = useToast()

  const [booting, setBooting] = useState(true)
  const [incomingCall, setIncomingCall] = useState(null)   // { call, caller }
  const [activeCall, setActiveCall] = useState(null)       // { call, remoteUser, isCaller }
  const [showNewChat, setShowNewChat] = useState(false)

  const signalHandlerRef = useRef(null)

  // ── WebSocket event callbacks ──────────────────────────────────────────────
  const onIncomingCall = useCallback((data) => {
    setIncomingCall(data)
  }, [])

  const onCallAnswered = useCallback((data) => {
    // Caller receives this — transition to active call
    setIncomingCall(null)
    setActiveCall(prev => prev ? { ...prev, call: data.call } : prev)
  }, [])

  const onCallEnded = useCallback((data) => {
    setActiveCall(null)
    setIncomingCall(null)
    addToast(`Call ended — ${data.duration}`, 'default')
  }, [addToast])

  const onWebRTCSignal = useCallback((data) => {
    if (signalHandlerRef.current) {
      signalHandlerRef.current(data.signal)
    }
  }, [])

  // ── Extra dispatch cases for socket messages ───────────────────────────────
  const patchedDispatch = useCallback((action) => {
    if (action.type === 'UPDATE_MESSAGE_BY_ID') {
      // Find the message across all rooms and mark deleted
      dispatch({
        type: 'UPDATE_MESSAGE_DELETED',
        payload: { messageId: action.payload.messageId },
      })
      return
    }
    if (action.type === 'UPDATE_MESSAGE_REACTIONS') {
      dispatch({
        type: 'UPDATE_MESSAGE_REACTIONS_INNER',
        payload: action.payload,
      })
      return
    }
    if (action.type === 'SET_TYPING') {
      // Handled locally via a ref pattern; ignore at context level
      return
    }
    dispatch(action)
  }, [dispatch])

  // ── Socket ─────────────────────────────────────────────────────────────────
  const { send, wsRef } = useSocket({
    token,
    dispatch: patchedDispatch,
    onIncomingCall,
    onCallAnswered,
    onCallEnded,
    onWebRTCSignal,
  })

  // Expose wsRef.send for child components that use wsRef.current.send
  useEffect(() => {
    if (wsRef.current) {
      const origSend = wsRef.current.send?.bind(wsRef.current)
      // Already there — nothing to patch
    }
  }, [wsRef])

  // ── Boot: load me + rooms + users ──────────────────────────────────────────
  useEffect(() => {
    if (!token) {
      setBooting(false)
      return
    }
    async function boot() {
      try {
        const [meData, roomsData, usersData] = await Promise.all([
          api.getMe(token),
          api.listRooms(token),
          api.listUsers(token),
        ])
        dispatch({ type: 'SET_ME', payload: { user: meData } })
        dispatch({ type: 'SET_ROOMS', payload: { rooms: roomsData } })
        dispatch({ type: 'SET_USERS', payload: { users: usersData } })
      } catch (err) {
        if (err.status === 401) {
          dispatch({ type: 'LOGOUT' })
          addToast('Session expired. Please sign in again.', 'error')
        }
      } finally {
        setBooting(false)
      }
    }
    boot()
  }, [token]) // eslint-disable-line

  // ── Extra reducer patches for reaction/deletion via socket ─────────────────
  // We handle these by wrapping dispatch in AppContext, but since we can't
  // easily extend the reducer from here, we monkey-patch the messages state
  // directly by catching these action types in the wrapped dispatch above
  // and re-mapping them to valid actions.
  useEffect(() => {
    // Register a global handler so useSocket's dispatch calls flow through
  }, [])

  // ── Call handlers ──────────────────────────────────────────────────────────
  async function startCall(callType, remoteUser) {
    if (!currentRoom) return
    try {
      const call = await api.initiateCall(token, {
        callee_id: remoteUser.id,
        call_type: callType,
        room_id: currentRoom.id,
      })
      setActiveCall({ call, remoteUser, isCaller: true, signalHandler: signalHandlerRef })
      addToast(`Calling ${remoteUser.display_name}…`, 'default')
    } catch (err) {
      addToast(err.message || 'Failed to start call', 'error')
    }
  }

  async function acceptCall() {
    if (!incomingCall) return
    try {
      await api.answerCall(token, incomingCall.call.id)
      const remoteUser = state.users[incomingCall.call.caller_id] || incomingCall.caller
      setActiveCall({
        call: incomingCall.call,
        remoteUser,
        isCaller: false,
        signalHandler: signalHandlerRef,
      })
      setIncomingCall(null)
    } catch (err) {
      addToast(err.message || 'Failed to accept call', 'error')
      setIncomingCall(null)
    }
  }

  async function declineCall() {
    if (!incomingCall) return
    try {
      await api.endCall(token, incomingCall.call.id)
    } catch {}
    setIncomingCall(null)
  }

  function endActiveCall() {
    setActiveCall(null)
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  if (!token || (!booting && !me)) {
    return (
      <>
        <AuthScreen addToast={addToast} />
        <Toast toasts={toasts} removeToast={removeToast} />
      </>
    )
  }

  if (booting) {
    return (
      <div style={S.bootScreen}>
        <div style={S.bootLogo}>
          <div style={S.bootMark}>S</div>
          <div style={S.bootName}>SubtitleBridge</div>
        </div>
        <div style={S.bootSpinner} />
      </div>
    )
  }

  return (
    <>
      <div className="app-shell">
        {/* Sidebar */}
        <Sidebar addToast={addToast} />

        {/* Main area */}
        {adminView ? (
          <AdminPanel addToast={addToast} />
        ) : currentRoom ? (
          <ChatArea
            wsRef={wsRef}
            onStartCall={startCall}
            addToast={addToast}
          />
        ) : (
          <EmptyState onNewChat={() => setShowNewChat(true)} />
        )}

        {/* Detail panel */}
        {detailOpen && currentRoom && !adminView && (
          <DetailPanel onStartCall={startCall} addToast={addToast} />
        )}
      </div>

      {/* Active call overlay */}
      {activeCall && (
        <CallOverlay
          callData={activeCall}
          token={token}
          wsRef={wsRef}
          onEnd={endActiveCall}
        />
      )}

      {/* Incoming call popup */}
      {incomingCall && !activeCall && (
        <IncomingCall
          callData={incomingCall}
          onAccept={acceptCall}
          onDecline={declineCall}
        />
      )}

      {/* New chat modal (from empty state) */}
      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          addToast={addToast}
        />
      )}

      {/* Toast notifications */}
      <Toast toasts={toasts} removeToast={removeToast} />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  )
}

const S = {
  bootScreen: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    background: 'var(--bg)',
    gap: 24,
  },
  bootLogo: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  bootMark: {
    width: 48,
    height: 48,
    background: 'var(--brand)',
    borderRadius: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 22,
    fontWeight: 800,
    color: '#fff',
  },
  bootName: {
    fontSize: 22,
    fontWeight: 700,
    color: 'var(--t1)',
  },
  bootSpinner: {
    width: 28,
    height: 28,
    border: '2px solid var(--b2)',
    borderTop: '2px solid var(--brand)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
}