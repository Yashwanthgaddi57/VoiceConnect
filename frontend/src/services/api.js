import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_URL,
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth-storage')
  if (token) {
    try {
      const { state } = JSON.parse(token)
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`
      }
    } catch (e) {
      console.error('Error parsing auth token:', e)
    }
  }
  return config
})

// Auth endpoints
export const authAPI = {
  register: (username, password) =>
    api.post('/api/auth/register', { username, password }),
  
  login: (username, password) =>
    api.post('/api/auth/login', { username, password }),
  
  getCurrentUser: () =>
    api.get('/api/auth/me'),
}

// Room endpoints
export const roomAPI = {
  getRooms: () =>
    api.get('/api/rooms'),
  
  getRoom: (roomId) =>
    api.get(`/api/rooms/${roomId}`),
  
  createRoom: (name, maxParticipants = 10) =>
    api.post('/api/rooms', { name, max_participants: maxParticipants }),
  
  joinRoom: (roomId) =>
    api.post(`/api/rooms/${roomId}/join`),
  
  leaveRoom: (roomId) =>
    api.post(`/api/rooms/${roomId}/leave`),
}

export default api
