const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'

class WebSocketService {
  constructor() {
    this.ws = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 2000
    this.messageHandlers = new Map()
    this.heartbeatInterval = null
  }

  connect(token, onConnectionStateChange) {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(`${WS_URL}/ws?token=${token}`)

        this.ws.onopen = () => {
          console.log('WebSocket connected')
          this.reconnectAttempts = 0
          onConnectionStateChange('connected')
          this.startHeartbeat()
        }

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data)
            console.log('WebSocket message:', message)

            // Handle connection confirmation
            if (message.type === 'connected') {
              resolve(message.data)
            }

            // Call registered handlers
            const handler = this.messageHandlers.get(message.type)
            if (handler) {
              handler(message.data)
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error)
          }
        }

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error)
          onConnectionStateChange('failed')
          reject(error)
        }

        this.ws.onclose = () => {
          console.log('WebSocket closed')
          this.stopHeartbeat()
          onConnectionStateChange('disconnected')
          this.attemptReconnect(token, onConnectionStateChange)
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  attemptReconnect(token, onConnectionStateChange) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      onConnectionStateChange('reconnecting')
      
      console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`)
      
      setTimeout(() => {
        this.connect(token, onConnectionStateChange)
          .catch((error) => {
            console.error('Reconnection failed:', error)
          })
      }, this.reconnectDelay * this.reconnectAttempts)
    } else {
      onConnectionStateChange('failed')
      console.error('Max reconnection attempts reached')
    }
  }

  send(type, data = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, data }))
    } else {
      console.error('WebSocket is not connected')
    }
  }

  on(messageType, handler) {
    this.messageHandlers.set(messageType, handler)
  }

  off(messageType) {
    this.messageHandlers.delete(messageType)
  }

  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      this.send('heartbeat', { timestamp: Date.now() })
    }, 30000) // Every 30 seconds
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
  }

  disconnect() {
    this.stopHeartbeat()
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.messageHandlers.clear()
  }

  // Room actions
  joinRoom(roomId) {
    this.send('join_room', { room_id: roomId })
  }

  leaveRoom() {
    this.send('leave_room')
  }

  // WebRTC signaling
  sendOffer(targetUserId, offer) {
    this.send('offer', {
      target_user_id: targetUserId,
      signal: offer,
    })
  }

  sendAnswer(targetUserId, answer) {
    this.send('answer', {
      target_user_id: targetUserId,
      signal: answer,
    })
  }

  sendIceCandidate(targetUserId, candidate) {
    this.send('ice_candidate', {
      target_user_id: targetUserId,
      signal: candidate,
    })
  }

  // State updates
  updateMuteState(isMuted) {
    this.send('mute_state', { is_muted: isMuted })
  }

  updateSpeakingState(isSpeaking) {
    this.send('speaking_state', { is_speaking: isSpeaking })
  }

  updateVideoState(isVideoOn) {
    this.send('video_state', { is_video_on: isVideoOn })
  }

  updateScreenState(isScreenSharing) {
    this.send('screen_state', { is_screen_sharing: isScreenSharing })
  }
}

export default new WebSocketService()
