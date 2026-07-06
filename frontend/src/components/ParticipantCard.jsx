import { useEffect, useRef } from 'react'
import ConnectionBadge from './ConnectionBadge'

const ParticipantCard = ({ participant, stream }) => {
  const { username, is_muted, is_speaking, connection_state, is_video_on, is_screen_sharing } = participant
  const videoRef = useRef(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      const videoTracks = stream.getVideoTracks()
      if (videoTracks.length > 0) {
        // Use the last video track (most recently added)
        const trackToPlay = videoTracks[videoTracks.length - 1]
        videoRef.current.srcObject = new MediaStream([trackToPlay])
      } else {
        videoRef.current.srcObject = null
      }
    }
  }, [stream, is_video_on, is_screen_sharing])

  // Get initials for avatar
  const initials = username
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow animate-fade-in">
      <div className="flex items-center space-x-4">
        {/* Avatar/Video with speaking indicator */}
        <div className="relative">
          {(is_video_on || is_screen_sharing) ? (
            <div className={`w-32 h-24 bg-black rounded-lg overflow-hidden flex items-center justify-center ${
              is_speaking ? 'ring-4 ring-green-400' : ''
            }`}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={true}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                is_speaking
                  ? 'bg-gradient-to-br from-green-400 to-blue-500 animate-pulse-ring'
                  : 'bg-gradient-to-br from-blue-400 to-purple-500'
              }`}
            >
              {initials}
            </div>
          )}
          
          {/* Speaking ring effect */}
          {is_speaking && (
            <div className="absolute inset-0 rounded-full border-4 border-green-400 animate-pulse-ring"></div>
          )}
        </div>

        {/* User info */}
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{username}</h3>
          <div className="flex items-center space-x-2 mt-1">
            <ConnectionBadge state={connection_state} />
          </div>
        </div>

        {/* Mute indicator */}
        <div className="flex items-center space-x-2">
          {is_muted ? (
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <svg
                className="w-5 h-5 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
                />
              </svg>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <svg
                className="w-5 h-5 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ParticipantCard
