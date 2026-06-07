const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function req(method, path, body, token, isForm) {
  const headers = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  })

  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.detail || 'Request failed'), { status: res.status })
  return data
}

export const api = {
  // Auth
  register: (body)                  => req('POST', '/api/auth/register', body),
  login:    (body)                  => req('POST', '/api/auth/login', body),
  logout:   (token)                 => req('POST', '/api/auth/logout', null, token),

  // Users
  getMe:          (token)           => req('GET',   '/api/users/me', null, token),
  updateMe:       (token, body)     => req('PATCH',  '/api/users/me', body, token),
  uploadAvatar:   (token, form)     => req('POST',  '/api/users/me/avatar', form, token, true),
  listUsers:      (token)           => req('GET',   '/api/users', null, token),
  getUser:        (token, uid)      => req('GET',   `/api/users/${uid}`, null, token),

  // Rooms
  createRoom:     (token, body)     => req('POST',  '/api/rooms', body, token),
  listRooms:      (token)           => req('GET',   '/api/rooms', null, token),
  getRoomMessages:(token, rid, lim) => req('GET',   `/api/rooms/${rid}/messages?limit=${lim||50}`, null, token),

  // Messages
  sendMessage:    (token, body)     => req('POST',  '/api/messages', body, token),
  uploadMessage:  (token, form)     => req('POST',  '/api/messages/upload', form, token, true),
  deleteMessage:  (token, mid)      => req('DELETE',`/api/messages/${mid}`, null, token),

  // Calls
  initiateCall:   (token, body)     => req('POST',  '/api/calls/initiate', body, token),
  answerCall:     (token, cid)      => req('POST',  `/api/calls/${cid}/answer`, null, token),
  endCall:        (token, cid)      => req('POST',  `/api/calls/${cid}/end`, null, token),

  // Admin
  adminStats:     (token)           => req('GET',   '/api/admin/stats', null, token),
  adminUsers:     (token)           => req('GET',   '/api/admin/users', null, token),
  adminUpdateUser:(token, uid, body)=> req('PATCH',  `/api/admin/users/${uid}`, body, token),
  adminDeleteUser:(token, uid)      => req('DELETE',`/api/admin/users/${uid}`, null, token),
  adminRooms:     (token)           => req('GET',   '/api/admin/rooms', null, token),
  adminRoomMsgs:  (token, rid)      => req('GET',   `/api/admin/rooms/${rid}/messages`, null, token),
  adminDeleteRoom:(token, rid)      => req('DELETE',`/api/admin/rooms/${rid}`, null, token),
}