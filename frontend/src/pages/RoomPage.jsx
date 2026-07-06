import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useRoomStore } from '../stores/roomStore'
import { roomAPI } from '../services/api'
import websocketService from '../services/websocket'
import webrtcService from '../services/webrtc'
import { useAudioAnalyzer } from '../hooks/useAudioAnalyzer'
import ParticipantCard from '../components/ParticipantCard'
import ConnectionBadge from '../components/ConnectionBadge'
import LoadingSkeleton from '../components/LoadingSkeleton'
import Toast from '../components/Toast'

const RoomPage = () => {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const {
    currentRoom,
    participants,
    connectionState,
    isMuted,
    isVideoOn,
    isScreenSharing,
    localStream,
    sessionId,
    setCurrentRoom,
    setParticipants,
    addParticipant,
    removeParticipant,
    updateParticipant,
    setConnectionState,
    setMuted,
    setVideoOn,
    setScreenSharing,
    setLocalStream,
    setSessionId,
    reset,
  } = useRoomStore()

  const [loading, setLoading] = useState(true)
  const [micPermission, setMicPermission] = useState('prompt') // prompt, granted, denied
  const [toast, setToast] = useState(null)
  const [remoteStreams, setRemoteStreams] = useState(new Map())
  
  const audioRefs = useRef(new Map())
  const isSpeaking = useAudioAnalyzer(localStream)

  // Initialize room
  useEffect(() => {
    initializeRoom()

    return () => {
      cleanup()
    }
  }, [roomId])

  // Update speaking state
  useEffect(() => {
    if (connectionState === 'connected' && !isMuted) {
      websocketService.updateSpeakingState(isSpeaking)
    }
  }, [isSpeaking, isMuted, connectionState])

  const initializeRoom = async () => {
    try {
      // Fetch room details
      const { data: roomData } = await roomAPI.getRoom(roomId)
      setCurrentRoom(roomData)

      // Request microphone access
      await requestMicrophoneAccess()

      // Connect WebSocket
      await connectWebSocket()

      setLoading(false)
    } catch (error) {
      console.error('Error initializing room:', error)
      showToast('Failed to initialize room', 'error')
      setTimeout(() => navigate('/lobby'), 2000)
    }
  }

  const requestMicrophoneAccess = async () => {
    try {
      setMicPermission('prompt')
      const stream = await webrtcService.getLocalStream()
      setLocalStream(stream)
      setMicPermission('granted')
      showToast('Microphone access granted', 'success')
    } catch (error) {
      console.error('Error getting microphone:', error)
      setMicPermission('denied')
      showToast('Microphone access denied', 'error')
    }
  }

  const connectWebSocket = async () => {
    try {
      setConnectionState('connecting')

      // Connect WebSocket
      const connectionData = await websocketService.connect(token, (state) => {
        setConnectionState(state)
        if (state === 'failed') {
          showToast('Connection failed', 'error')
        } else if (state === 'reconnecting') {
          showToast('Reconnecting...', 'warning')
        } else if (state === 'connected') {
          showToast('Connected', 'success')
        }
      })

      setSessionId(connectionData.session_id)

      // Register WebSocket event handlers
      setupWebSocketHandlers()
      
      // Handle WebRTC renegotiation
      webrtcService.setOnNegotiationNeeded((targetUserId, offer) => {
        websocketService.sendOffer(targetUserId, offer)
      })

      // Join room
      websocketService.joinRoom(parseInt(roomId))
    } catch (error) {
      console.error('Error connecting WebSocket:', error)
      setConnectionState('failed')
      showToast('Failed to connect', 'error')
    }
  }

  const setupWebSocketHandlers = () => {
    // Room joined confirmation
    websocketService.on('room_joined', (data) => {
      console.log('Joined room:', data)
    })

    // Full room state
    websocketService.on('room_state', (data) => {
      console.log('Room state:', data)
      setParticipants(data.participants.filter(p => p.user_id !== user.id))
      
      // Initiate WebRTC connections with existing participants
      data.participants.forEach(async (participant) => {
        if (participant.user_id !== user.id) {
          await initiateWebRTCConnection(participant.user_id)
        }
      })
    })

    // New participant joined
    websocketService.on('participant_joined', (data) => {
      console.log('Participant joined:', data)
      if (data.user_id !== user.id) {
        addParticipant(data)
        showToast(`${data.username} joined`, 'info')
      }
    })

    // Participant left
    websocketService.on('participant_left', (data) => {
      console.log('Participant left:', data)
      removeParticipant(data.session_id)
      webrtcService.closePeerConnection(data.user_id)
      
      // Remove remote stream
      setRemoteStreams((prev) => {
        const newMap = new Map(prev)
        newMap.delete(data.user_id)
        return newMap
      })
      
      const participant = participants.find(p => p.session_id === data.session_id)
      if (participant) {
        showToast(`${participant.username} left`, 'info')
      }
    })

    // Participant muted
    websocketService.on('participant_muted', (data) => {
      console.log('Participant muted:', data)
      updateParticipant(data.session_id, { is_muted: data.is_muted })
    })

    // Participant video
    websocketService.on('participant_video', (data) => {
      console.log('Participant video:', data)
      updateParticipant(data.session_id, { is_video_on: data.is_video_on })
    })

    // Participant screen
    websocketService.on('participant_screen', (data) => {
      console.log('Participant screen:', data)
      updateParticipant(data.session_id, { is_screen_sharing: data.is_screen_sharing })
    })

    // Participant speaking
    websocketService.on('participant_speaking', (data) => {
      updateParticipant(data.session_id, { is_speaking: data.is_speaking })
    })

    // WebRTC signaling
    websocketService.on('offer', async (data) => {
      console.log('Received offer from:', data.from_user_id)
      await handleWebRTCOffer(data.from_user_id, data.signal)
    })

    websocketService.on('answer', async (data) => {
      console.log('Received answer from:', data.from_user_id)
      await webrtcService.handleAnswer(data.from_user_id, data.signal)
    })

    websocketService.on('ice_candidate', async (data) => {
      console.log('Received ICE candidate from:', data.from_user_id)
      await webrtcService.handleIceCandidate(data.from_user_id, data.signal)
    })

    // Errors
    websocketService.on('error', (data) => {
      console.error('WebSocket error:', data)
      showToast(data.message, 'error')
    })
  }

  const initiateWebRTCConnection = async (targetUserId) => {
    try {
      console.log('Initiating WebRTC connection with:', targetUserId)
      
      const offer = await webrtcService.createOffer(
        targetUserId, 
        (candidate) => {
          websocketService.sendIceCandidate(targetUserId, candidate)
        },
        (stream) => {
          console.log('Received remote stream from:', targetUserId)
          setRemoteStreams((prev) => {
            const newMap = new Map(prev)
            newMap.set(targetUserId, stream)
            return newMap
          })
        }
      )

      websocketService.sendOffer(targetUserId, offer)
    } catch (error) {
      console.error('Error initiating WebRTC connection:', error)
    }
  }

  const handleWebRTCOffer = async (fromUserId, offer) => {
    try {
      console.log('Handling WebRTC offer from:', fromUserId)
      
      const answer = await webrtcService.createAnswer(
        fromUserId,
        offer,
        (candidate) => {
          websocketService.sendIceCandidate(fromUserId, candidate)
        },
        (stream) => {
          console.log('Received remote stream from:', fromUserId)
          setRemoteStreams((prev) => {
            const newMap = new Map(prev)
            newMap.set(fromUserId, stream)
            return newMap
          })
        }
      )

      websocketService.sendAnswer(fromUserId, answer)
    } catch (error) {
      console.error('Error handling WebRTC offer:', error)
    }
  }

  const toggleMute = () => {
    const newMutedState = !isMuted
    setMuted(newMutedState)
    webrtcService.toggleMute(newMutedState)
    websocketService.updateMuteState(newMutedState)
    showToast(newMutedState ? 'Microphone muted' : 'Microphone unmuted', 'info')
  }

  const toggleVideo = async () => {
    try {
      if (isVideoOn) {
        webrtcService.stopVideo()
        setVideoOn(false)
        websocketService.updateVideoState(false)
        showToast('Camera turned off', 'info')
      } else {
        await webrtcService.startVideo()
        setVideoOn(true)
        websocketService.updateVideoState(true)
        showToast('Camera turned on', 'info')
      }
    } catch (error) {
      showToast('Failed to start camera', 'error')
    }
  }

  const toggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        webrtcService.stopScreenShare()
        setScreenSharing(false)
        websocketService.updateScreenState(false)
        showToast('Screen sharing stopped', 'info')
      } else {
        await webrtcService.startScreenShare()
        setScreenSharing(true)
        websocketService.updateScreenState(true)
        showToast('Screen sharing started', 'info')
        
        // Handle stop from browser UI
        webrtcService.screenStream.getVideoTracks()[0].onended = () => {
          webrtcService.stopScreenShare()
          setScreenSharing(false)
          websocketService.updateScreenState(false)
          showToast('Screen sharing stopped', 'info')
        }
      }
    } catch (error) {
      showToast('Failed to start screen share', 'error')
    }
  }

  const handleLeaveRoom = async () => {
    try {
      websocketService.leaveRoom()
      await roomAPI.leaveRoom(roomId)
      cleanup()
      navigate('/lobby')
    } catch (error) {
      console.error('Error leaving room:', error)
      cleanup()
      navigate('/lobby')
    }
  }

  const cleanup = () => {
    websocketService.disconnect()
    webrtcService.cleanup()
    reset()
  }

  const showToast = (message, type = 'info') => {
    setToast({ message, type })
  }

  // Play remote audio streams
  useEffect(() => {
    remoteStreams.forEach((stream, userId) => {
      const audioElement = audioRefs.current.get(userId)
      if (audioElement && audioElement.srcObject !== stream) {
        audioElement.srcObject = stream
        audioElement.play().catch((error) => {
          console.error('Error playing audio:', error)
        })
      }
    })
  }, [remoteStreams])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading room...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleLeaveRoom}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
                title="Leave room"
              >
                <svg
                  className="w-6 h-6 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
              </button>
              
              <div>
                <h1 className="text-xl font-bold text-gray-900">{currentRoom?.name}</h1>
                <p className="text-sm text-gray-600">
                  {participants.length + 1} participant{participants.length !== 0 ? 's' : ''}
                </p>
              </div>
            </div>

            <ConnectionBadge state={connectionState} />
          </div>
        </div>
      </header>

      {/* Reconnect banner */}
      {(connectionState === 'reconnecting' || connectionState === 'failed') && (
        <div className={`${
          connectionState === 'reconnecting' ? 'bg-yellow-500' : 'bg-red-500'
        } text-white px-4 py-3 text-center`}>
          <p className="font-medium">
            {connectionState === 'reconnecting'
              ? 'Connection lost. Attempting to reconnect...'
              : 'Connection failed. Please refresh the page.'}
          </p>
        </div>
      )}

      {/* Microphone permission banner */}
      {micPermission === 'denied' && (
        <div className="bg-orange-500 text-white px-4 py-3 text-center">
          <p className="font-medium">
            Microphone access denied. Please allow microphone access to participate.
            <button
              onClick={requestMicrophoneAccess}
              className="ml-4 underline hover:text-orange-100"
            >
              Try Again
            </button>
          </p>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Participants */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Participants ({participants.length + 1})
          </h2>

          <div className="space-y-3">
            {/* Current user */}
            <ParticipantCard
              participant={{
                user_id: user.id,
                username: `${user.username} (You)`,
                session_id: sessionId,
                is_muted: isMuted,
                is_speaking: isSpeaking && !isMuted,
                is_video_on: isVideoOn,
                is_screen_sharing: isScreenSharing,
                connection_state: connectionState,
                joined_at: new Date().toISOString(),
              }}
              stream={isScreenSharing ? webrtcService.screenStream : (isVideoOn ? webrtcService.videoStream : localStream)}
            />

            {/* Other participants */}
            {participants.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Waiting for others...
                </h3>
                <p className="text-gray-600">
                  You're the first one here. Others will join soon!
                </p>
              </div>
            ) : (
              participants.map((participant) => (
                <ParticipantCard 
                  key={participant.session_id} 
                  participant={participant} 
                  stream={remoteStreams.get(participant.user_id)} 
                />
              ))
            )}
          </div>
        </div>

        {/* Hidden audio elements for remote streams */}
        {Array.from(remoteStreams.keys()).map((userId) => (
          <audio
            key={userId}
            ref={(el) => {
              if (el) audioRefs.current.set(userId, el)
            }}
            autoPlay
            playsInline
          />
        ))}
      </main>

      {/* Sticky controls */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center space-x-4">
            {/* Mute button */}
            <button
              onClick={toggleMute}
              disabled={micPermission !== 'granted'}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all transform hover:scale-110 ${
                isMuted
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-green-500 hover:bg-green-600'
              } ${micPermission !== 'granted' ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {isMuted ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                  />
                )}
              </svg>
            </button>

            {/* Video button */}
            <button
              onClick={toggleVideo}
              disabled={micPermission !== 'granted'}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all transform hover:scale-110 ${
                !isVideoOn
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-blue-500 hover:bg-blue-600'
              } ${micPermission !== 'granted' ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={isVideoOn ? 'Turn off camera' : 'Turn on camera'}
            >
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {!isVideoOn ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                )}
                {/* if we want a slash for off, we can do it, but colors distinguish */}
              </svg>
            </button>

            {/* Screen Share button */}
            <button
              onClick={toggleScreenShare}
              disabled={micPermission !== 'granted'}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all transform hover:scale-110 ${
                !isScreenSharing
                  ? 'bg-gray-500 hover:bg-gray-600'
                  : 'bg-purple-500 hover:bg-purple-600'
              } ${micPermission !== 'granted' ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
            >
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </button>

            {/* Leave button */}
            <button
              onClick={handleLeaveRoom}
              className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-full font-semibold transition-all transform hover:scale-105 shadow-lg"
            >
              Leave Room
            </button>
          </div>

          {/* Status text */}
          <p className="text-center text-sm text-gray-600 mt-4">
            {micPermission === 'granted' && (
              isMuted ? 'You are muted' : isSpeaking ? 'You are speaking' : 'Microphone is on'
            )}
            {micPermission === 'denied' && 'Microphone access required'}
            {micPermission === 'prompt' && 'Requesting microphone access...'}
          </p>
        </div>
      </div>

      {/* Toast notifications */}
      {toast && (
        <div className="fixed bottom-24 right-4 z-50">
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
            duration={2000}
          />
        </div>
      )}
    </div>
  )
}

export default RoomPage
