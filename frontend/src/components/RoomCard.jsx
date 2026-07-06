const RoomCard = ({ room, onJoin }) => {
  const { name, participant_count, max_participants } = room
  const isFull = participant_count >= max_participants

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-all p-6 animate-fade-in">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 mb-2">{name}</h3>
          
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center">
              <svg
                className="w-4 h-4 mr-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <span>
                {participant_count} / {max_participants}
              </span>
            </div>

            {participant_count > 0 && (
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                <span className="text-green-600 font-medium">Live</span>
              </div>
            )}
          </div>
        </div>

        {/* Room status indicator */}
        <div className={`w-3 h-3 rounded-full ${isFull ? 'bg-red-500' : 'bg-green-500'}`}></div>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              isFull ? 'bg-red-500' : 'bg-blue-500'
            }`}
            style={{ width: `${(participant_count / max_participants) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Join button */}
      <button
        onClick={() => onJoin(room)}
        disabled={isFull}
        className={`w-full py-3 px-4 rounded-lg font-semibold transition-all ${
          isFull
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 hover:shadow-lg transform hover:-translate-y-0.5'
        }`}
      >
        {isFull ? 'Room Full' : 'Join Room'}
      </button>
    </div>
  )
}

export default RoomCard
