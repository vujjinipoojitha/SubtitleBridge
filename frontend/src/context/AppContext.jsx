import React, { createContext, useContext, useReducer } from 'react'

const initialState = {
  token: localStorage.getItem('sb_token') || null,
  me: null,
  rooms: [],
  currentRoom: null,
  messages: {},
  users: {},
  translationEnabled: true,
  detailOpen: false,
  adminView: false,
  adminMonitorFeed: [],
  unread: {},
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_AUTH': {
      const { token, user } = action.payload
      localStorage.setItem('sb_token', token)
      return { ...state, token, me: user }
    }
    case 'SET_ME':
      return { ...state, me: action.payload.user }
    case 'SET_ROOMS':
      return { ...state, rooms: action.payload.rooms }
    case 'ADD_ROOM': {
      const room = action.payload.room
      const exists = state.rooms.find(r => r.id === room.id)
      if (exists) return state
      return { ...state, rooms: [room, ...state.rooms] }
    }
    case 'UPDATE_ROOM': {
      const room = action.payload.room
      return {
        ...state,
        rooms: state.rooms.map(r => r.id === room.id ? { ...r, ...room } : r),
        currentRoom: state.currentRoom?.id === room.id
          ? { ...state.currentRoom, ...room }
          : state.currentRoom,
      }
    }
    case 'REMOVE_ROOM': {
      const rid = action.payload.roomId
      return {
        ...state,
        rooms: state.rooms.filter(r => r.id !== rid),
        currentRoom: state.currentRoom?.id === rid ? null : state.currentRoom,
      }
    }
    case 'SET_CURRENT_ROOM':
      return { ...state, currentRoom: action.payload.room, detailOpen: false }
    case 'SET_USERS': {
      const map = {}
      for (const u of action.payload.users) map[u.id] = u
      return { ...state, users: map }
    }
    case 'UPDATE_USER': {
      const u = action.payload.user
      return {
        ...state,
        users: { ...state.users, [u.id]: u },
        me: state.me?.id === u.id ? u : state.me,
      }
    }
    case 'SET_MESSAGES':
      return {
        ...state,
        messages: { ...state.messages, [action.payload.roomId]: action.payload.messages },
      }
    case 'ADD_MESSAGE': {
      const { roomId, message } = action.payload
      const existing = state.messages[roomId] || []
      const alreadyExists = existing.find(m => m.id === message.id)
      if (alreadyExists) return state
      return {
        ...state,
        messages: { ...state.messages, [roomId]: [...existing, message] },
      }
    }
    case 'UPDATE_MESSAGE': {
      const { roomId, message } = action.payload
      const msgs = (state.messages[roomId] || []).map(m =>
        m.id === message.id ? { ...m, ...message } : m
      )
      return { ...state, messages: { ...state.messages, [roomId]: msgs } }
    }
    case 'SET_PRESENCE': {
      const { userId, online } = action.payload
      const updatedUsers = {
        ...state.users,
        [userId]: state.users[userId] ? { ...state.users[userId], online } : state.users[userId],
      }
      const updatedMe = state.me?.id === userId ? { ...state.me, online } : state.me
      return { ...state, users: updatedUsers, me: updatedMe }
    }
    case 'UPDATE_ROOM_LAST': {
      const { roomId, ts } = action.payload
      const updated = state.rooms.map(r =>
        r.id === roomId ? { ...r, last_message: ts } : r
      )
      updated.sort((a, b) =>
        new Date(b.last_message || b.created_at) - new Date(a.last_message || a.created_at)
      )
      return { ...state, rooms: updated }
    }
    case 'INCREMENT_UNREAD': {
      const { roomId } = action.payload
      return {
        ...state,
        unread: { ...state.unread, [roomId]: (state.unread[roomId] || 0) + 1 },
      }
    }
    case 'CLEAR_UNREAD':
      return {
        ...state,
        unread: { ...state.unread, [action.payload.roomId]: 0 },
      }
    case 'TOGGLE_TRANSLATION':
      return { ...state, translationEnabled: !state.translationEnabled }
    case 'TOGGLE_DETAIL':
      return { ...state, detailOpen: !state.detailOpen }
    case 'CLOSE_DETAIL':
      return { ...state, detailOpen: false }
    case 'SET_ADMIN_VIEW':
      return { ...state, adminView: action.payload.value, currentRoom: null }
    case 'ADD_MONITOR_MSG': {
      const feed = [action.payload.data, ...state.adminMonitorFeed].slice(0, 50)
      return { ...state, adminMonitorFeed: feed }
    }
    case 'LOGOUT': {
      localStorage.removeItem('sb_token')
      return { ...initialState, token: null }
    }
    default:
      return state
  }
}

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}