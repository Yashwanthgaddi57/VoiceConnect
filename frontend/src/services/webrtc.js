class WebRTCService {
  constructor() {
    this.peerConnections = new Map()
    this.localStream = null
    this.videoStream = null
    this.screenStream = null
    this.onNegotiationNeededCallback = null
    this.config = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    }
  }

  setOnNegotiationNeeded(callback) {
    this.onNegotiationNeededCallback = callback
  }

  async getLocalStream() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
      
      this.localStream = stream
      return stream
    } catch (error) {
      console.error('Error getting local stream:', error)
      throw error
    }
  }

  createPeerConnection(userId, onTrack) {
    let pc;
    if (this.peerConnections.has(userId)) {
      pc = this.peerConnections.get(userId)
    } else {
      pc = new RTCPeerConnection(this.config)

      // Add local stream tracks
      if (this.localStream) {
        this.localStream.getTracks().forEach((track) => {
          pc.addTrack(track, this.localStream)
        })
      }
      
      if (this.videoStream) {
        this.videoStream.getTracks().forEach((track) => {
          pc.addTrack(track, this.localStream)
        })
      }
      
      if (this.screenStream) {
        this.screenStream.getTracks().forEach((track) => {
          pc.addTrack(track, this.localStream)
        })
      }

      // Handle connection state changes
      pc.onconnectionstatechange = () => {
        console.log(`Connection state with ${userId}:`, pc.connectionState)
      }

      // Handle ICE connection state
      pc.oniceconnectionstatechange = () => {
        console.log(`ICE connection state with ${userId}:`, pc.iceConnectionState)
      }

      pc.onnegotiationneeded = async () => {
        if (pc.signalingState !== 'stable') return
        try {
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          if (this.onNegotiationNeededCallback) {
            this.onNegotiationNeededCallback(userId, offer)
          }
        } catch (error) {
          console.error('Renegotiation error:', error)
        }
      }

      this.peerConnections.set(userId, pc)
    }

    // Always update the ontrack handler to use the latest callback if provided
    if (onTrack) {
      pc.ontrack = (event) => {
        console.log('Received remote track from user:', userId)
        onTrack(event.streams[0])
      }
    }

    return pc
  }

  async createOffer(userId, onIceCandidate, onTrack) {
    const pc = this.createPeerConnection(userId, onTrack)

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && onIceCandidate) {
        onIceCandidate(event.candidate)
      }
    }

    try {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      return offer
    } catch (error) {
      console.error('Error creating offer:', error)
      throw error
    }
  }

  async createAnswer(userId, offer, onIceCandidate, onTrack) {
    const pc = this.createPeerConnection(userId, onTrack)

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && onIceCandidate) {
        onIceCandidate(event.candidate)
      }
    }

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      return answer
    } catch (error) {
      console.error('Error creating answer:', error)
      throw error
    }
  }

  async handleAnswer(userId, answer) {
    const pc = this.peerConnections.get(userId)
    if (!pc) {
      console.error('No peer connection for user:', userId)
      return
    }

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(answer))
    } catch (error) {
      console.error('Error handling answer:', error)
    }
  }

  async handleIceCandidate(userId, candidate) {
    const pc = this.peerConnections.get(userId)
    if (!pc) {
      console.error('No peer connection for user:', userId)
      return
    }

    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate))
    } catch (error) {
      console.error('Error adding ICE candidate:', error)
    }
  }

  closePeerConnection(userId) {
    const pc = this.peerConnections.get(userId)
    if (pc) {
      pc.close()
      this.peerConnections.delete(userId)
      console.log('Closed peer connection with user:', userId)
    }
  }

  closeAllConnections() {
    this.peerConnections.forEach((pc, userId) => {
      pc.close()
    })
    this.peerConnections.clear()
  }

  stopLocalStream() {
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop())
      this.localStream = null
    }
    this.stopVideo()
    this.stopScreenShare()
  }

  async startVideo() {
    try {
      this.videoStream = await navigator.mediaDevices.getUserMedia({ video: true })
      const videoTrack = this.videoStream.getVideoTracks()[0]
      
      this.peerConnections.forEach((pc) => {
        pc.addTrack(videoTrack, this.localStream)
      })
      return this.videoStream
    } catch (error) {
      console.error('Error starting video:', error)
      throw error
    }
  }

  stopVideo() {
    if (this.videoStream) {
      const videoTrack = this.videoStream.getVideoTracks()[0]
      this.peerConnections.forEach((pc) => {
        const sender = pc.getSenders().find(s => s.track === videoTrack)
        if (sender) pc.removeTrack(sender)
      })
      videoTrack.stop()
      this.videoStream = null
    }
  }

  async startScreenShare() {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const screenTrack = this.screenStream.getVideoTracks()[0]
      
      // Handle when user clicks "Stop sharing" from the browser UI
      screenTrack.onended = () => {
        this.stopScreenShare()
      }
      
      this.peerConnections.forEach((pc) => {
        pc.addTrack(screenTrack, this.localStream)
      })
      return this.screenStream
    } catch (error) {
      console.error('Error starting screen share:', error)
      throw error
    }
  }

  stopScreenShare() {
    if (this.screenStream) {
      const screenTrack = this.screenStream.getVideoTracks()[0]
      this.peerConnections.forEach((pc) => {
        const sender = pc.getSenders().find(s => s.track === screenTrack)
        if (sender) pc.removeTrack(sender)
      })
      screenTrack.stop()
      this.screenStream = null
    }
  }

  toggleMute(muted) {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted
      })
    }
  }

  cleanup() {
    this.closeAllConnections()
    this.stopLocalStream()
  }
}

export default new WebRTCService()
