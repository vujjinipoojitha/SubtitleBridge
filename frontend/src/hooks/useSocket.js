import { useEffect, useRef, useCallback } from 'react'

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'

export function useSocket({ token, dispatch, onIncomingCall, onCallAnswered, onCallEnded, onWebRTCSignal }) {
  const wsRef = useRef(null)
  const reconnectTimer = useRef(null)
  const pingTimer = useRef(null)

  const connect = useCallback(() => {
    if (!token) return
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const ws = new WebSocket(`${WS_URL}/ws/${token}`)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('[WS] connected')
      // Start ping interval
      pingTimer.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }))
        }
      }, 25000)
    }

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        handleMessage(data)
      } catch {}
    }

    ws.onclose = () => {
      console.log('[WS] disconnected')
      clearInterval(pingTimer.current)
      reconnectTimer.current = setTimeout(connect, 3000)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [token]) // eslint-disable-line

  function handleMessage(data) {
    switch (data.type) {
      case 'pong':
        break

      case 'new_message': {
        const msg = data.message
        dispatch({ type: 'ADD_MESSAGE', payload: { roomId: msg.room_id, message: msg } })
        dispatch({ type: 'UPDATE_ROOM_LAST', payload: { roomId: msg.room_id, ts: msg.created_at } })
        // If not in current room, increment unread
        dispatch({ type: 'INCREMENT_UNREAD', payload: { roomId: msg.room_id } })
        break
      }

      case 'message_deleted': {
        // We'll update via UPDATE_MESSAGE - find the room
        // The backend doesn't send room_id here so we update all rooms' messages
        dispatch({
          type: 'UPDATE_MESSAGE_BY_ID',
          payload: { messageId: data.message_id },
        })
        break
      }

      case 'reaction_update':
        dispatch({
          type: 'UPDATE_MESSAGE_REACTIONS',
          payload: { messageId: data.message_id, reactions: data.reactions },
        })
        break

      case 'typing':
        dispatch({ type: 'SET_TYPING', payload: { userId: data.user_id, roomId: data.room_id } })
        break

      case 'read_receipt':
        // Could update read state
        break

      case 'presence':
        dispatch({ type: 'SET_PRESENCE', payload: { userId: data.user_id, online: data.online } })
        break

      case 'room_created':
        dispatch({ type: 'ADD_ROOM', payload: { room: data.room } })
        break

      case 'room_deleted':
        dispatch({ type: 'REMOVE_ROOM', payload: { roomId: data.room_id } })
        break

      case 'incoming_call':
        onIncomingCall?.(data)
        break

      case 'call_answered':
        onCallAnswered?.(data)
        break

      case 'call_ended':
        onCallEnded?.(data)
        break

      case 'webrtc_signal':
        onWebRTCSignal?.(data)
        break

      case 'admin_monitor':
        dispatch({ type: 'ADD_MONITOR_MSG', payload: { data } })
        break

      case 'account_deleted':
        dispatch({ type: 'LOGOUT' })
        break

      default:
        break
    }
  }

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectTimer.current)
      clearInterval(pingTimer.current)
      wsRef.current?.close()
    }
  }, [connect])

  const send = useCallback((data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data))
    }
  }, [])

  return { send, wsRef }
}